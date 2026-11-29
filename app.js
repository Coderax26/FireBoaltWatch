import {
  UUID,
  bytesToHex,
  hexToBytes,
  crc16Modbus,
  imageDataToRgb565,
  CMD_BATTERY_READ,
  CMD_STEPS_READ,
  CMD_HR_START,
  CMD_HR_STOP,
  CMD_SPO2_START,
  CMD_SPO2_STOP,
  CMD_BP_START,
  CMD_BP_STOP,
  CMD_WRIST_READ,
  buildTimeSyncPacket,
  buildFindWatchPacket,
  buildBrightnessPacket,
  buildScreenTimeoutPacket,
  buildRaiseWristPacket,
  buildScreenStylePacket,
  buildCountdownPacket,
  buildReadWatchUiInfoPacket,
  buildCustomUiStylePacket,
  buildEnterUiUpdatePacket,
  buildDoogStartPacket,
  buildDoogClearPacket,
  buildDoogEndPacket,
  buildDoogCrcPacket,
  parseWeRun24,
  buildWeRunGoal,
  parseVeepooNotification
} from './veepoo-protocol.js';

const $ = (id) => document.getElementById(id);

const state = {
  device: null,
  chars: {
    vpWrite: null, vpNotify: null,
    bulkWrite: null, bulkNotify: null,
    uiCtrl: null, uiData: null,
    steps: null, goal: null, mac: null
  },
  hasJLService: false,
  steps: 0,
  goal: 8000,
  readings: [],
  bulkFrames: [],
  uiInfo: null,
  loadedImage: null,
  convertedBin: null,
  convertedCrc: 0,
  doogWaiter: null,
  vpWaiter: null,
  abortDoog: false,
  txQueue: Promise.resolve()
};

