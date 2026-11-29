export const UUID = {
  VEEPOO_SVC: 'f0080001-0451-4000-b000-000000000000',
  VEEPOO_NOTIFY: 'f0080002-0451-4000-b000-000000000000',
  VEEPOO_WRITE: 'f0080003-0451-4000-b000-000000000000',
  BULK_SVC: 'f0020001-0451-4000-b000-000000000000',
  BULK_NOTIFY: 'f0020002-0451-4000-b000-000000000000',
  BULK_WRITE: 'f0020003-0451-4000-b000-000000000000',
  UI_SVC: 'f0030001-0451-4000-b000-000000000000',
  UI_CTRL: 'f0030002-0451-4000-b000-000000000000',
  UI_DATA: 'f0030003-0451-4000-b000-000000000000',
  JL_SVC: 0xAE00,
  WERUN_SVC: 0xFEE7,
  WERUN_MAC: 0xFEC9,
  WERUN_STEPS: 0xFEA1,
  WERUN_GOAL: 0xFEA2
};

export const WATCH_UI_TYPES = {
  1: { name: 'ROUND_240_240', w: 240, h: 240, round: true, engine: 'DOOG' },
  2: { name: 'RECT_240_240', w: 240, h: 240, round: false, engine: 'DOOG' },
  3: { name: 'RECT_240_280', w: 240, h: 280, round: false, engine: 'DOOG' },
  4: { name: 'RECT_240_280_QFN', w: 240, h: 280, round: false, engine: 'DOOG' },
  5: { name: 'ROUND_240_240_QFN', w: 240, h: 240, round: true, engine: 'DOOG' },
  6: { name: 'RECT_240_295', w: 240, h: 295, round: false, engine: 'DOOG' },
  7: { name: 'RECT_240_295_QFN', w: 240, h: 295, round: false, engine: 'DOOG' },
  8: { name: 'ROUND_360_360_QFN', w: 360, h: 360, round: true, engine: 'DOOG' },
  9: { name: 'RECT_240_280_BLACK_QFN', w: 240, h: 280, round: false, engine: 'DOOG' },
  10: { name: 'RECT_80_160', w: 80, h: 160, round: false, engine: 'DOOG' },
  12: { name: 'RECT_135_240_QFN', w: 135, h: 240, round: false, engine: 'DOOG' },
  13: { name: 'RECT_172_320_QFN', w: 172, h: 320, round: false, engine: 'DOOG' },
  14: { name: 'RECT_167_240_QFN', w: 167, h: 240, round: false, engine: 'DOOG' },
  15: { name: 'RECT_240_284_QFN', w: 240, h: 284, round: false, engine: 'DOOG' },
  16: { name: 'RECT_240_286_QFN', w: 240, h: 286, round: false, engine: 'DOOG' },
  17: { name: 'RECT_320_380_QFN', w: 320, h: 380, round: false, engine: 'DOOG' },
  18: { name: 'RECT_200_320_QFN', w: 200, h: 320, round: false, engine: 'DOOG' },
  48: { name: 'ROUND_JL_360_360', w: 360, h: 360, round: true, engine: 'JL' },
  49: { name: 'RECT_JL_240_280', w: 240, h: 280, round: false, engine: 'JL' },
  50: { name: 'RECT_JL_240_284', w: 240, h: 284, round: false, engine: 'JL' },
  51: { name: 'RECT_JL_240_286', w: 240, h: 286, round: false, engine: 'JL' },
  52: { name: 'RECT_JL_368_448', w: 368, h: 448, round: false, engine: 'JL' },
  53: { name: 'ROUND_JL_466_466', w: 466, h: 466, round: true, engine: 'JL' },
  54: { name: 'ROUND_JL_412_412', w: 412, h: 412, round: true, engine: 'JL' },
  55: { name: 'RECT_JL_320_380', w: 320, h: 380, round: false, engine: 'JL' },
  56: { name: 'RECT_JL_240_296', w: 240, h: 296, round: false, engine: 'JL' },
  57: { name: 'RECT_JL_320_386', w: 320, h: 386, round: false, engine: 'JL' },
  58: { name: 'RECT_JL_410_502', w: 410, h: 502, round: false, engine: 'JL' },
  59: { name: 'RECT_JL_240_292', w: 240, h: 292, round: false, engine: 'JL' },
  60: { name: 'ROUND_JL_240_240', w: 240, h: 240, round: true, engine: 'JL' },
  61: { name: 'RECT_JL_200_320', w: 200, h: 320, round: false, engine: 'JL' },
  62: { name: 'RECT_JL_172_320', w: 172, h: 320, round: false, engine: 'JL' },
  63: { name: 'ROUND_JL_390_390', w: 390, h: 390, round: true, engine: 'JL' },
  64: { name: 'RECT_JL_390_450', w: 390, h: 450, round: false, engine: 'JL' },
  65: { name: 'ROUND_JL_416_416', w: 416, h: 416, round: true, engine: 'JL' },
  66: { name: 'RECT_JL_240_296_APPLE', w: 240, h: 296, round: false, engine: 'JL' },
  67: { name: 'ROUND_JL_320_320', w: 320, h: 320, round: true, engine: 'JL' },
  68: { name: 'RECT_JL_240_280_APPLE', w: 240, h: 280, round: false, engine: 'JL' },
  69: { name: 'RECT_JL_240_284_APPLE', w: 240, h: 284, round: false, engine: 'JL' },
  70: { name: 'RECT_JL_240_286_APPLE', w: 240, h: 286, round: false, engine: 'JL' },
  71: { name: 'RECT_JL_368_448_APPLE', w: 368, h: 448, round: false, engine: 'JL' },
  72: { name: 'RECT_JL_320_380_APPLE', w: 320, h: 380, round: false, engine: 'JL' },
  73: { name: 'RECT_JL_320_386_APPLE', w: 320, h: 386, round: false, engine: 'JL' },
  74: { name: 'RECT_JL_410_502_APPLE', w: 410, h: 502, round: false, engine: 'JL' },
  75: { name: 'RECT_JL_240_292_APPLE', w: 240, h: 292, round: false, engine: 'JL' },
  76: { name: 'ROUND_JL_240_240_APPLE', w: 240, h: 240, round: true, engine: 'JL' },
  77: { name: 'ROUND_JL_360_360_APPLE', w: 360, h: 360, round: true, engine: 'JL' },
  78: { name: 'ROUND_JL_412_412_APPLE', w: 412, h: 412, round: true, engine: 'JL' },
  79: { name: 'ROUND_JL_466_466_APPLE', w: 466, h: 466, round: true, engine: 'JL' },
  80: { name: 'ROUND_JL_480_480', w: 480, h: 480, round: true, engine: 'JL' },
  81: { name: 'RECT_JL_240_240', w: 240, h: 240, round: false, engine: 'JL' },
  82: { name: 'RECT_JL_228_460', w: 228, h: 460, round: false, engine: 'JL' },
  83: { name: 'RECT_JL_320_360', w: 320, h: 360, round: false, engine: 'JL' },
  84: { name: 'ROUND_JL_360_360_QHYF', w: 360, h: 360, round: true, engine: 'JL' },
  85: { name: 'RECT_JL_410_502_TYPE1', w: 410, h: 502, round: false, engine: 'JL' },
  86: { name: 'RECT_JL_360_360', w: 360, h: 360, round: false, engine: 'JL' },
  87: { name: 'ROUND_JL_480_480_EARTH', w: 480, h: 480, round: true, engine: 'JL' },
  88: { name: 'RECT_JL_360_360_LANDSCAPE', w: 360, h: 360, round: false, engine: 'JL' },
  89: { name: 'RECT_JL_320_386_EARTH', w: 320, h: 386, round: false, engine: 'JL' },
  90: { name: 'RECT_JL_320_386_CANTON', w: 320, h: 386, round: false, engine: 'JL' },
  91: { name: 'ZK_ROUND_466', w: 466, h: 466, round: true, engine: 'ZK' },
  92: { name: 'ZK_ROUND_360', w: 360, h: 360, round: true, engine: 'ZK' },
  93: { name: 'ZK_RECT_240_296', w: 240, h: 296, round: false, engine: 'ZK' },
  94: { name: 'ZK_RECT_240_280', w: 240, h: 280, round: false, engine: 'ZK' },
  95: { name: 'ZK_RECT_240_284', w: 240, h: 284, round: false, engine: 'ZK' },
  97: { name: 'ZK_RECT_200_320', w: 200, h: 320, round: false, engine: 'ZK' },
  99: { name: 'ZK_RECT_368_448', w: 368, h: 448, round: false, engine: 'ZK' },
  101: { name: 'ZK_RECT_172_320', w: 172, h: 320, round: false, engine: 'ZK' },
  102: { name: 'ZK_RECT_320_386', w: 320, h: 386, round: false, engine: 'ZK' },
  122: { name: 'ZK_ROUND_240', w: 240, h: 240, round: true, engine: 'ZK' },
  123: { name: 'ROUND_JL_466_466_EARTH', w: 466, h: 466, round: true, engine: 'JL' },
  125: { name: 'RECT_JL_410_502_EARTH', w: 410, h: 502, round: false, engine: 'JL' },
  126: { name: 'RECT_JL_410_502_AURORA', w: 410, h: 502, round: false, engine: 'JL' }
};

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function hexToBytes(hexStr) {
  const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
  if (!clean || clean.length % 2 !== 0) return null;
  return new Uint8Array(clean.match(/.{2}/g).map((h) => parseInt(h, 16)));
}

