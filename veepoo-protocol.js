export const UUID = {
  // Primary Veepoo Command Channel
  VEEPOO_SVC: 'f0080001-0451-4000-b000-000000000000',
  VEEPOO_NOTIFY: 'f0080002-0451-4000-b000-000000000000',
  VEEPOO_WRITE: 'f0080003-0451-4000-b000-000000000000',

  // Bulk Historical / Sensor Log Channel
  BULK_SVC: 'f0020001-0451-4000-b000-000000000000',
  BULK_NOTIFY: 'f0020002-0451-4000-b000-000000000000',
  BULK_WRITE: 'f0020003-0451-4000-b000-000000000000',

  // Watch Face / UI Asset Transfer Channel
  UI_SVC: 'f0030001-0451-4000-b000-000000000000',
  UI_NOTIFY: 'f0030002-0451-4000-b000-000000000000',
  UI_WRITE: 'f0030003-0451-4000-b000-000000000000',

  // WeChat / WeRun Pedometer Service
  WERUN_SVC: 0xFEE7,
  WERUN_MAC: 0xFEC9,
  WERUN_STEPS: 0xFEA1,
  WERUN_GOAL: 0xFEA2
};

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function hexToBytes(hexStr) {
  const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
  if (!clean || clean.length % 2 !== 0) return null;
  return new Uint8Array(clean.match(/.{2}/g).map((h) => parseInt(h, 16)));
}

export function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// 0xA1: Password Verification + Time Sync (vp_ca)
export function buildTimeSyncPacket({ password = 0, is24h = false, leadSeconds = 0 } = {}) {
  const now = new Date(Date.now() + leadSeconds * 1000);
  const tzUnits = (-now.getTimezoneOffset() / 15) & 0xFF;
  const pkt = new Uint8Array(20);
  pkt[0] = 0xA1;
  pkt[1] = password & 0xFF;
  pkt[2] = (password >>> 8) & 0xFF;
  pkt[3] = 0x00;
  pkt[4] = (now.getFullYear() >>> 8) & 0xFF;
  pkt[5] = now.getFullYear() & 0xFF;
  pkt[6] = now.getMonth() + 1;
  pkt[7] = now.getDate();
  pkt[8] = now.getHours();
  pkt[9] = now.getMinutes();
  pkt[10] = now.getSeconds();
  pkt[11] = is24h ? 1 : 0;
  pkt[12] = 0x01;
  pkt[13] = tzUnits;
  return { packet: pkt, hex: bytesToHex(pkt), date: now };
}

// 0xB5: Find Watch Ring/Stop (vp_aq)
export function buildFindWatchPacket(start = true) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xB5;
  pkt[1] = start ? 0x0A : 0x0B;
  return pkt;
}

// 0xD0: Optical Heart Rate Start/Stop (vp_bd)
export function buildHeartRatePacket(start = true) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xD0;
  pkt[1] = start ? 0x01 : 0x00;
  return pkt;
}

// 0xB1: Screen Brightness Read/Write (vp_ci)
export function buildBrightnessPacket({ read = false, startH = 22, startM = 0, endH = 7, endM = 0, nightLevel = 2, dayLevel = 6, auto = true } = {}) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xB1;
  pkt[1] = read ? 0x02 : 0x01;
  if (!read) {
    pkt[2] = startH & 0xFF;
    pkt[3] = startM & 0xFF;
    pkt[4] = endH & 0xFF;
    pkt[5] = endM & 0xFF;
    pkt[6] = nightLevel & 0xFF;
    pkt[7] = dayLevel & 0xFF;
    pkt[8] = auto ? 1 : 0;
  }
  return pkt;
}

// 0xB4: Screen-On Duration Read/Set (vp_ck)
export function buildScreenTimeoutPacket(seconds = 8, read = false) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xB4;
  pkt[1] = read ? 0x02 : 0x01;
  pkt[2] = read ? 0x00 : (seconds & 0xFF);
  return pkt;
}

// 0xAA: Raise-to-Wake Schedule & Sensitivity (vp_br)
export function buildRaiseWristPacket({ open = true, startH = 7, startM = 0, endH = 23, endM = 0, level = 5 } = {}) {
  const pkt = new Uint8Array(7);
  pkt[0] = 0xAA;
  pkt[1] = open ? 0x01 : 0x00;
  pkt[2] = startH & 0xFF;
  pkt[3] = startM & 0xFF;
  pkt[4] = endH & 0xFF;
  pkt[5] = endM & 0xFF;
  pkt[6] = level & 0xFF;
  return pkt;
}