function log(msg) {
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const el = $('consoleLog');
  el.textContent += `\n[${ts}] ${msg}`;
  el.scrollTop = el.scrollHeight;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

// --- Analog + Digital Clock ---
function tickClock() {
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  $('handHour').setAttribute('transform', `rotate(${((h % 12) + m / 60) * 30} 60 60)`);
  $('handMin').setAttribute('transform', `rotate(${(m + s / 60) * 6} 60 60)`);
  $('handSec').setAttribute('transform', `rotate(${s * 6} 60 60)`);

  const use24h = $('clockMode').value === '1';
  $('liveTime').textContent = now.toLocaleTimeString('en-GB', { hour12: !use24h });
  $('liveDate').textContent = now.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  const offMin = -now.getTimezoneOffset();
  const sign = offMin >= 0 ? '+' : '-';
  const abs = Math.abs(offMin);
  $('tzBadge').textContent = `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}
setInterval(tickClock, 1000);
tickClock();

if (!navigator.bluetooth) {
  $('btBanner').hidden = false;
  $('connectBtn').disabled = true;
}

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
  throw new Error('No supported GATT write method.');
}

// Serialized & paced write queue for F0080003 so back-to-back commands never drop
function enqueueVP(bytes, label, delayAfter = 220) {
  state.txQueue = state.txQueue.then(async () => {
    if (!state.chars.vpWrite) return;
    log(`TX F0080003 (${label}): ${bytesToHex(bytes)}`);
    await writeSafe(state.chars.vpWrite, bytes, false);
    if (delayAfter > 0) await sleep(delayAfter);
  }).catch((err) => {
    log(`TX error (${label}): ${err.message || err}`);
  });
  return state.txQueue;
}

function updateButtons() {
  const connected = Boolean(state.device?.gatt?.connected);
  const hasVP = connected && Boolean(state.chars.vpWrite);
  const hasUI = connected && Boolean(state.chars.uiCtrl) && Boolean(state.chars.uiData);

  $('statusPill').classList.toggle('online', connected);
  $('statusText').textContent = connected ? 'CONNECTED' : 'OFFLINE';
  $('connectBtn').hidden = connected;
  $('disconnectBtn').hidden = !connected;
  if (!connected) $('batPill').hidden = true;

  [
    'syncTimeBtn', 'refreshAllBtn', 'findStartBtn', 'findStopBtn', 'readDisplayBtn', 'readUiInfoBtn',
    'setBrightBtn', 'getBrightBtn', 'setTimeoutBtn', 'getTimeoutBtn', 'setFaceBtn', 'getFaceBtn',
    'setWristBtn', 'getWristBtn', 'cdStartBtn', 'cdStopBtn',
    'hrStartBtn', 'hrStopBtn', 'spo2StartBtn', 'spo2StopBtn', 'bpStartBtn', 'bpStopBtn',
    'detectUiBtn', 'applyUiStyleBtn', 'sendRawBtn'
  ].forEach((id) => { $(id).disabled = !hasVP; });

  $('setGoalBtn').disabled = !(connected && state.chars.goal);

  const hasBulk = state.bulkFrames.length > 0;
  $('bulkExportJsonBtn').disabled = !hasBulk;
  $('bulkExportCsvBtn').disabled = !hasBulk;
  $('bulkClearBtn').disabled = !hasBulk;

  $('downloadBinBtn').disabled = !state.convertedBin;
  $('downloadPngBtn').disabled = !state.loadedImage;

  const isJL = state.uiInfo?.spec?.engine === 'JL';
  $('doogUploadBtn').disabled = !(hasVP && hasUI && state.convertedBin && $('doogConfirm').checked && !isJL);
}

function clearConnectionState() {
  Object.keys(state.chars).forEach((key) => { state.chars[key] = null; });
  state.hasJLService = false;
  state.uiInfo = null;
  state.txQueue = Promise.resolve();
}

function bluetoothErrorMessage(error) {
  if (!error) return 'Unknown Bluetooth error.';
  if (error.name === 'NotFoundError') return 'No device was selected. Choose a watch from the Bluetooth picker.';
  if (error.name === 'SecurityError') return 'Bluetooth access is blocked. Open this page over HTTPS and allow Bluetooth permissions.';
  if (error.name === 'NotAllowedError') return 'Bluetooth permission was denied or the watch picker was closed.';
  if (error.name === 'NetworkError') return 'GATT connection failed. Move close to the watch, wake it, and disconnect it from its companion app.';
  if (error.name === 'InvalidStateError') return 'The browser could not complete the connection. Turn the watch Bluetooth off/on and retry.';
  if (error.name === 'NotSupportedError') return 'Bluetooth services are not available in this browser. Use Chrome on Android or desktop.';
  return error.message || String(error);
}

function updateStepBar() {
  const pct = state.goal > 0 ? Math.min(100, Math.round((state.steps / state.goal) * 100)) : 0;
  $('stepBar').style.width = `${pct}%`;
}

function addReading(kind, value) {
  state.readings.unshift({ time: new Date().toLocaleTimeString(), kind, value });
  const list = $('hrList');
  list.innerHTML = state.readings.slice(0, 35)
    .map((r) => `<div class="reading-item"><span>${r.time} · ${r.kind}</span><strong>${r.value}</strong></div>`)
    .join('');
}

// --- Connect & Auto-Authenticate ---
async function connectWatch() {
  if (!navigator.bluetooth) {
    log('Connect error: Web Bluetooth is unavailable in this browser/context.');
    $('btBanner').hidden = false;
    return;
  }
  if (!window.isSecureContext) {
    log('Connect error: Web Bluetooth requires HTTPS or localhost.');
    $('btBanner').hidden = false;
    return;
  }

  log('Scanning for BLE devices...');
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [UUID.VEEPOO_SVC, UUID.BULK_SVC, UUID.UI_SVC, UUID.WERUN_SVC, UUID.JL_SVC]
    });

    state.device = device;
    device.addEventListener('gattserverdisconnected', () => {
      log('Watch disconnected.');
      clearConnectionState();
      $('bulkF2Status').textContent = 'Idle';
      updateButtons();
    });

    log(`Connecting to ${device.name || 'unnamed device'}...`);
    const server = await device.gatt.connect();
    log('GATT connected. Discovering services...');

    // Detect JieLi service presence
    try {
      await server.getPrimaryService(UUID.JL_SVC);
      state.hasJLService = true;
      log('Detected 0xAE00 (JieLi RCSP service present).');
    } catch (_) {
      state.hasJLService = false;
    }

    let discoveredServices = 0;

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
        if (state.vpWaiter && state.vpWaiter.match(parsed)) {
          const resolve = state.vpWaiter.resolve;
          state.vpWaiter = null;
          resolve(parsed);
        }
      });
      await state.chars.vpNotify.startNotifications();
      discoveredServices++;
      log('F0080001 ready (Notify ON).');
    } catch (e) {
      log(`F0080001 unavailable: ${e.message}`);
    }

    // 2. WeRun Service (0xFEE7)
    try {
      const wr = await server.getPrimaryService(UUID.WERUN_SVC);
      discoveredServices++;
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
      try { state.chars.goal = await wr.getCharacteristic(UUID.WERUN_GOAL); } catch (_) {}
      await refreshWeRun();
    } catch (_) {}

    // 3. Bulk Capture Channel (F0020001)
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
      discoveredServices++;
      $('bulkF2Status').textContent = 'Listening';
    } catch (_) {
      $('bulkF2Status').textContent = 'Unavailable';
    }

    // 4. UI / DOOG Transfer Channel (F0030001)
    try {
      const f3 = await server.getPrimaryService(UUID.UI_SVC);
      state.chars.uiCtrl = await f3.getCharacteristic(UUID.UI_CTRL);
      state.chars.uiData = await f3.getCharacteristic(UUID.UI_DATA);
      state.chars.uiCtrl.addEventListener('characteristicvaluechanged', (ev) => {
        const bytes = new Uint8Array(ev.target.value.buffer);
        log(`RX F0030002 (DOOG): ${bytesToHex(bytes)}`);
        if (state.doogWaiter && state.doogWaiter.match(bytes)) {
          const resolve = state.doogWaiter.resolve;
          state.doogWaiter = null;
          resolve(bytes);
        }
      });
      await state.chars.uiCtrl.startNotifications();
      discoveredServices++;
      log('F0030001 DOOG channel ready.');
    } catch (_) {}

    updateButtons();

    if (discoveredServices === 0) {
      log('No supported CHRONOS services were found. GATT connected, but this device is not a compatible Veepoo/Fire-Boltt watch or its official app is holding the connection.');
    }

    // Auto-authenticate (0xA1) + read battery, steps, and dial specs
    if ($('autoAuthCheck').checked && state.chars.vpWrite) {
      await runAuthAndSync();
      await enqueueVP(CMD_BATTERY_READ, 'Read Battery 0xA0');
      await enqueueVP(CMD_STEPS_READ, 'Read Veepoo Steps 0xA8');
      await enqueueVP(buildReadWatchUiInfoPacket(0x02), 'Detect Watch Specs 50 02 02');
    }
  } catch (err) {
    const message = bluetoothErrorMessage(err);
    log(`Connect error: ${message}`);
    clearConnectionState();
    updateButtons();
  }
}

async function runAuthAndSync() {
  const { packet, hex, date } = buildTimeSyncPacket({
    password: parseInt($('pwdInput').value || '0', 10),
    is24h: $('clockMode').value === '1',
    leadSeconds: 0
  });
  $('manualHexOut').value = hex;
  await enqueueVP(packet, 'Auth + Time Sync 0xA1', 350);
  $('lastSyncNote').textContent = `Authenticated & synced at ${date.toLocaleTimeString()}`;
}

async function refreshWeRun() {
  if (state.chars.steps) {
    try {
      const v = parseWeRun24(await state.chars.steps.readValue());
      if (v !== null) { state.steps = v; $('kpiSteps').textContent = v.toLocaleString(); }
    } catch (_) {}
  }
  if (state.chars.goal) {
    try {
      const g = parseWeRun24(await state.chars.goal.readValue());
      if (g !== null) { state.goal = g; $('kpiGoal').textContent = g.toLocaleString(); if (g > 0) $('goalInput').value = g; }
    } catch (_) {}
  }
  updateStepBar();
}

function handleVeepooEvent(p) {
  if (!p) return;
  $('quickReplyNote').textContent = p.summary;

  if (p.type === 'battery') {
    $('kpiBat').textContent = `${p.percent}%${p.charging ? ' ⚡' : ''}`;
    $('batText').textContent = `BAT ${p.percent}%`;
    $('batPill').hidden = false;
  } else if (p.type === 'vp_steps' && p.steps >= state.steps) {
    state.steps = p.steps;
    $('kpiSteps').textContent = p.steps.toLocaleString();
    updateStepBar();
  } else if (p.type === 'heart_rate') {
    if (p.busy) $('hrStatus').textContent = 'Sensor busy. Try again.';
    else if (p.bpm > 0) {
      $('hrValue').textContent = String(p.bpm);
      $('hrStatus').textContent = `Updated ${new Date().toLocaleTimeString()}`;
      addReading('HR', `${p.bpm} BPM`);
    }
  } else if (p.type === 'spo2') {
    if (p.spo2 > 0) {
      $('spo2Value').textContent = String(p.spo2);
      addReading('SpO2', `${p.spo2}%`);
    }
    $('spo2Status').textContent = `Progress: ${p.progress}%`;
  } else if (p.type === 'bp') {
    if (p.sys > 0 && p.dia > 0) {
      $('bpValue').textContent = `${p.sys}/${p.dia}`;
      addReading('BP', `${p.sys}/${p.dia} mmHg`);
    }
    $('bpStatus').textContent = `Progress: ${p.progress}%`;
  } else if (p.type === 'brightness') {
    $('brightDay').value = p.dayLevel || 6;
    $('brightNight').value = p.nightLevel || 2;
    $('brightStart').value = `${String(p.startH).padStart(2, '0')}:${String(p.startM).padStart(2, '0')}`;
    $('brightEnd').value = `${String(p.endH).padStart(2, '0')}:${String(p.endM).padStart(2, '0')}`;
    $('brightAuto').checked = p.auto;
  } else if (p.type === 'timeout') {
    $('timeoutRange').value = p.seconds;
    $('timeoutVal').textContent = `${p.seconds}s`;
  } else if (p.type === 'face') {
    $('faceIndex').value = p.index;
    $('faceType').value = String(p.uiType);
  } else if (p.type === 'wrist') {
    $('wristEnable').checked = p.open;
    $('wristStart').value = `${String(p.startH).padStart(2, '0')}:${String(p.startM).padStart(2, '0')}`;
    $('wristEnd').value = `${String(p.endH).padStart(2, '0')}:${String(p.endM).padStart(2, '0')}`;
    $('wristSens').value = p.level;
    $('wristSensVal').textContent = String(p.level);
  } else if (p.type === 'ui_info') {
    state.uiInfo = p;
    $('uiSpecLabel').textContent = `${p.spec.w}×${p.spec.h} ${p.spec.round ? 'Round' : 'Rect'}`;
    $('uiEngineLabel').textContent = `${p.spec.engine} (#${p.uiCode})`;
    $('uiAddrLabel').textContent = `0x${p.addr.toString(16).toUpperCase()}`;
    $('dialW').value = p.spec.w;
    $('dialH').value = p.spec.h;
    $('dialCanvas').classList.toggle('round-mask', p.spec.round);
    $('uiTimePos').value = String(p.timePos || 1);
    $('uiUpWidget').value = String(p.upType || 0);
    $('uiDownWidget').value = String(p.downType || 0);
    $('uiColor').value = p.colorHex;

    const isJL = p.spec.engine === 'JL';
    $('jlWarnBanner').hidden = !isJL;
    if (isJL) $('jlTypeName').textContent = `${p.spec.name}, code ${p.uiCode}`;
    renderStudioCanvas();
    updateButtons();
  }
}

// --- Watch Face Studio Canvas & RGB565 Converter ---
function renderStudioCanvas() {
  const canvas = $('dialCanvas');
  const w = Math.max(80, Math.min(512, parseInt($('dialW').value || '240', 10)));
  const h = Math.max(80, Math.min(512, parseInt($('dialH').value || '280', 10)));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  if (!state.loadedImage) return;

  const img = state.loadedImage;
  const zoom = parseInt($('imgZoom').value || '100', 10) / 100;
  const scale = Math.max(w / img.width, h / img.height) * zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);

  const imgData = ctx.getImageData(0, 0, w, h);
  const bigEndian = $('rgbOrder').value === 'be';
  const bin = imageDataToRgb565(imgData, { bigEndian, pad4: true });
  state.convertedBin = bin;
  state.convertedCrc = crc16Modbus(bin);

  $('uiPayloadLabel').textContent = `${(bin.length / 1024).toFixed(1)}KB · CRC 0x${state.convertedCrc.toString(16).toUpperCase().padStart(4, '0')}`;
  $('doogStatus').textContent = `Ready: ${w}×${h} RGB565 (${bin.length} bytes, CRC16 0x${state.convertedCrc.toString(16).toUpperCase().padStart(4, '0')}).`;
  updateButtons();
}