export function crc16Modbus(bytes) {
  let crc = 0xFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? (crc >>> 1) ^ 0xA001 : crc >>> 1;
  }
  return crc & 0xFFFF;
}

export function padUiPayload4(bytes) {
  const rem = bytes.length % 4;
  if (!rem) return bytes;
  const padded = new Uint8Array(bytes.length + 4 - rem);
  padded.fill(0xFF);
  padded.set(bytes);
  return padded;
}

export function imageDataToRgb565(imageData, { bigEndian = true, pad4 = true } = {}) {
  const { data, width, height } = imageData;
  const out = new Uint8Array(width * height * 2);
  let offset = 0;
  for (let i = 0; i < data.length; i += 4) {
    const rgb = ((data[i] & 0xF8) << 8) | ((data[i + 1] & 0xFC) << 3) | (data[i + 2] >> 3);
    if (bigEndian) { out[offset++] = rgb >> 8; out[offset++] = rgb & 0xFF; }
    else { out[offset++] = rgb & 0xFF; out[offset++] = rgb >> 8; }
  }
  return pad4 ? padUiPayload4(out) : out;
}

export const CMD_BATTERY_READ = new Uint8Array([0xA0, 0x00]);
export const CMD_STEPS_READ = new Uint8Array([0xA8, 0x00]);
export const CMD_HR_START = new Uint8Array([0xD0, 0x01]);
export const CMD_HR_STOP = new Uint8Array([0xD0, 0x00]);
export const CMD_SPO2_START = new Uint8Array([0x80, 0x01, 0x02]);
export const CMD_SPO2_STOP = new Uint8Array([0x80, 0x02, 0x02]);
export const CMD_BP_START = new Uint8Array([0x90, 0x01, 0x00]);
export const CMD_BP_STOP = new Uint8Array([0x90, 0x00, 0x00]);
export const CMD_WRIST_READ = new Uint8Array([0xAA, 0x02, 0x00, 0x00, 0x01, 0x01]);

