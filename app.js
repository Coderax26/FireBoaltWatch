import {
  UUID,
  bytesToHex,
  hexToBytes,
  crc32,
  buildTimeSyncPacket,
  buildFindWatchPacket,
  buildHeartRatePacket,
  buildBrightnessPacket,
  buildScreenTimeoutPacket,
  buildRaiseWristPacket,
  buildScreenStylePacket,
  buildCountdownPacket,
  parseWeRun24,
  buildWeRunGoal,
  parseVeepooNotification
} from './veepoo-protocol.js';

const $ = (id) => document.getElementById(id);

const state = {
  device: null,
  chars: {
    vpWrite: null,
    vpNotify: null,
    bulkWrite: null,
    bulkNotify: null,
    uiWrite: null,
    uiNotify: null,
    steps: null,
    goal: null,
    mac: null
  },
  steps: 0,
  goal: 8000,
  hrHistory: [],
  bulkFrames: [],
  dialBuffer: null,
  abortDial: false
};

// --- UI Logging ---
function log(msg) {
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const el = $('consoleLog');
  el.textContent += `\n[${ts}] ${msg}`;
  el.scrollTop = el.scrollHeight;
}

// --- Tabs ---
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    $(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// --- Live Analog & Digital Clock ---
function tickClock() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();

  const hDeg = ((h % 12) + m / 60) * 30;
  const mDeg = (m + s / 60) * 6;
  const sDeg = s * 6;

  $('handHour').setAttribute('transform', `rotate(${hDeg} 60 60)`);
  $('handMin').setAttribute('transform', `rotate(${mDeg} 60 60)`);
  $('handSec').setAttribute('transform', `rotate(${sDeg} 60 60)`);

  const use24h = $('clockMode').value === '1';
  $('liveTime').textContent = now.toLocaleTimeString('en-GB', { hour12: !use24h });
  $('liveDate').textContent = now.toLocaleDateString(undefined, {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  });

  const offMin = -now.getTimezoneOffset();
  const sign = offMin >= 0 ? '+' : '-';
  const abs = Math.abs(offMin);
  $('tzBadge').textContent = `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}
setInterval(tickClock, 1000);
tickClock();

// --- Web Bluetooth Availability ---
if (!navigator.bluetooth) {
  $('btBanner').hidden = false;
  $('connectBtn').disabled = true;
}

// --- Safe Write Helper (Chrome + Bluefy iOS) ---
async function writeSafe(char, data, preferNoResponse = false) {
  if (!char) throw new Error('Characteristic not available.');
  if (preferNoResponse && typeof char.writeValueWithoutResponse === 'function') {
    await char.writeValueWithoutResponse(data);
    return;
  }
  if (typeof char.writeValueWithResponse === 'function') {
    try { await char.writeValueWithResponse(data); return; } catch (_) {}
  }
  if (typeof char.writeValue === 'function') {
    await char.writeValue(data);
    return;
  }
  if (typeof char.writeValueWithoutResponse === 'function') {
    await char.writeValueWithoutResponse(data);
    return;
  }
  throw new Error('Browser does not expose a compatible GATT write method.');
}

function updateButtons() {
  const connected = Boolean(state.device && state.device.gatt && state.device.gatt.connected);
  const hasVP = connected && Boolean(state.chars.vpWrite);
  const hasSteps = connected && Boolean(state.chars.steps);
  const hasGoal = connected && Boolean(state.chars.goal);
  const hasUI = connected && Boolean(state.chars.uiWrite);

  $('statusPill').classList.toggle('online', connected);
  $('statusText').textContent = connected ? 'CONNECTED' : 'OFFLINE';
  $('connectBtn').hidden = connected;
  $('disconnectBtn').hidden = !connected;

  [
    'syncTimeBtn', 'findStartBtn', 'findStopBtn', 'readDisplayBtn', 'readFaceBtn',
    'setBrightBtn', 'getBrightBtn', 'setTimeoutBtn', 'getTimeoutBtn', 'setFaceBtn',
    'setWristBtn', 'cdStartBtn', 'cdStopBtn', 'hrStartBtn', 'hrStopBtn', 'sendRawBtn'
  ].forEach((id) => { $(id).disabled = !hasVP; });

  $('refreshStepsBtn').disabled = !hasSteps;
  $('setGoalBtn').disabled = !hasGoal;

  const hasBulk = state.bulkFrames.length > 0;
  $('bulkExportJsonBtn').disabled = !hasBulk;
  $('bulkExportCsvBtn').disabled = !hasBulk;
  $('bulkClearBtn').disabled = !hasBulk;

  $('dialSendBtn').disabled = !(hasUI && state.dialBuffer && $('dialSafetyLock').checked);
}

function updateStepBar() {
  const pct = state.goal > 0 ? Math.min(100, Math.round((state.steps / state.goal) * 100)) : 0;
  $('stepBar').style.width = `${pct}%`;
}

// --- Connect & Discover Services ---
async function connectWatch() {
  log('Opening BLE device picker...');
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [UUID.VEEPOO_SVC, UUID.BULK_SVC, UUID.UI_SVC, UUID.WERUN_SVC]
    });

    state.device = device;
    $('kpiName').textContent = device.name || 'Unnamed Watch';

    device.addEventListener('gattserverdisconnected', () => {
      log('Watch disconnected.');
      Object.keys(state.chars).forEach((k) => { state.chars[k] = null; });
      $('bulkF2Status').textContent = 'Idle';
      updateButtons();
    });

    log(`Connecting to ${device.name || 'device'}...`);
    const server = await device.gatt.connect();
    log('GATT connected.');

    // 1. Primary Veepoo Channel (F0080001)
    try {
      const svc = await server.getPrimaryService(UUID.VEEPOO_SVC);
      state.chars.vpNotify = await svc.getCharacteristic(UUID.VEEPOO_NOTIFY);
      state.chars.vpWrite = await svc.getCharacteristic(UUID.VEEPOO_WRITE);

      state.chars.vpNotify.addEventListener('characteristicvaluechanged', (ev) => {
        const bytes = new Uint8Array(ev.target.value.buffer);
        const parsed = parseVeepooNotification(bytes);
        log(`RX F0080002: ${bytesToHex(bytes)} -> ${parsed?.summary || ''}`);
        handleVeepooEvent(parsed);
      });
      await state.chars.vpNotify.startNotifications();
      log('Primary channel F0080001 ready.');
    } catch (e) {
      log(`F0080001 unavailable: ${e.message}`);
    }

    // 2. WeRun Pedometer Channel (0xFEE7)
    try {
      const wr = await server.getPrimaryService(UUID.WERUN_SVC);
      try {
        state.chars.mac = await wr.getCharacteristic(UUID.WERUN_MAC);
        const mv = await state.chars.mac.readValue();
        $('kpiMac').textContent = Array.from(new Uint8Array(mv.buffer), (b) => b.toString(16).padStart(2, '0')).join(':').toUpperCase();
      } catch (_) {}

      try {
        state.chars.steps = await wr.getCharacteristic(UUID.WERUN_STEPS);
        state.chars.steps.addEventListener('characteristicvaluechanged', (ev) => {
          const val = parseWeRun24(ev.target.value);
          if (val !== null) {
            state.steps = val;
            $('kpiSteps').textContent = val.toLocaleString();
            updateStepBar();
          }
        });
        await state.chars.steps.startNotifications();
      } catch (_) {}

      try {
        state.chars.goal = await wr.getCharacteristic(UUID.WERUN_GOAL);
      } catch (_) {}

      await refreshStepsAndGoal();
    } catch (e) {
      log(`0xFEE7 unavailable: ${e.message}`);
    }

    // 3. Bulk Telemetry Channel (F0020001)
    try {
      const f2 = await server.getPrimaryService(UUID.BULK_SVC);
      state.chars.bulkNotify = await f2.getCharacteristic(UUID.BULK_NOTIFY);
      state.chars.bulkWrite = await f2.getCharacteristic(UUID.BULK_WRITE);
      state.chars.bulkNotify.addEventListener('characteristicvaluechanged', (ev) => {
        const bytes = new Uint8Array(ev.target.value.buffer);
        const hex = bytesToHex(bytes);
        state.bulkFrames.push({ ts: new Date().toISOString(), channel: 'F0020002', len: bytes.length, hex });
        $('bulkCount').textContent = String(state.bulkFrames.length);
        log(`RX F0020002 (${bytes.length}B): ${hex}`);
        updateButtons();
      });
      await state.chars.bulkNotify.startNotifications();
      $('bulkF2Status').textContent = 'Listening';
      log('Bulk channel F0020001 subscribed.');
    } catch (_) {
      $('bulkF2Status').textContent = 'Unavailable';
    }

    // 4. Watch Face / UI Stream Channel (F0030001)
    try {
      const f3 = await server.getPrimaryService(UUID.UI_SVC);
      state.chars.uiNotify = await f3.getCharacteristic(UUID.UI_NOTIFY);
      state.chars.uiWrite = await f3.getCharacteristic(UUID.UI_WRITE);
      state.chars.uiNotify.addEventListener('characteristicvaluechanged', (ev) => {
        const bytes = new Uint8Array(ev.target.value.buffer);
        log(`RX F0030002: ${bytesToHex(bytes)}`);
      });
      await state.chars.uiNotify.startNotifications();
      log('UI/Dial channel F0030001 ready.');
    } catch (_) {}

    updateButtons();
  } catch (err) {
    log(`Connect error: ${err.message || err}`);
    updateButtons();
  }
}

function handleVeepooEvent(parsed) {
  if (!parsed) return;
  if (parsed.type === 'heart_rate') {
    if (parsed.busy) {
      $('hrStatus').textContent = 'Watch sensor is busy. Try again in a moment.';
    } else if (parsed.bpm > 0) {
      $('hrValue').textContent = String(parsed.bpm);
      $('hrStatus').textContent = `Updated at ${new Date().toLocaleTimeString()}`;
      state.hrHistory.unshift({ time: new Date().toLocaleTimeString(), bpm: parsed.bpm });
      renderHrHistory();
    }
  } else if (parsed.type === 'brightness') {
    $('brightDay').value = parsed.dayLevel || 6;
    $('brightNight').value = parsed.nightLevel || 2;
    $('brightStart').value = `${String(parsed.startH).padStart(2, '0')}:${String(parsed.startM).padStart(2, '0')}`;
    $('brightEnd').value = `${String(parsed.endH).padStart(2, '0')}:${String(parsed.endM).padStart(2, '0')}`;
    $('brightAuto').checked = parsed.auto;
  } else if (parsed.type === 'timeout') {
    $('timeoutRange').value = parsed.seconds;
    $('timeoutVal').textContent = `${parsed.seconds}s`;
  } else if (parsed.type === 'face') {
    $('faceIndex').value = parsed.index;
    $('faceType').value = String(parsed.uiType);
  }
}

function renderHrHistory() {
  const list = $('hrList');
  if (!state.hrHistory.length) {
    list.innerHTML = '<div class="empty-state">No readings recorded yet.</div>';
    return;
  }
  list.innerHTML = state.hrHistory.slice(0, 30)
    .map((r) => `<div class="reading-item"><span>${r.time}</span><strong>${r.bpm} BPM</strong></div>`)
    .join('');
}

async function refreshStepsAndGoal() {
  if (state.chars.steps) {
    try {
      const val = parseWeRun24(await state.chars.steps.readValue());
      if (val !== null) {
        state.steps = val;
        $('kpiSteps').textContent = val.toLocaleString();
      }
    } catch (e) { log(`Steps read error: ${e.message}`); }
  }
  if (state.chars.goal) {
    try {
      const g = parseWeRun24(await state.chars.goal.readValue());
      if (g !== null) {
        state.goal = g;
        $('kpiGoal').textContent = g.toLocaleString();
        if (g > 0) $('goalInput').value = g;
      }
    } catch (e) { log(`Goal read error: ${e.message}`); }
  }
  updateStepBar();
}

async function sendVP(bytes, label) {
  try {
    log(`TX F0080003 (${label}): ${bytesToHex(bytes)}`);
    await writeSafe(state.chars.vpWrite, bytes);
  } catch (err) {
    log(`TX error (${label}): ${err.message || err}`);
  }
}

function parseTimeStr(str) {
  const [hh, mm] = (str || '00:00').split(':').map((n) => parseInt(n, 10) || 0);
  return { hh, mm };
}

function downloadBlob(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Event Wiring ---
$('connectBtn').addEventListener('click', connectWatch);
$('disconnectBtn').addEventListener('click', () => state.device?.gatt?.disconnect());

$('syncTimeBtn').addEventListener('click', async () => {
  const { packet, hex, date } = buildTimeSyncPacket({
    password: parseInt($('pwdInput').value || '0', 10),
    is24h: $('clockMode').value === '1',
    leadSeconds: 0
  });
  $('manualHexOut').value = hex;
  await sendVP(packet, 'Time Sync 0xA1');
  $('lastSyncNote').textContent = `Synced to ${date.toLocaleString()}`;
});

$('refreshStepsBtn').addEventListener('click', refreshStepsAndGoal);

$('setGoalBtn').addEventListener('click', async () => {
  const g = parseInt($('goalInput').value || '8000', 10);
  try {
    const payload = buildWeRunGoal(g);
    await writeSafe(state.chars.goal, payload);
    log(`TX 0xFEA2 (Goal ${g}): ${bytesToHex(payload)}`);
    await refreshStepsAndGoal();
  } catch (e) {
    log(`Goal write error: ${e.message}`);
  }
});

$('findStartBtn').addEventListener('click', () => sendVP(buildFindWatchPacket(true), 'Find Watch Ring'));
$('findStopBtn').addEventListener('click', () => sendVP(buildFindWatchPacket(false), 'Find Watch Stop'));
$('readDisplayBtn').addEventListener('click', async () => {
  await sendVP(buildBrightnessPacket({ read: true }), 'Read Brightness');
  await sendVP(buildScreenTimeoutPacket(0, true), 'Read Timeout');
});
$('readFaceBtn').addEventListener('click', () => sendVP(buildScreenStylePacket(0, 0, true), 'Read Watch Face'));

$('setBrightBtn').addEventListener('click', () => {
  const s = parseTimeStr($('brightStart').value);
  const e = parseTimeStr($('brightEnd').value);
  sendVP(buildBrightnessPacket({
    read: false,
    startH: s.hh, startM: s.mm, endH: e.hh, endM: e.mm,
    nightLevel: parseInt($('brightNight').value, 10),
    dayLevel: parseInt($('brightDay').value, 10),
    auto: $('brightAuto').checked
  }), 'Set Brightness');
});
$('getBrightBtn').addEventListener('click', () => sendVP(buildBrightnessPacket({ read: true }), 'Read Brightness'));

$('timeoutRange').addEventListener('input', (e) => { $('timeoutVal').textContent = `${e.target.value}s`; });
$('setTimeoutBtn').addEventListener('click', () => sendVP(buildScreenTimeoutPacket(parseInt($('timeoutRange').value, 10), false), 'Set Timeout'));
$('getTimeoutBtn').addEventListener('click', () => sendVP(buildScreenTimeoutPacket(0, true), 'Read Timeout'));

$('setFaceBtn').addEventListener('click', () => {
  sendVP(buildScreenStylePacket(parseInt($('faceIndex').value, 10), parseInt($('faceType').value, 10), false), 'Switch Face');
});

$('wristSens').addEventListener('input', (e) => { $('wristSensVal').textContent = e.target.value; });
$('setWristBtn').addEventListener('click', () => {
  const s = parseTimeStr($('wristStart').value);
  const e = parseTimeStr($('wristEnd').value);
  sendVP(buildRaiseWristPacket({
    open: $('wristEnable').checked,
    startH: s.hh, startM: s.mm, endH: e.hh, endM: e.mm,
    level: parseInt($('wristSens').value, 10)
  }), 'Set Raise-to-Wake');
});

$('cdStartBtn').addEventListener('click', () => {
  const total = (parseInt($('cdMin').value || '0', 10) * 60) + parseInt($('cdSec').value || '0', 10);
  sendVP(buildCountdownPacket(Math.max(1, total), true), `Start Countdown ${total}s`);
});
$('cdStopBtn').addEventListener('click', () => sendVP(buildCountdownPacket(0, false), 'Cancel Countdown'));

$('hrStartBtn').addEventListener('click', () => {
  $('hrStatus').textContent = 'Measuring... hold wrist steady.';
  sendVP(buildHeartRatePacket(true), 'Start HR');
});
$('hrStopBtn').addEventListener('click', () => {
  $('hrStatus').textContent = 'Stopped.';
  sendVP(buildHeartRatePacket(false), 'Stop HR');
});

$('exportHrBtn').addEventListener('click', () => {
  if (!state.hrHistory.length) return;
  const rows = ['time,bpm', ...state.hrHistory.map((r) => `${r.time},${r.bpm}`)].join('\n');
  downloadBlob('fireboltt211-hr.csv', rows, 'text/csv');
});

// Bulk Export
$('bulkExportJsonBtn').addEventListener('click', () => {
  downloadBlob('fireboltt211-bulk.json', JSON.stringify(state.bulkFrames, null, 2), 'application/json');
});
$('bulkExportCsvBtn').addEventListener('click', () => {
  const rows = ['timestamp,channel,bytes,hex', ...state.bulkFrames.map((f) => `${f.ts},${f.channel},${f.len},${f.hex}`)].join('\n');
  downloadBlob('fireboltt211-bulk.csv', rows, 'text/csv');
});
$('bulkClearBtn').addEventListener('click', () => {
  state.bulkFrames = [];
  $('bulkCount').textContent = '0';
  updateButtons();
});

// Dial / Binary Streamer (F0030003)
$('dialFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) {
    state.dialBuffer = null;
    $('dialSize').textContent = '—';
    $('dialCrc').textContent = '—';
    updateButtons();
    return;
  }
  const buf = new Uint8Array(await file.arrayBuffer());
  state.dialBuffer = buf;
  $('dialSize').textContent = `${(buf.length / 1024).toFixed(1)} KB`;
  $('dialCrc').textContent = `0x${crc32(buf).toString(16).toUpperCase().padStart(8, '0')}`;
  log(`Loaded binary "${file.name}" (${buf.length} bytes, CRC32 ${$('dialCrc').textContent}).`);
  updateButtons();
});

$('dialSafetyLock').addEventListener('change', updateButtons);

$('dialSendBtn').addEventListener('click', async () => {
  if (!state.dialBuffer || !state.chars.uiWrite) return;
  state.abortDial = false;
  const chunkSize = parseInt($('dialChunk').value, 10);
  const delayMs = parseInt($('dialDelay').value || '15', 10);
  const total = state.dialBuffer.length;

  $('dialSendBtn').disabled = true;
  $('dialAbortBtn').disabled = false;
  log(`Streaming ${total} bytes to F0030003 (${chunkSize}B chunks, ${delayMs}ms pacing)...`);

  try {
    for (let off = 0; off < total; off += chunkSize) {
      if (state.abortDial) {
        log('Binary stream aborted by user.');
        break;
      }
      const slice = state.dialBuffer.subarray(off, Math.min(off + chunkSize, total));
      await writeSafe(state.chars.uiWrite, slice, true);
      const pct = Math.min(100, Math.round(((off + slice.length) / total) * 100));
      $('dialProgress').style.width = `${pct}%`;
      await new Promise((r) => setTimeout(r, delayMs));
    }
    if (!state.abortDial) log('Binary stream complete.');
  } catch (err) {
    log(`Stream error: ${err.message || err}`);
  } finally {
    $('dialAbortBtn').disabled = true;
    updateButtons();
  }
});

$('dialAbortBtn').addEventListener('click', () => { state.abortDial = true; });

// Raw Packet Composer & Manual Fallback
$('sendRawBtn').addEventListener('click', async () => {
  const bytes = hexToBytes($('rawHexInput').value);
  if (!bytes) { log('Invalid hex payload (must be even-length hex).'); return; }
  const target = $('txTarget').value;
  const charMap = { f008: state.chars.vpWrite, f002: state.chars.bulkWrite, f003: state.chars.uiWrite };
  const char = charMap[target];
  if (!char) { log(`Target channel ${target.toUpperCase()} not available.`); return; }
  try {
    log(`TX ${target.toUpperCase()}0003: ${bytesToHex(bytes)}`);
    await writeSafe(char, bytes, target !== 'f008');
  } catch (err) {
    log(`Raw TX error: ${err.message}`);
  }
});

function refreshManualHex(copy = false) {
  const { hex, date } = buildTimeSyncPacket({
    password: parseInt($('pwdInput').value || '0', 10),
    is24h: $('clockMode').value === '1',
    leadSeconds: parseInt($('leadSec').value || '15', 10)
  });
  $('manualHexOut').value = hex;
  if (copy) {
    $('manualHexOut').select();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(hex);
    } else {
      document.execCommand('copy');
    }
    log(`Copied manual nRF hex for ${date.toLocaleString()}`);
  }
}

$('copyHexBtn').addEventListener('click', () => refreshManualHex(true));
$('clearLogBtn').addEventListener('click', () => { $('consoleLog').textContent = 'Log cleared.'; });

refreshManualHex(false);
updateButtons();
        