function waitForVP(matchFn, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { state.vpWaiter = null; reject(new Error('Timeout waiting for F0080002 ACK')); }, timeoutMs);
    state.vpWaiter = {
      match: matchFn,
      resolve: (val) => { clearTimeout(timer); resolve(val); }
    };
  });
}

function waitForDoog(matchFn, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { state.doogWaiter = null; reject(new Error('Timeout waiting for F0030002 DOOG reply')); }, timeoutMs);
    state.doogWaiter = {
      match: matchFn,
      resolve: (val) => { clearTimeout(timer); resolve(val); }
    };
  });
}

async function runDoogUpload() {
  if (!state.convertedBin || !state.chars.uiCtrl || !state.chars.uiData) return;
  if (!state.uiInfo) {
    $('doogStatus').textContent = 'Detecting watch flash address first (50 02 02)...';
    const infoPromise = waitForVP((p) => p?.type === 'ui_info', 5000);
    await enqueueVP(buildReadWatchUiInfoPacket(0x02), 'Detect Watch Specs');
    try { await infoPromise; } catch (e) { $('doogStatus').textContent = e.message; return; }
  }
  if (state.uiInfo.spec.engine === 'JL') {
    $('doogStatus').textContent = 'Blocked: JieLi chipset detected (uses 0xAE00 RCSP, not F003 DOOG).';
    return;
  }

  state.abortDoog = false;
  $('doogUploadBtn').disabled = true;
  $('doogAbortBtn').disabled = false;

  const bin = state.convertedBin;
  const crc = state.convertedCrc;
  const addr = state.uiInfo.addr;
  const chunkSize = parseInt($('doogChunk').value, 10);
  const delayMs = parseInt($('doogDelay').value || '12', 10);

  try {
    // Step 1: Enter Custom UI Update Mode on F0080003
    $('doogStatus').textContent = '1/5 Entering watch UI update mode (50 01 02)...';
    const enterPromise = waitForVP((p) => p?.type === 'ui_enter_ack', 5000);
    await enqueueVP(buildEnterUiUpdatePacket(addr, bin.length), 'Enter UI Update Mode', 100);
    await enterPromise;

    // Step 2: Start DOOG Update on F0030002
    $('doogStatus').textContent = '2/5 Starting DOOG session on F0030002...';
    const startAck = waitForDoog((b) => b[0] === 0x05, 6000);
    await writeSafe(state.chars.uiCtrl, buildDoogStartPacket(false), false);
    await startAck;

    // Step 3: Clear Flash on F0030002 and wait for 01 03 (erase complete)
    $('doogStatus').textContent = '3/5 Erasing watch dial flash memory...';
    const eraseDone = waitForDoog((b) => b[0] === 0x01 && b[1] === 0x03, 20000);
    await writeSafe(state.chars.uiCtrl, buildDoogClearPacket(addr, bin.length), false);
    await eraseDone;

    // Step 4: Stream RGB565 payload to F0030003
    $('doogStatus').textContent = '4/5 Streaming RGB565 dial pixels...';
    for (let off = 0; off < bin.length; off += chunkSize) {
      if (state.abortDoog) throw new Error('Upload aborted by user.');
      const slice = bin.subarray(off, Math.min(off + chunkSize, bin.length));
      await writeSafe(state.chars.uiData, slice, true);
      const pct = Math.min(100, Math.round(((off + slice.length) / bin.length) * 100));
      $('doogProgress').style.width = `${pct}%`;
      if (off % (chunkSize * 10) === 0) $('doogStatus').textContent = `4/5 Streaming RGB565... ${pct}%`;
      await sleep(delayMs);
    }

    // Step 5: End & CRC-16/MODBUS Verify on F0030002
    $('doogStatus').textContent = '5/5 Finalizing & verifying CRC-16/MODBUS...';
    const endAck = waitForDoog((b) => b[0] === 0x02, 6000);
    await writeSafe(state.chars.uiCtrl, buildDoogEndPacket(), false);
    await endAck;

    const crcAck = waitForDoog((b) => b[0] === 0x03 && b.length >= 3, 6000);
    await writeSafe(state.chars.uiCtrl, buildDoogCrcPacket(crc), false);
    const devReply = await crcAck;
    const devCrc = devReply[1] | (devReply[2] << 8);

    if (devCrc === crc) {
      $('doogStatus').textContent = `Success! Watch CRC 0x${devCrc.toString(16).toUpperCase()} matched.`;
      log(`DOOG upload complete! CRC matched (0x${devCrc.toString(16).toUpperCase()}).`);
    } else {
      $('doogStatus').textContent = `CRC mismatch: watch=0x${devCrc.toString(16).toUpperCase()}, local=0x${crc.toString(16).toUpperCase()}`;
    }
  } catch (err) {
    $('doogStatus').textContent = `Upload failed: ${err.message}`;
    log(`DOOG error: ${err.message}`);
  } finally {
    $('doogAbortBtn').disabled = true;
    updateButtons();
  }
}