export function buildTimeSyncPacket({ password = 0, is24h = false, leadSeconds = 0 } = {}) {
  const now = new Date(Date.now() + leadSeconds * 1000);
  const pkt = new Uint8Array(20);
  pkt[0] = 0xA1;
  pkt[1] = password & 0xFF;
  pkt[2] = (password >>> 8) & 0xFF;
  pkt[4] = (now.getFullYear() >>> 8) & 0xFF;
  pkt[5] = now.getFullYear() & 0xFF;
  pkt[6] = now.getMonth() + 1;
  pkt[7] = now.getDate();
  pkt[8] = now.getHours();
  pkt[9] = now.getMinutes();
  pkt[10] = now.getSeconds();
  pkt[11] = is24h ? 1 : 0;
  pkt[12] = 1;
  pkt[13] = (-now.getTimezoneOffset() / 15) & 0xFF;
  return { packet: pkt, hex: bytesToHex(pkt), date: now };
}

export function buildFindWatchPacket(start = true) {
  const pkt = new Uint8Array(20); pkt[0] = 0xB5; pkt[1] = start ? 0x0A : 0x0B; return pkt;
}

export function buildBrightnessPacket({ read = false, startH = 22, startM = 0, endH = 7, endM = 0, nightLevel = 2, dayLevel = 6, auto = true } = {}) {
  const pkt = new Uint8Array(20); pkt[0] = 0xB1; pkt[1] = read ? 2 : 1;
  if (!read) [startH, startM, endH, endM, nightLevel, dayLevel, auto ? 1 : 0].forEach((v, i) => { pkt[i + 2] = v & 0xFF; });
  return pkt;
}

export function buildScreenTimeoutPacket(seconds = 8, read = false) {
  const pkt = new Uint8Array(20); pkt[0] = 0xB4; pkt[1] = read ? 2 : 1; pkt[2] = read ? 0 : seconds & 0xFF; return pkt;
}

export function buildRaiseWristPacket({ open = true, startH = 7, startM = 0, endH = 23, endM = 0, level = 5 } = {}) {
  return new Uint8Array([0xAA, open ? 1 : 0, startH & 0xFF, startM & 0xFF, endH & 0xFF, endM & 0xFF, level & 0xFF]);
}