// 0xC7: Watch Face / Screen Style Read/Switch (vp_cj)
export function buildScreenStylePacket(index = 0, type = 0, read = false) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xC7;
  pkt[1] = read ? 0x02 : 0x01;
  if (!read) {
    pkt[2] = index & 0xFF;
    pkt[3] = type & 0xFF;
  }
  return pkt;
}

// 0xB2: Countdown Timer Start/Cancel (vp_s)
export function buildCountdownPacket(totalSeconds = 300, start = true) {
  const pkt = new Uint8Array(20);
  pkt[0] = 0xB2;
  pkt[1] = start ? 0x01 : 0x02;
  pkt[2] = 0x00; // countdown ID
  pkt[3] = totalSeconds & 0xFF;
  pkt[4] = (totalSeconds >>> 8) & 0xFF;
  pkt[5] = (totalSeconds >>> 16) & 0xFF;
  pkt[6] = start ? 0x01 : 0x00; // open watch UI
  return pkt;
}

// 0xFEE7 WeRun 24-bit Little-Endian Step / Goal Parser & Encoder
export function parseWeRun24(dataView) {
  if (!dataView || dataView.byteLength < 4) return null;
  if ((dataView.getUint8(0) & 0x01) === 0) return null;
  return dataView.getUint8(1) | (dataView.getUint8(2) << 8) | (dataView.getUint8(3) << 16);
}

export function buildWeRunGoal(goal) {
  return new Uint8Array([0x01, goal & 0xFF, (goal >>> 8) & 0xFF, (goal >>> 16) & 0xFF]);
}

// Decode incoming notifications on F0080002
export function parseVeepooNotification(bytes) {
  if (!bytes || bytes.length === 0) return null;
  const cmd = bytes[0];

  if (cmd === 0xA1) {
    return { type: 'auth_time', summary: `Auth/Time ACK (status=0x${(bytes[3] ?? 0).toString(16)})`, raw: bytes };
  }
  if (cmd === 0xD0 && bytes.length >= 2) {
    const bpm = bytes[1];
    const busy = bytes.length >= 6 && bytes[2] === 3;
    return { type: 'heart_rate', bpm, busy, summary: busy ? 'HR sensor busy' : `HR reading: ${bpm} BPM`, raw: bytes };
  }
  if (cmd === 0xB1 && bytes.length >= 9) {
    return {
      type: 'brightness',
      startH: bytes[3], startM: bytes[4], endH: bytes[5], endM: bytes[6],
      nightLevel: bytes[7], dayLevel: bytes[8],
      auto: bytes.length > 9 ? bytes[9] === 1 : true,
      summary: `Brightness day=${bytes[8]}, night=${bytes[7]} (${bytes[3]}:${String(bytes[4]).padStart(2, '0')}–${bytes[5]}:${String(bytes[6]).padStart(2, '0')})`,
      raw: bytes
    };
  }
  if (cmd === 0xB4 && bytes.length >= 7) {
    return {
      type: 'timeout',
      seconds: bytes[3], min: bytes[4], max: bytes[5], def: bytes[6],
      summary: `Screen timeout: ${bytes[3]}s (range ${bytes[4]}–${bytes[5]}s)`,
      raw: bytes
    };
  }
  if (cmd === 0xC7 && bytes.length >= 5) {
    return {
      type: 'face',
      index: bytes[3],
      uiType: bytes[4],
      summary: `Watch face index=${bytes[3]}, type=${bytes[4]}`,
      raw: bytes
    };
  }
  if (cmd === 0xAA && bytes.length >= 8) {
    return {
      type: 'wrist',
      open: bytes[7] === 1 || bytes[7] === 2,
      startH: bytes[3], startM: bytes[4], endH: bytes[5], endM: bytes[6],
      level: bytes.length > 8 ? bytes[8] : 5,
      summary: `Raise-to-wake level=${bytes[8] ?? '-'}`,
      raw: bytes
    };
  }
  if (cmd === 0xB2) {
    return { type: 'countdown', summary: `Countdown response (0x${(bytes[1] ?? 0).toString(16)})`, raw: bytes };
  }
  return { type: 'unknown', summary: `Opcode 0x${cmd.toString(16).toUpperCase()}: ${bytesToHex(bytes)}`, raw: bytes };
      }