// --- Helper & Button Wiring ---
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

$('connectBtn').addEventListener('click', connectWatch);
$('disconnectBtn').addEventListener('click', () => state.device?.gatt?.disconnect());
$('syncTimeBtn').addEventListener('click', runAuthAndSync);

$('refreshAllBtn').addEventListener('click', async () => {
  await refreshWeRun();
  await enqueueVP(CMD_BATTERY_READ, 'Read Battery 0xA0');
  await enqueueVP(CMD_STEPS_READ, 'Read Veepoo Steps 0xA8');
});

$('setGoalBtn').addEventListener('click', async () => {
  const g = parseInt($('goalInput').value || '8000', 10);
  try {
    const payload = buildWeRunGoal(g);
    await writeSafe(state.chars.goal, payload);
    log(`TX 0xFEA2 (Goal ${g}): ${bytesToHex(payload)}`);
    await refreshWeRun();
  } catch (e) { log(`Goal write error: ${e.message}`); }
});

$('findStartBtn').addEventListener('click', () => enqueueVP(buildFindWatchPacket(true), 'Find Watch Ring'));
$('findStopBtn').addEventListener('click', () => enqueueVP(buildFindWatchPacket(false), 'Find Watch Stop'));

$('readDisplayBtn').addEventListener('click', async () => {
  await enqueueVP(buildBrightnessPacket({ read: true }), 'Read Brightness 0xB1');
  await enqueueVP(buildScreenTimeoutPacket(0, true), 'Read Timeout 0xB4');
  await enqueueVP(CMD_WRIST_READ, 'Read Raise-to-Wake 0xAA');
});