export function buildScreenStylePacket(index = 0, type = 0, read = false) {
  const pkt = new Uint8Array(20); pkt[0] = 0xC7; pkt[1] = read ? 2 : 1;
  if (!read) { pkt[2] = index & 0xFF; pkt[3] = type & 0xFF; }
  return pkt;
}

export function buildCountdownPacket(totalSeconds = 300, start = true) {
  const pkt = new Uint8Array(20); pkt[0] = 0xB2; pkt[1] = start ? 1 : 2; pkt[3] = totalSeconds & 0xFF;
  pkt[4] = (totalSeconds >>> 8) & 0xFF; pkt[5] = (totalSeconds >>> 16) & 0xFF; pkt[6] = start ? 1 : 0; return pkt;
}

export function buildReadWatchUiInfoPacket(fromType = 2) {
  const pkt = new Uint8Array(20); pkt[0] = 0x50; pkt[1] = 2; pkt[2] = fromType & 0xFF; return pkt;
}

export function buildCustomUiStylePacket({ isDefaultBg = false, timePos = 1, upType = 1, downType = 2, hexColor = '#FFFFFF' } = {}) {
  const clean = hexColor.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 255;
  const g = parseInt(clean.slice(2, 4), 16) || 255;
  const b = parseInt(clean.slice(4, 6), 16) || 255;
  const pkt = new Uint8Array(20); pkt[0] = 0x50; pkt[1] = 3; pkt[2] = 2;
  pkt[3] = ((isDefaultBg ? 1 : 0) << 5) | (timePos & 0x1F);
  pkt[4] = ((upType & 0x0F) << 4) | (downType & 0x0F);
  pkt[5] = b; pkt[6] = g; pkt[7] = r; return pkt;
}

export function buildEnterUiUpdatePacket(address, fileLength) {
  const pkt = new Uint8Array(20); pkt[0] = 0x50; pkt[1] = 1; pkt[2] = 2;
  for (let i = 0; i < 4; i++) { pkt[3 + i] = (address >>> (8 * i)) & 0xFF; pkt[7 + i] = (fileLength >>> (8 * i)) & 0xFF; }
  return pkt;
}

export function buildDoogStartPacket(fastMode = false) { return new Uint8Array([0x44, 0x4F, 0x4F, 0x47, 5, fastMode ? 1 : 0]); }

export function buildDoogClearPacket(address, fileLength) {
  const pkt = new Uint8Array(13); pkt.set([0x44, 0x4F, 0x4F, 0x47, 1]);
  for (let i = 0; i < 4; i++) { pkt[5 + i] = (address >>> (8 * i)) & 0xFF; pkt[9 + i] = (fileLength >>> (8 * i)) & 0xFF; }
  return pkt;
}

export function buildDoogEndPacket() { const pkt = new Uint8Array(20); pkt.set([0x44, 0x4F, 0x4F, 0x47, 2]); return pkt; }

export function buildDoogCrcPacket(crc16) {
  const pkt = new Uint8Array(20); pkt.set([0x44, 0x4F, 0x4F, 0x47, 3]); pkt[5] = crc16 & 0xFF; pkt[6] = (crc16 >>> 8) & 0xFF; return pkt;
}

export function parseWeRun24(dataView) {
  if (!dataView || dataView.byteLength < 4 || (dataView.getUint8(0) & 1) === 0) return null;
  return dataView.getUint8(1) | (dataView.getUint8(2) << 8) | (dataView.getUint8(3) << 16);
}

export function buildWeRunGoal(goal) { return new Uint8Array([1, goal & 0xFF, (goal >>> 8) & 0xFF, (goal >>> 16) & 0xFF]); }