$('readUiInfoBtn').addEventListener('click', () => enqueueVP(buildReadWatchUiInfoPacket(0x02), 'Read Watch UI Specs 50 02 02'));
$('detectUiBtn').addEventListener('click', () => enqueueVP(buildReadWatchUiInfoPacket(0x02), 'Read Watch UI Specs 50 02 02'));

$('setBrightBtn').addEventListener('click', () => {
  const s = parseTimeStr($('brightStart').value);
  const e = parseTimeStr($('brightEnd').value);
  enqueueVP(buildBrightnessPacket({
    read: false, startH: s.hh, startM: s.mm, endH: e.hh, endM: e.mm,
    nightLevel: parseInt($('brightNight').value, 10),
    dayLevel: parseInt($('brightDay').value, 10),
    auto: $('brightAuto').checked
  }), 'Set Brightness 0xB1');
});
$('getBrightBtn').addEventListener('click', () => enqueueVP(buildBrightnessPacket({ read: true }), 'Read Brightness 0xB1'));

$('timeoutRange').addEventListener('input', (e) => { $('timeoutVal').textContent = `${e.target.value}s`; });
$('setTimeoutBtn').addEventListener('click', () => enqueueVP(buildScreenTimeoutPacket(parseInt($('timeoutRange').value, 10), false), 'Set Timeout 0xB4'));
$('getTimeoutBtn').addEventListener('click', () => enqueueVP(buildScreenTimeoutPacket(0, true), 'Read Timeout 0xB4'));

$('setFaceBtn').addEventListener('click', () => enqueueVP(buildScreenStylePacket(parseInt($('faceIndex').value, 10), parseInt($('faceType').value, 10), false), 'Switch Face Slot 0xC7'));
$('getFaceBtn').addEventListener('click', () => enqueueVP(buildScreenStylePacket(0, 0, true), 'Read Face Slot 0xC7'));

$('wristSens').addEventListener('input', (e) => { $('wristSensVal').textContent = e.target.value; });
$('setWristBtn').addEventListener('click', () => {
  const s = parseTimeStr($('wristStart').value);
  const e = parseTimeStr($('wristEnd').value);
  enqueueVP(buildRaiseWristPacket({
    open: $('wristEnable').checked, startH: s.hh, startM: s.mm, endH: e.hh, endM: e.mm,
    level: parseInt($('wristSens').value, 10)
  }), 'Set Raise-to-Wake 0xAA');
});
$('getWristBtn').addEventListener('click', () => enqueueVP(CMD_WRIST_READ, 'Read Raise-to-Wake 0xAA'));

$('cdStartBtn').addEventListener('click', () => {
  const total = (parseInt($('cdMin').value || '0', 10) * 60) + parseInt($('cdSec').value || '0', 10);
  enqueueVP(buildCountdownPacket(Math.max(1, total), true), `Start Countdown ${total}s`);
});
$('cdStopBtn').addEventListener('click', () => enqueueVP(buildCountdownPacket(0, false), 'Cancel Countdown'));