export function parseVeepooNotification(bytes) {
  if (!bytes || bytes.length === 0) return null;
  const cmd = bytes[0];
  if (cmd === 0xA1) return { type: 'auth_time', ok: bytes[3] === 0 || bytes[3] === 1, summary: `Auth/Time ACK (b3=0x${(bytes[3] ?? 0).toString(16)})`, raw: bytes };
  if (cmd === 0xA0 && bytes.length >= 5) {
    const levelBars = bytes[1], batteryState = bytes[2], percentVal = bytes[4];
    const isPercent = bytes.length > 6 && bytes[6] === 1;
    const percent = isPercent || (percentVal > 0 && percentVal <= 100) ? percentVal : Math.min(100, levelBars * 25);
    return { type: 'battery', percent, levelBars, charging: batteryState === 1 || batteryState === 2, summary: `Battery: ${percent}% (bars=${levelBars}, state=${batteryState})`, raw: bytes };
  }
  if (cmd === 0xA8 && bytes.length >= 5) {
    const steps = ((bytes[1] << 24) | (bytes[2] << 16) | (bytes[3] << 8) | bytes[4]) >>> 0;
    return { type: 'vp_steps', steps, summary: `Veepoo Steps: ${steps.toLocaleString()}`, raw: bytes };
  }
  if (cmd === 0xD0 && bytes.length >= 2) {
    const bpm = bytes[1], busy = bytes.length >= 6 && bytes[2] === 3;
    return { type: 'heart_rate', bpm, busy, summary: busy ? 'HR sensor busy' : `HR: ${bpm} BPM`, raw: bytes };
  }
  if (cmd === 0x80 && bytes.length >= 6) return { type: 'spo2', spo2: bytes[3], progress: bytes[5], hr: bytes.length > 7 ? bytes[7] : 0, summary: `SpO2: ${bytes[3]}% (progress=${bytes[5]}%)`, raw: bytes };
  if (cmd === 0x90 && bytes.length >= 5) return { type: 'bp', sys: bytes[1], dia: bytes[2], progress: bytes[4], summary: `BP: ${bytes[1]}/${bytes[2]} mmHg (progress=${bytes[4]}%)`, raw: bytes };
  if (cmd === 0xB1 && bytes.length >= 9) return { type: 'brightness', startH: bytes[3], startM: bytes[4], endH: bytes[5], endM: bytes[6], nightLevel: bytes[7], dayLevel: bytes[8], auto: bytes.length > 9 ? bytes[9] === 1 : true, summary: `Brightness day=${bytes[8]}, night=${bytes[7]}`, raw: bytes };
  if (cmd === 0xB4 && bytes.length >= 7) return { type: 'timeout', seconds: bytes[3], min: bytes[4], max: bytes[5], def: bytes[6], summary: `Screen timeout: ${bytes[3]}s (range ${bytes[4]}–${bytes[5]}s)`, raw: bytes };
  if (cmd === 0xC7 && bytes.length >= 5) return { type: 'face', index: bytes[3], uiType: bytes[4], summary: `Active face slot=${bytes[3]}, type=${bytes[4]}`, raw: bytes };
  if (cmd === 0xAA && bytes.length >= 8) return { type: 'wrist', open: bytes[7] === 1 || bytes[7] === 2, startH: bytes[3], startM: bytes[4], endH: bytes[5], endM: bytes[6], level: bytes.length > 8 ? bytes[8] : 5, summary: `Raise-to-wake open=${bytes[7] === 1 || bytes[7] === 2}, level=${bytes[8] ?? '-'}`, raw: bytes };
  if (cmd === 0x50 && bytes.length >= 4) {
    const action = bytes[1], fromType = bytes[2];
    if (action === 2 && fromType === 2 && bytes.length >= 19) {
      const addr = (bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24)) >>> 0;
      const maxLen = (bytes[8] | (bytes[9] << 8) | (bytes[10] << 16)) >>> 0;
      const uiCode = bytes[11], spec = WATCH_UI_TYPES[uiCode] || { name: `UNKNOWN_${uiCode}`, w: 240, h: 280, round: false, engine: 'DOOG' };
      const isDefaultBg = ((bytes[12] >> 5) & 7) === 1, timePos = bytes[12] & 0x1F;
      const upType = (bytes[13] >> 4) & 0x0F, downType = bytes[13] & 0x0F;
      const colorHex = `#${bytes[16].toString(16).padStart(2, '0')}${bytes[15].toString(16).padStart(2, '0')}${bytes[14].toString(16).padStart(2, '0')}`.toUpperCase();
      const crc = bytes[17] | (bytes[18] << 8);
      return { type: 'ui_info', addr, maxLen, uiCode, spec, isDefaultBg, timePos, upType, downType, colorHex, crc, summary: `Dial Spec: ${spec.name} (${spec.w}x${spec.h}, engine=${spec.engine}), addr=0x${addr.toString(16)}, max=${Math.round(maxLen / 1024)}KB`, raw: bytes };
    }
    if (action === 1) {
      const status = bytes[3];
      return { type: 'ui_enter_ack', ok: status === 1 || status === 0, status, summary: `UI Update Mode ACK (status=0x${status.toString(16)})`, raw: bytes };
    }
    if (action === 3) return { type: 'ui_style_ack', status: bytes[3], summary: `Custom Dial Style ACK (status=0x${bytes[3].toString(16)})`, raw: bytes };
  }
  return { type: 'unknown', summary: `Opcode 0x${cmd.toString(16).toUpperCase()}`, raw: bytes };
}