$('hrStartBtn').addEventListener('click', () => { $('hrStatus').textContent = 'Measuring...'; enqueueVP(CMD_HR_START, 'Start HR 0xD0'); });
$('hrStopBtn').addEventListener('click', () => { $('hrStatus').textContent = 'Stopped.'; enqueueVP(CMD_HR_STOP, 'Stop HR 0xD0'); });
$('spo2StartBtn').addEventListener('click', () => { $('spo2Status').textContent = 'Measuring SpO2...'; enqueueVP(CMD_SPO2_START, 'Start SpO2 0x80'); });
$('spo2StopBtn').addEventListener('click', () => { $('spo2Status').textContent = 'Stopped.'; enqueueVP(CMD_SPO2_STOP, 'Stop SpO2 0x80'); });
$('bpStartBtn').addEventListener('click', () => { $('bpStatus').textContent = 'Measuring BP...'; enqueueVP(CMD_BP_START, 'Start BP 0x90'); });
$('bpStopBtn').addEventListener('click', () => { $('bpStatus').textContent = 'Stopped.'; enqueueVP(CMD_BP_STOP, 'Stop BP 0x90'); });

$('exportHrBtn').addEventListener('click', () => {
  if (!state.readings.length) return;
  const rows = ['time,sensor,value', ...state.readings.map((r) => `${r.time},${r.kind},${r.value}`)].join('\n');
  downloadBlob('fireboltt211-sensors.csv', rows, 'text/csv');
});

// Watch Face Studio Events
$('photoInput').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    state.loadedImage = img;
    renderStudioCanvas();
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
});

['dialW', 'dialH', 'rgbOrder'].forEach((id) => $(id).addEventListener('change', renderStudioCanvas));
$('imgZoom').addEventListener('input', (e) => { $('zoomVal').textContent = `${e.target.value}%`; renderStudioCanvas(); });

$('downloadBinBtn').addEventListener('click', () => {
  if (!state.convertedBin) return;
  downloadBlob(`bsw211-${$('dialW').value}x${$('dialH').value}.bin`, state.convertedBin, 'application/octet-stream');
});
$('downloadPngBtn').addEventListener('click', () => {
  $('dialCanvas').toBlob((blob) => { if (blob) downloadBlob(`bsw211-${$('dialW').value}x${$('dialH').value}.png`, blob, 'image/png'); }, 'image/png');
});

$('applyUiStyleBtn').addEventListener('click', () => {
  enqueueVP(buildCustomUiStylePacket({
    isDefaultBg: false,
    timePos: parseInt($('uiTimePos').value, 10),
    upType: parseInt($('uiUpWidget').value, 10),
    downType: parseInt($('uiDownWidget').value, 10),
    hexColor: $('uiColor').value
  }), 'Set Custom Dial Layout 50 03 02');
});

$('doogConfirm').addEventListener('change', updateButtons);
$('doogUploadBtn').addEventListener('click', runDoogUpload);
$('doogAbortBtn').addEventListener('click', () => { state.abortDoog = true; });

// Bulk Export
$('bulkExportJsonBtn').addEventListener('click', () => downloadBlob('fireboltt211-bulk.json', JSON.stringify(state.bulkFrames, null, 2), 'application/json'));
$('bulkExportCsvBtn').addEventListener('click', () => {
  const rows = ['timestamp,channel,bytes,hex', ...state.bulkFrames.map((f) => `${f.ts},${f.channel},${f.len},${f.hex}`)].join('\n');
  downloadBlob('fireboltt211-bulk.csv', rows, 'text/csv');
});
$('bulkClearBtn').addEventListener('click', () => { state.bulkFrames = []; $('bulkCount').textContent = '0'; updateButtons(); });

// Console & Manual Fallback
$('sendRawBtn').addEventListener('click', async () => {
  const bytes = hexToBytes($('rawHexInput').value);
  if (!bytes) { log('Invalid hex string.'); return; }
  const target = $('txTarget').value;
  const map = { f008: state.chars.vpWrite, f002: state.chars.bulkWrite, f003c: state.chars.uiCtrl, f003d: state.chars.uiData };
  const char = map[target];
  if (!char) { log(`Target ${target} unavailable.`); return; }
  try {
    log(`TX ${target.toUpperCase()}: ${bytesToHex(bytes)}`);
    await writeSafe(char, bytes, target === 'f002' || target === 'f003d');
  } catch (e) { log(`Raw TX error: ${e.message}`); }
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
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(hex);
    else document.execCommand('copy');
    log(`Copied manual nRF hex for ${date.toLocaleString()}`);
  }
}
$('copyHexBtn').addEventListener('click', () => refreshManualHex(true));
$('clearLogBtn').addEventListener('click', () => { $('consoleLog').textContent = 'Log cleared.'; });

refreshManualHex(false);
updateButtons();
