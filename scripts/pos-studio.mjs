/* eslint-disable no-undef */
import express from 'express';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { SerialPort } from 'serialport';

// ============================================================
// Configuration
// ============================================================
const HOST = '127.0.0.1';
const PORT = 3458;
const SESSION_ID = randomUUID();
const MAX_RECORDS = 20000;
const MAX_PAYLOAD_BYTES = 8192;
const MAX_HISTORY = 100;
const MAX_TEMPLATES = 30;
const MAX_TEMPLATE_STRING = 8000;
const MAX_TEMPLATE_NAME = 80;

const SEND_CONTEXTS = new Set(['manual', 'payment-experiment', 'quick-example']);

// ============================================================
// Errors & validation
// ============================================================
class StudioError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'StudioError';
    this.status = status;
  }
}

function validatePath(value) {
  if (typeof value !== 'string') {
    throw new StudioError('مسیر پورت سریال الزامی است.');
  }
  const path = value.trim();
  if (!path) {
    throw new StudioError('مسیر پورت سریال الزامی است.');
  }
  const hasControl = Array.from(path).some((char) => char.charCodeAt(0) < 0x20);
  if (path.length > 256 || hasControl) {
    throw new StudioError('مسیر پورت سریال نامعتبر است.');
  }
  return path;
}

function validateConfig(body) {
  const source = body || {};
  const baudRate = Number(source.baudRate ?? 9600);
  if (!Number.isInteger(baudRate) || baudRate < 300 || baudRate > 921600) {
    throw new StudioError('نرخ Baud نامعتبر است. مقداری بین ۳۰۰ تا ۹۲۱۶۰۰ انتخاب کنید.');
  }

  const dataBits = Number(source.dataBits ?? 8);
  if (![5, 6, 7, 8].includes(dataBits)) {
    throw new StudioError('تعداد Data Bits نامعتبر است. مقادیر مجاز: 5، 6، 7 یا 8.');
  }

  const stopBits = Number(source.stopBits ?? 1);
  if (![1, 1.5, 2].includes(stopBits)) {
    throw new StudioError('تعداد Stop Bits نامعتبر است. مقادیر مجاز: 1، 1.5 یا 2.');
  }

  const parity = source.parity ?? 'none';
  if (!['none', 'even', 'odd', 'mark', 'space'].includes(parity)) {
    throw new StudioError('مقدار Parity نامعتبر است.');
  }

  const flowControl = source.flowControl ?? 'none';
  if (!['none', 'rtscts', 'xonxoff'].includes(flowControl)) {
    throw new StudioError('نوع Flow Control نامعتبر است.');
  }

  return {
    baudRate,
    dataBits,
    stopBits,
    parity,
    flowControl,
    rtscts: flowControl === 'rtscts',
    xon: flowControl === 'xonxoff',
    xoff: flowControl === 'xonxoff',
  };
}

function parseHexString(input) {
  if (typeof input !== 'string') {
    throw new StudioError('داده HEX نامعتبر است.');
  }
  const cleaned = input.replace(/0x/gi, '').replace(/[\s,;:_-]/g, '');
  if (!cleaned) {
    throw new StudioError('فرمان خالی است.');
  }
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new StudioError('فرمان HEX شامل کاراکترهای غیرمجاز است.');
  }
  if (cleaned.length % 2 !== 0) {
    throw new StudioError('طول رشته HEX باید زوج باشد؛ هر بایت دقیقاً دو رقم است.');
  }
  return Buffer.from(cleaned, 'hex');
}

// ============================================================
// Text / byte helpers
// ============================================================
function hexFromBuffer(buf) {
  return buf
    .toString('hex')
    .replace(/(..)/g, '$1 ')
    .trim()
    .toUpperCase();
}

function escapeAscii(buf) {
  let out = '';
  for (const byte of buf) {
    if (byte === 0x5c) out += '\\\\';
    else if (byte === 0x0a) out += '\\n';
    else if (byte === 0x0d) out += '\\r';
    else if (byte === 0x09) out += '\\t';
    else if (byte >= 0x20 && byte <= 0x7e) out += String.fromCharCode(byte);
    else out += '\\x' + byte.toString(16).padStart(2, '0').toUpperCase();
  }
  return out;
}

function decodeUtf8(buf) {
  try {
    return new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(buf);
  } catch (error) {
    return '[UTF-8 decode error]';
  }
}

function escapeUnicode(text) {
  let out = '';
  for (const ch of text) {
    const codePoint = ch.codePointAt(0);
    if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (codePoint < 0x20 || codePoint === 0x7f) {
      out += '\\u' + codePoint.toString(16).padStart(4, '0').toUpperCase();
    } else {
      out += ch;
    }
  }
  return out;
}

function luhnValid(digits) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let value = Number(digits[i]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }
  return sum % 10 === 0;
}

function asciiView(buffer) {
  let out = '';
  for (const byte of buffer) {
    out += byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : '\n';
  }
  return out;
}

function detectSensitiveData(buffer) {
  const view = asciiView(buffer);
  if (/%B\d{12,19}\^/.test(view)) return true;
  if (/\d{12,19}[=D]\d{4}/.test(view)) return true;
  const pattern = /(?:\d[ -]?){13,19}/g;
  let match;
  while ((match = pattern.exec(view))) {
    const digits = match[0].replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) {
      return true;
    }
  }
  return false;
}

function maskSensitiveText(text) {
  return text
    .replace(/(?:\d[ -]?){13,19}/g, (match) => {
      const digits = match.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) return match;
      if (!luhnValid(digits) && !/[=^]/.test(match)) return match;
      return match.replace(/\d/g, '*');
    })
    .replace(/\d{12,19}[=D]\d{4}/g, (match) => match.replace(/\d/g, '*'))
    .replace(/%B\d{12,19}\^/g, (match) => match.replace(/\d/g, '*'));
}

function buildRecord(direction, buffer, meta = {}) {
  const now = new Date();
  const sensitive = detectSensitiveData(buffer);
  let ascii = escapeAscii(buffer);
  let utf8 = escapeUnicode(decodeUtf8(buffer));
  if (sensitive) {
    ascii = maskSensitiveText(ascii);
    utf8 = maskSensitiveText(utf8);
  }

  let hasNonPrintable = false;
  let hasNonAscii = false;
  for (const byte of buffer) {
    if (byte < 0x20 || byte === 0x7f) hasNonPrintable = true;
    if (byte > 0x7e) hasNonAscii = true;
  }

  return {
    id: 0,
    timestamp: now.toISOString(),
    timestampMs: now.getTime(),
    direction,
    source: meta.source === 'simulator' ? 'simulator' : 'serial',
    simulated: Boolean(meta.simulated),
    context: meta.context || 'incoming',
    note: meta.note || null,
    byteLength: buffer.length,
    hex: hexFromBuffer(buffer),
    bytes: Array.from(buffer),
    ascii,
    utf8,
    hasNonPrintable,
    hasNonAscii,
    sensitive,
  };
}

// ============================================================
// Record store (bounded memory)
// ============================================================
class RecordStore {
  constructor(maxRecords) {
    this.maxRecords = maxRecords;
    this.records = [];
    this.nextId = 1;
    this.rxChunks = 0;
    this.txChunks = 0;
    this.rxBytes = 0;
    this.txBytes = 0;
    this.dropped = 0;
  }

  add(direction, buffer, meta) {
    const record = buildRecord(direction, buffer, meta);
    record.id = this.nextId;
    this.nextId += 1;

    if (direction === 'rx') {
      this.rxChunks += 1;
      this.rxBytes += buffer.length;
    } else {
      this.txChunks += 1;
      this.txBytes += buffer.length;
    }

    this.records.push(record);
    if (this.records.length > this.maxRecords) {
      const excess = this.records.length - this.maxRecords;
      this.records.splice(0, excess);
      this.dropped += excess;
    }
    return record;
  }

  clear() {
    this.records = [];
    this.nextId = 1;
    this.rxChunks = 0;
    this.txChunks = 0;
    this.rxBytes = 0;
    this.txBytes = 0;
    this.dropped = 0;
  }

  stats() {
    return {
      rxChunks: this.rxChunks,
      txChunks: this.txChunks,
      rxBytes: this.rxBytes,
      txBytes: this.txBytes,
      totalEvents: this.rxChunks + this.txChunks,
      buffered: this.records.length,
      dropped: this.dropped,
      maxRecords: this.maxRecords,
    };
  }

  listSince(since, limit) {
    const filtered = this.records.filter((record) => record.id > since);
    return filtered.slice(-limit);
  }

  exportRecords() {
    return this.records.map((record) => {
      if (!record.sensitive) return record;
      return {
        ...record,
        hex: '[REDACTED]',
        bytes: null,
        ascii: '[REDACTED - SENSITIVE DATA]',
        utf8: '[REDACTED - SENSITIVE DATA]',
        redacted: true,
      };
    });
  }
}

const store = new RecordStore(MAX_RECORDS);

// ============================================================
// Studio state
// ============================================================
const state = {
  serialPort: null,
  simulatorConnected: false,
  connecting: false,
  mode: null,
  portPath: null,
  lastPortPath: null,
  config: null,
  connectedAt: null,
  lastRxAt: null,
  lastTxAt: null,
  lastError: null,
  history: [],
  templates: [],
  currentTemplate: null,
  sseClients: new Set(),
};

function isConnected() {
  return Boolean(state.serialPort) || state.simulatorConnected;
}

function summarizeConfig(config) {
  if (!config) return '';
  const parityMap = { none: 'N', even: 'E', odd: 'O', mark: 'M', space: 'S' };
  let text =
    config.baudRate +
    ' ' +
    config.dataBits +
    (parityMap[config.parity] || 'N') +
    config.stopBits;
  if (config.flowControl === 'rtscts') text += ' RTS/CTS';
  else if (config.flowControl === 'xonxoff') text += ' XON/XOFF';
  return text;
}

function getStats() {
  const stats = store.stats();
  return {
    sessionId: SESSION_ID,
    connected: isConnected(),
    connecting: state.connecting,
    mode: state.mode,
    port: state.portPath,
    lastPort: state.lastPortPath,
    config: state.config,
    connectedAt: state.connectedAt,
    lastRxAt: state.lastRxAt,
    lastTxAt: state.lastTxAt,
    lastError: state.lastError,
    rxChunks: stats.rxChunks,
    rxBytes: stats.rxBytes,
    txChunks: stats.txChunks,
    txBytes: stats.txBytes,
    totalEvents: stats.totalEvents,
    buffered: stats.buffered,
    dropped: stats.dropped,
    maxRecords: stats.maxRecords,
    simulatorConnected: state.simulatorConnected,
    historyCount: state.history.length,
    templatesCount: state.templates.length,
  };
}

function sendEvent(client, event, data, id) {
  let payload = '';
  if (id !== undefined && id !== null) payload += 'id: ' + id + '\n';
  payload += 'event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n';
  try {
    client.write(payload);
  } catch (error) {
    state.sseClients.delete(client);
  }
}

function broadcast(event, data, id) {
  for (const client of state.sseClients) {
    sendEvent(client, event, data, id);
  }
}

function broadcastStats() {
  broadcast('stats', getStats());
}

function addHistory(type, message, extra = {}) {
  state.history.push({
    timestamp: new Date().toISOString(),
    type,
    mode: state.mode,
    path: state.portPath,
    message,
    ...extra,
  });
  if (state.history.length > MAX_HISTORY) {
    state.history.shift();
  }
  broadcast('history', { history: state.history });
}

function emitRecord(direction, buffer, meta) {
  const record = store.add(direction, buffer, meta);
  if (direction === 'rx') state.lastRxAt = record.timestamp;
  else state.lastTxAt = record.timestamp;
  broadcast('record', { record, stats: getStats() }, record.id);
  return record;
}

// ============================================================
// Simulator
// ============================================================
class Simulator {
  constructor() {
    this.timers = new Set();
  }

  schedule(fn, delay) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (!state.simulatorConnected) return;
      try {
        fn();
      } catch (error) {
        state.lastError = 'خطای داخلی شبیه‌ساز: ' + error.message;
        broadcastStats();
      }
    }, delay);
    this.timers.add(timer);
  }

  clearTimers() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  emitRx(buffer, note) {
    if (!state.simulatorConnected) return;
    emitRecord('rx', buffer, {
      source: 'simulator',
      simulated: true,
      context: 'simulator',
      note: note || 'داده شبیه‌سازی‌شده',
    });
  }

  handleWrite(buffer, context) {
    if (context === 'payment-experiment') {
      this.scheduleLifecycle();
      return;
    }

    if (buffer.includes(0x05)) {
      const delay = 400 + Math.floor(Math.random() * 500);
      this.schedule(() => {
        const ack = Math.random() < 0.75;
        this.emitRx(
          Buffer.from([ack ? 0x06 : 0x15]),
          ack ? 'پاسخ شبیه‌سازی‌شده: ACK به ENQ' : 'پاسخ شبیه‌سازی‌شده: NAK به ENQ'
        );
      }, delay);
      return;
    }

    const framed =
      buffer.length > 0 && (buffer[0] === 0x02 || buffer[buffer.length - 1] === 0x03);

    if (framed) {
      this.schedule(() => {
        this.emitRx(
          Buffer.concat([
            Buffer.from([0x02]),
            Buffer.from('0000|SIMULATED|OK', 'ascii'),
            Buffer.from([0x03]),
          ]),
          'پاسخ شبیه‌سازی‌شده به فریم STX/ETX'
        );
      }, 600);
      return;
    }

    this.schedule(() => {
      this.emitRx(
        Buffer.from('SIMULATED ECHO: ' + buffer.toString('hex').toUpperCase(), 'ascii'),
        'پاسخ شبیه‌سازی‌شده به فرمان دستی'
      );
    }, 350);
  }

  scheduleLifecycle() {
    this.schedule(() => {
      this.emitRx(
        Buffer.from('SIMULATED: WAITING FOR CARD\r\n', 'ascii'),
        'چرخه پرداخت شبیه‌سازی‌شده - مرحله ۱ (ساختگی)'
      );
    }, 600);

    this.schedule(() => {
      this.emitRx(
        Buffer.from('SIMULATED: CARD READ\r\n', 'ascii'),
        'چرخه پرداخت شبیه‌سازی‌شده - مرحله ۲ (ساختگی)'
      );
    }, 1800);

    const approved = Math.random() < 0.8;
    const reference = 'SIM' + String(Date.now()).slice(-6);
    this.schedule(() => {
      const body = approved
        ? 'APPROVED|REF=' + reference + '|TRACE=SIMULATED'
        : 'DECLINED|REF=' + reference + '|TRACE=SIMULATED';
      this.emitRx(
        Buffer.concat([
          Buffer.from([0x02]),
          Buffer.from(body, 'ascii'),
          Buffer.from([0x03]),
        ]),
        'نتیجه پرداخت شبیه‌سازی‌شده - فقط برای تست رابط کاربری'
      );
    }, 3500);
  }

  inject(type) {
    if (!state.simulatorConnected) {
      throw new StudioError('شبیه‌ساز متصل نیست. ابتدا در حالت شبیه‌ساز اتصال برقرار کنید.', 409);
    }

    switch (type) {
      case 'ack':
        this.emitRx(Buffer.from([0x06]), 'ACK شبیه‌سازی‌شده');
        break;
      case 'nak':
        this.emitRx(Buffer.from([0x15]), 'NAK شبیه‌سازی‌شده');
        break;
      case 'text':
        this.emitRx(
          Buffer.from('SIMULATED RX: Q80 RESPONSE SAMPLE\r\n', 'ascii'),
          'متن نمونه شبیه‌سازی‌شده'
        );
        break;
      case 'stxetx':
        this.emitRx(
          Buffer.concat([
            Buffer.from([0x02]),
            Buffer.from('0001|SIMULATED|FRAME', 'ascii'),
            Buffer.from([0x03]),
          ]),
          'فریم STX/ETX شبیه‌سازی‌شده'
        );
        break;
      case 'binary':
        this.emitRx(
          Buffer.from([0x00, 0x01, 0x02, 0x03, 0x05, 0x06, 0x0d, 0x0a, 0x15, 0x7f, 0xff]),
          'دنباله باینری شبیه‌سازی‌شده (شامل کاراکترهای کنترلی)'
        );
        break;
      case 'payment':
        this.scheduleLifecycle();
        break;
      default:
        throw new StudioError('نوع رویداد شبیه‌ساز نامعتبر است.');
    }
  }
}

const simulator = new Simulator();

// ============================================================
// Serial error translation
// ============================================================
function toPersianSerialError(error) {
  const raw = String((error && error.message) || error || '');
  if (/EACCES|Permission denied|access is denied/i.test(raw)) {
    return 'دسترسی به پورت سریال مجاز نیست. مجوزهای کاربر یا گروه dialout را بررسی کنید. (' + raw + ')';
  }
  if (/EBUSY|resource busy|busy|already open|cannot lock|lock/i.test(raw)) {
    return 'پورت سریال توسط برنامه دیگری در حال استفاده است یا قفل شده است. (' + raw + ')';
  }
  if (/ENOENT|No such file|File not found|cannot open|not found/i.test(raw)) {
    return 'پورت سریال یافت نشد یا در دسترس نیست. (' + raw + ')';
  }
  if (/unsupported|not supported|invalid|bad baud|baud/i.test(raw)) {
    return 'پیکربندی سریال پشتیبانی نمی‌شود. تنظیمات Baud/Parity/StopBits را بررسی کنید. (' + raw + ')';
  }
  return 'خطای سریال: ' + raw;
}

// ============================================================
// Connection management
// ============================================================
function connectSerial(path, config) {
  if (isConnected() || state.connecting) {
    return Promise.reject(new StudioError('یک اتصال فعال یا در حال اتصال وجود دارد.', 409));
  }

  state.connecting = true;
  state.mode = 'serial';
  state.portPath = path;
  state.lastPortPath = path;
  state.config = config;
  state.lastError = null;
  broadcastStats();
  addHistory('connect_attempt', 'تلاش برای اتصال به پورت سریال', {
    configSummary: summarizeConfig(config),
  });

  return new Promise((resolve, reject) => {
    let port;
    try {
      port = new SerialPort({
        path,
        baudRate: config.baudRate,
        dataBits: config.dataBits,
        stopBits: config.stopBits,
        parity: config.parity,
        rtscts: config.rtscts,
        xon: config.xon,
        xoff: config.xoff,
        autoOpen: false,
      });
    } catch (error) {
      state.connecting = false;
      state.mode = null;
      state.portPath = null;
      const message = toPersianSerialError(error);
      state.lastError = message;
      addHistory('connect_error', message, { configSummary: summarizeConfig(config) });
      broadcastStats();
      reject(new StudioError(message, 400));
      return;
    }

    port.open((error) => {
      state.connecting = false;

      if (error) {
        try {
          port.removeAllListeners();
        } catch (cleanupError) {
          // ignore
        }
        state.mode = null;
        state.portPath = null;
        state.connectedAt = null;
        const message = toPersianSerialError(error);
        state.lastError = message;
        addHistory('connect_error', message, {
          configSummary: summarizeConfig(config),
        });
        broadcastStats();
        reject(new StudioError(message, 400));
        return;
      }

      state.serialPort = port;
      state.mode = 'serial';
      state.portPath = path;
      state.connectedAt = new Date().toISOString();
      state.lastError = null;

      port.on('data', (buffer) => {
        if (state.serialPort !== port) return;
        try {
          emitRecord('rx', buffer, { source: 'serial', context: 'incoming' });
        } catch (recordError) {
          state.lastError = 'خطا در پردازش داده سریال: ' + recordError.message;
          broadcastStats();
        }
      });

      port.on('error', (portError) => {
        const message = toPersianSerialError(portError);
        state.lastError = message;
        addHistory('serial_error', message);
        broadcastStats();
      });

      port.on('close', (closeError) => {
        if (state.serialPort !== port) return;
        state.serialPort = null;
        state.mode = null;
        state.portPath = null;
        state.connectedAt = null;
        try {
          port.removeAllListeners();
        } catch (cleanupError) {
          // ignore
        }

        const unexpected = Boolean(closeError && closeError.disconnected);
        if (unexpected) {
          state.lastError =
            'ارتباط سریال به‌طور غیرمنتظره قطع شد. ' + (closeError.message || '');
          addHistory('unexpected_disconnect', state.lastError);
        } else {
          addHistory('disconnect', 'اتصال سریال قطع شد.');
        }
        broadcastStats();
      });

      addHistory('connect_success', 'اتصال سریال برقرار شد.', {
        configSummary: summarizeConfig(config),
      });
      broadcastStats();
      resolve();
    });
  });
}

function disconnectSerial() {
  const port = state.serialPort;
  state.serialPort = null;
  state.mode = null;
  state.portPath = null;
  state.connectedAt = null;

  return new Promise((resolve) => {
    let finished = false;
    const finish = (message) => {
      if (finished) return;
      finished = true;
      addHistory('disconnect', message || 'اتصال سریال توسط کاربر قطع شد.');
      broadcastStats();
      resolve();
    };

    if (!port) {
      finish('اتصال سریال قطع شد.');
      return;
    }

    try {
      port.removeAllListeners('data');
      port.removeAllListeners('error');
      port.removeAllListeners('close');
    } catch (cleanupError) {
      // ignore
    }

    try {
      if (port.isOpen) {
        port.close(() => finish());
        setTimeout(() => finish('اتصال سریال قطع شد (بدون پاسخ از درایور).'), 1500);
      } else {
        finish('اتصال سریال قطع شد.');
      }
    } catch (error) {
      state.lastError = 'خطا در بستن پورت سریال: ' + error.message;
      finish(state.lastError);
    }
  });
}

async function connectSimulator(config, failOnConnect) {
  if (isConnected() || state.connecting) {
    throw new StudioError('یک اتصال فعال یا در حال اتصال وجود دارد.', 409);
  }

  state.connecting = true;
  state.mode = 'simulator';
  state.portPath = 'SIMULATOR';
  state.config = config;
  state.lastError = null;
  broadcastStats();
  addHistory('connect_attempt', 'تلاش برای اتصال به شبیه‌ساز', {
    configSummary: summarizeConfig(config),
  });

  await new Promise((resolve) => setTimeout(resolve, 350));
  state.connecting = false;

  if (failOnConnect) {
    state.mode = null;
    state.portPath = null;
    const message = 'خطای شبیه‌سازی‌شده در هنگام اتصال (برای تست مدیریت خطا).';
    state.lastError = message;
    addHistory('connect_error', message, {
      configSummary: summarizeConfig(config),
    });
    broadcastStats();
    throw new StudioError(message, 400);
  }

  state.simulatorConnected = true;
  state.mode = 'simulator';
  state.portPath = 'SIMULATOR';
  state.connectedAt = new Date().toISOString();
  state.lastError = null;
  simulator.clearTimers();

  addHistory(
    'simulator_connect',
    'اتصال شبیه‌ساز برقرار شد. تمام داده‌های آن ساختگی است.',
    { configSummary: summarizeConfig(config) }
  );
  broadcastStats();
}

function disconnectSimulator() {
  simulator.clearTimers();
  if (!state.simulatorConnected) return;
  state.simulatorConnected = false;
  state.mode = null;
  state.portPath = null;
  state.connectedAt = null;
  addHistory('simulator_disconnect', 'اتصال شبیه‌ساز قطع شد.');
  broadcastStats();
}

async function disconnectAll() {
  simulator.clearTimers();
  if (state.simulatorConnected) disconnectSimulator();
  if (state.serialPort) await disconnectSerial();
}

function failSimulator() {
  if (!state.simulatorConnected) {
    throw new StudioError('شبیه‌ساز متصل نیست.', 409);
  }
  simulator.clearTimers();
  state.simulatorConnected = false;
  state.mode = null;
  state.portPath = null;
  state.connectedAt = null;
  const message = 'خطای شبیه‌سازی‌شده: ارتباط قطع شد (برای تست مدیریت خطا).';
  state.lastError = message;
  addHistory('simulator_failure', message);
  broadcastStats();
}

async function sendBytes(buffer, context) {
  if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer);
  if (buffer.length === 0) {
    throw new StudioError('فرمان خالی است.');
  }
  if (buffer.length > MAX_PAYLOAD_BYTES) {
    throw new StudioError(
      'طول فرمان بیش از حد مجاز است (حداکثر ' + MAX_PAYLOAD_BYTES + ' بایت).',
      400
    );
  }

  if (state.serialPort) {
    const port = state.serialPort;
    try {
      await new Promise((resolve, reject) => {
        let settled = false;
        const onError = (writeError) => {
          if (settled) return;
          settled = true;
          try {
            port.off('error', onError);
          } catch (cleanupError) {
            // ignore
          }
          reject(writeError);
        };
        try {
          port.once('error', onError);
        } catch (listenError) {
          // ignore
        }
        port.write(buffer, (writeError) => {
          if (settled) return;
          settled = true;
          try {
            port.off('error', onError);
          } catch (cleanupError) {
            // ignore
          }
          if (writeError) reject(writeError);
          else resolve();
        });
      });
    } catch (error) {
      const message = 'نوشتن در پورت سریال ناموفق بود: ' + toPersianSerialError(error);
      state.lastError = message;
      addHistory('write_error', message);
      broadcastStats();
      throw new StudioError(message, 500);
    }
    return emitRecord('tx', buffer, { source: 'serial', context });
  }

  if (state.simulatorConnected && state.mode === 'simulator') {
    const record = emitRecord('tx', buffer, {
      source: 'simulator',
      simulated: true,
      context,
      note: 'فرمان در حالت شبیه‌ساز ارسال شد؛ هیچ سخت‌افزاری درگیر نیست.',
    });
    simulator.handleWrite(buffer, context);
    return record;
  }

  throw new StudioError(
    'هیچ اتصال فعالی وجود ندارد. ابتدا به پورت سریال یا شبیه‌ساز متصل شوید.',
    409
  );
}

// ============================================================
// Experimental templates (sanitized for export only)
// ============================================================
function sanitizeTemplateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const pick = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
  const format = ['hex', 'ascii', 'utf8'].includes(input.format) ? input.format : 'hex';
  const amountEncoding = [
    'ascii-amount',
    'ascii-minor',
    'bcd-minor',
    'u32be-minor',
    'u16be-minor',
  ].includes(input.amountEncoding)
    ? input.amountEncoding
    : 'ascii-minor';
  const referenceEncoding = ['ascii', 'utf8', 'hex'].includes(input.referenceEncoding)
    ? input.referenceEncoding
    : 'ascii';

  return {
    name: pick(input.name, MAX_TEMPLATE_NAME),
    format,
    template: pick(input.template, MAX_TEMPLATE_STRING),
    amountEncoding,
    referenceEncoding,
    currency: pick(input.currency, 12),
    amount: pick(input.amount, 40),
    reference: pick(input.reference, 200),
    savedAt: pick(input.savedAt, 40),
  };
}

// ============================================================
// Express application
// ============================================================
const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.type('html').send(HTML_PAGE);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, application: 'POS Studio', sessionId: SESSION_ID });
});

app.get('/api/ports', async (req, res) => {
  try {
    const ports = await SerialPort.list();
    res.json({ ports });
  } catch (error) {
    res.status(500).json({
      error: 'خطا در دریافت لیست پورت‌های سریال: ' + error.message,
      ports: [],
    });
  }
});

app.get('/api/stats', (req, res) => {
  res.json(getStats());
});

app.get('/api/history', (req, res) => {
  res.json({ history: state.history });
});

app.get('/api/templates', (req, res) => {
  res.json({ templates: { saved: state.templates, current: state.currentTemplate } });
});

app.post('/api/templates', (req, res) => {
  try {
    const body = req.body || {};
    const current = sanitizeTemplateConfig(body.current);
    const saved = Array.isArray(body.templates)
      ? body.templates
          .slice(0, MAX_TEMPLATES)
          .map(sanitizeTemplateConfig)
          .filter(Boolean)
      : [];

    state.currentTemplate = current;
    state.templates = saved;
    broadcastStats();
    res.json({ ok: true, templates: { saved: state.templates, current: state.currentTemplate } });
  } catch (error) {
    res.status(400).json({ error: 'ذخیره قالب فرمان نامعتبر است.' });
  }
});

app.get('/api/records', (req, res) => {
  const since = Number.parseInt(req.query.since || '0', 10) || 0;
  const limitRaw = Number.parseInt(req.query.limit || '1000', 10) || 1000;
  const limit = Math.min(Math.max(limitRaw, 1), 5000);
  res.json({ records: store.listSince(since, limit), stats: getStats() });
});

app.post('/api/connect', async (req, res, next) => {
  try {
    const body = req.body || {};
    const mode = body.mode === 'simulator' ? 'simulator' : 'serial';
    const config = validateConfig(body);

    if (mode === 'simulator') {
      await connectSimulator(config, Boolean(body.failOnConnect));
    } else {
      const path = validatePath(body.path);
      await connectSerial(path, config);
    }

    res.json({ ok: true, stats: getStats() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/disconnect', async (req, res, next) => {
  try {
    if (state.simulatorConnected) disconnectSimulator();
    if (state.serialPort) await disconnectSerial();
    res.json({ ok: true, stats: getStats() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/clear', (req, res) => {
  store.clear();
  state.lastRxAt = null;
  state.lastTxAt = null;
  broadcast('reset', { stats: getStats() });
  res.json({ ok: true, stats: getStats() });
});

app.post('/api/send', async (req, res, next) => {
  try {
    const body = req.body || {};
    const context = SEND_CONTEXTS.has(body.context) ? body.context : 'manual';
    const buffer = parseHexString(body.hex);
    const record = await sendBytes(buffer, context);
    res.json({ ok: true, record, stats: getStats() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/sim/inject', (req, res, next) => {
  try {
    const type = String((req.body && req.body.type) || '');
    simulator.inject(type);
    res.json({ ok: true, stats: getStats() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/sim/fail', (req, res, next) => {
  try {
    failSimulator();
    res.json({ ok: true, stats: getStats() });
  } catch (error) {
    next(error);
  }
});

app.get('/api/export', (req, res) => {
  const stats = getStats();
  const connection = {
    mode: state.mode,
    active: isConnected(),
    port: state.portPath || state.lastPortPath || null,
    lastPort: state.lastPortPath,
    config: state.config,
    connectedAt: state.connectedAt,
  };

  const data = {
    application: 'POS Studio',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    sessionId: SESSION_ID,
    target: {
      device: 'Toshan Techno Q80',
      interface: 'RS232 (RJ45-shaped connector)',
      note: 'RJ45-shaped connector is treated as RS232 serial, not Ethernet.',
    },
    connection,
    connectionHistory: state.history,
    serialConfiguration: state.config,
    statistics: stats,
    durationMs: state.connectedAt
      ? Math.max(0, Date.now() - new Date(state.connectedAt).getTime())
      : null,
    templates: {
      saved: state.templates,
      current: state.currentTemplate,
    },
    records: store.exportRecords(),
    notes: [
      'Each serial data event is a raw stream chunk, not necessarily one protocol packet.',
      'Baud rate, parity, framing and ECR protocol of the Q80 are not verified.',
      'No payment is considered successful because bytes were written. Only a verified terminal response can determine a result.',
      'Records flagged as containing possible sensitive card data are redacted in this export.',
      'Experimental templates are unverified and must not be treated as a real payment protocol.',
    ],
  };

  const filename = 'pos-studio-session-' + Date.now() + '.json';
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.type('application/json').send(JSON.stringify(data, null, 2));
});

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const querySince = Number.parseInt(req.query.since || '0', 10) || 0;
  const lastEventId = Number.parseInt(req.headers['last-event-id'] || '0', 10) || 0;
  const since = Math.max(querySince, lastEventId);

  sendEvent(res, 'stats', getStats());
  sendEvent(res, 'history', { history: state.history });
  sendEvent(res, 'templates', {
    templates: { saved: state.templates, current: state.currentTemplate },
  });

  if (since > 0) {
    const missed = store.listSince(since, 2000);
    for (const record of missed) {
      sendEvent(res, 'record', { record, stats: getStats() }, record.id);
    }
  }

  state.sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (error) {
      // ignore
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    state.sseClients.delete(res);
  });

  res.on('error', () => {
    clearInterval(heartbeat);
    state.sseClients.delete(res);
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'مسیر API یافت نشد.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error && error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'بدنه درخواست JSON نامعتبر است.' });
    return;
  }
  const status = error instanceof StudioError ? error.status : 500;
  const message =
    error instanceof StudioError
      ? error.message
      : 'خطای داخلی POS Studio: ' + (error && error.message ? error.message : 'ناشناخته');
  if (status >= 500) console.error('POS Studio server error:', error && error.message);
  res.status(status).json({ error: message, stats: getStats() });
});

// ============================================================
// Embedded UI
// ============================================================
const HTML_PAGE = String.raw`
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>POS Studio — آزمایشگاه سریال Q80</title>
<script src="https://unpkg.com/@tailwindcss/browser@4"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<script src="https://unpkg.com/lucide@latest"></script>
<style type="text/tailwindcss">
  @theme {
    --font-sans: 'Vazirmatn', ui-sans-serif, system-ui, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  }
</style>
<style>
  :root { color-scheme: light; }
  html { scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
  ::-webkit-scrollbar { width: 9px; height: 9px; }
  ::-webkit-scrollbar-track { background: #f1f5f9; }
  ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 5px; }
  ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
  .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
  .ltr { direction: ltr; text-align: left; unicode-bidi: isolate; }
  .pre-wrap { white-space: pre-wrap; word-break: break-all; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: .75rem; box-shadow: 0 1px 2px rgba(15, 23, 42, .04); }
  .field { width: 100%; border: 1px solid #cbd5e1; border-radius: .5rem; padding: .5rem .625rem; font-size: .8125rem; background: #fff; color: #0f172a; outline: none; transition: border-color .15s, box-shadow .15s; }
  .field:focus { border-color: #0891b2; box-shadow: 0 0 0 3px rgba(8, 145, 178, .15); }
  .field:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; }
  .field-label { display: block; font-size: .7rem; font-weight: 600; color: #475569; margin-bottom: .35rem; }
  .field-hint { margin-top: .3rem; font-size: .65rem; line-height: 1.6; color: #64748b; }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; border-radius: .5rem; font-size: .8125rem; font-weight: 600; padding: .5rem .9rem; border: 1px solid transparent; transition: background-color .15s, border-color .15s, color .15s; cursor: pointer; }
  .btn:disabled { opacity: .5; cursor: not-allowed; }
  .btn-primary { background: #0e7490; color: #fff; }
  .btn-primary:hover:not(:disabled) { background: #0891b2; }
  .btn-danger { background: #be123c; color: #fff; }
  .btn-danger:hover:not(:disabled) { background: #e11d48; }
  .btn-ghost { background: #fff; border-color: #cbd5e1; color: #334155; }
  .btn-ghost:hover:not(:disabled) { background: #f8fafc; }
  .btn-ghost-danger { background: #fff; border-color: #fecdd3; color: #be123c; }
  .btn-ghost-danger:hover:not(:disabled) { background: #fff1f2; }
  .btn-sm { padding: .35rem .65rem; font-size: .75rem; border-radius: .45rem; }
  .btn-xs { padding: .18rem .45rem; font-size: .68rem; border-radius: .35rem; }
  .badge { display: inline-flex; align-items: center; gap: .25rem; border-radius: 9999px; padding: .15rem .5rem; font-size: .65rem; font-weight: 600; border: 1px solid transparent; line-height: 1.25; white-space: nowrap; }
  .badge-warn { background: #fffbeb; color: #b45309; border-color: #fde68a; }
  .badge-sim { background: #fff7ed; color: #c2410c; border-color: #fed7aa; }
  .badge-rx { background: #ecfeff; color: #0e7490; border-color: #a5f3fc; }
  .badge-tx { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
  .badge-rx-dark { background: rgba(6, 182, 212, .12); color: #67e8f9; border-color: rgba(6, 182, 212, .35); }
  .badge-tx-dark { background: rgba(16, 185, 129, .12); color: #6ee7b7; border-color: rgba(16, 185, 129, .35); }
  .badge-amber-dark { background: rgba(245, 158, 11, .12); color: #fcd34d; border-color: rgba(245, 158, 11, .35); }
  .badge-danger { background: #fff1f2; color: #be123c; border-color: #fecdd3; }
  .badge-sim-dark { background: rgba(249, 115, 22, .14); color: #fdba74; border-color: rgba(249, 115, 22, .35); }
  .badge-muted { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; }
  .status-pill { display: inline-flex; align-items: center; gap: .45rem; padding: .3rem .7rem; border-radius: 9999px; font-size: .7rem; font-weight: 600; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b; white-space: nowrap; }
  .status-pill[data-state="connected"] { background: #ecfdf5; border-color: #a7f3d0; color: #047857; }
  .status-pill[data-state="connecting"] { background: #fffbeb; border-color: #fde68a; color: #b45309; }
  .status-pill[data-state="offline"] { background: #f5f3ff; border-color: #ddd6fe; color: #6d28d9; }
  .status-dot { width: .5rem; height: .5rem; border-radius: 9999px; background: #94a3b8; flex: 0 0 auto; }
  .status-dot.connected { background: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, .15); }
  .status-dot.connecting { background: #f59e0b; animation: pulse-dot 1.2s ease-in-out infinite; }
  .status-dot.offline { background: #7c3aed; }
  @keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
  .tab-btn { padding: .55rem .9rem; border-radius: .5rem; font-size: .78rem; font-weight: 600; color: #475569; white-space: nowrap; transition: background-color .15s, color .15s; }
  .tab-btn:hover { background: #f1f5f9; color: #0f172a; }
  .tab-btn.active { background: #0f172a; color: #fff; }
  .segmented { display: inline-flex; align-items: center; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: .5rem; padding: 2px; }
  .filter-btn { padding: .28rem .65rem; border-radius: .35rem; font-size: .7rem; font-weight: 600; color: #64748b; transition: background-color .15s, color .15s; }
  .filter-btn:hover { color: #0f172a; }
  .filter-btn.active { background: #fff; color: #0e7490; box-shadow: 0 1px 2px rgba(15, 23, 42, .08); }
  .section-title { display: inline-flex; align-items: center; gap: .4rem; font-size: .82rem; font-weight: 700; color: #1e293b; }
  .notice { display: flex; align-items: flex-start; gap: .55rem; border-radius: .5rem; padding: .65rem .75rem; font-size: .7rem; line-height: 1.8; border: 1px solid; }
  .notice svg { flex: 0 0 auto; margin-top: .1rem; }
  .notice-amber { background: #fffbeb; border-color: #fde68a; color: #92400e; }
  .notice-rose { background: #fff1f2; border-color: #fecdd3; color: #9f1239; }
  .notice-cyan { background: #ecfeff; border-color: #a5f3fc; color: #155e75; }
  .notice-slate { background: #f8fafc; border-color: #e2e8f0; color: #475569; }
  .stat-card { background: #fff; border: 1px solid #e2e8f0; border-radius: .65rem; padding: .65rem .75rem; }
  .stat-label { font-size: .65rem; color: #64748b; font-weight: 500; }
  .stat-value { margin-top: .2rem; font-size: 1.05rem; line-height: 1.2; font-weight: 700; color: #0f172a; }
  .terminal-scroll { scrollbar-width: thin; scrollbar-color: #3f3f46 #0b1220; }
  .terminal-scroll::-webkit-scrollbar-track { background: #0b1220; }
  .terminal-scroll::-webkit-scrollbar-thumb { background: #3f3f46; }
  .terminal-scroll::-webkit-scrollbar-thumb:hover { background: #52525b; }
  .record-row { padding: .45rem .55rem; border-bottom: 1px solid rgba(51, 65, 85, .55); cursor: pointer; }
  .record-row:hover { background: rgba(30, 41, 59, .55); }
  .record-row.selected { background: rgba(8, 145, 178, .12); box-shadow: inset 3px 0 0 #22d3ee; }
  .rec-meta { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; font-size: .62rem; color: #94a3b8; }
  .rec-ascii { margin-top: .2rem; font-size: .75rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-all; line-height: 1.6; }
  .rec-hex { margin-top: .12rem; font-size: .67rem; color: #94a3b8; word-break: break-all; line-height: 1.6; }
  .rec-note { margin-top: .2rem; font-size: .62rem; color: #fbbf24; }
  .inspector-empty { padding: 2rem 1rem; text-align: center; color: #94a3b8; font-size: .75rem; line-height: 1.8; }
  .inspector-section { border: 1px solid #e2e8f0; border-radius: .5rem; padding: .6rem .65rem; background: #f8fafc; }
  .inspector-section h4 { font-size: .68rem; font-weight: 700; color: #475569; margin-bottom: .35rem; }
  .inspector-section pre { direction: ltr; text-align: left; white-space: pre-wrap; word-break: break-all; font-size: .68rem; line-height: 1.7; color: #0f172a; max-height: 12rem; overflow: auto; }
  .byte-table { width: 100%; border-collapse: collapse; font-size: .65rem; }
  .byte-table th { position: sticky; top: 0; background: #f1f5f9; color: #475569; font-weight: 600; padding: .25rem .3rem; text-align: left; }
  .byte-table td { padding: .18rem .3rem; border-top: 1px solid #e2e8f0; color: #334155; }
  .byte-table tr:nth-child(even) td { background: rgba(241, 245, 249, .45); }
  .toast { min-width: 220px; max-width: 360px; border-radius: .5rem; padding: .6rem .75rem; font-size: .75rem; box-shadow: 0 10px 25px rgba(15, 23, 42, .18); border: 1px solid; background: #fff; }
  .toast-success { border-color: #a7f3d0; color: #047857; }
  .toast-error { border-color: #fecdd3; color: #be123c; }
  .toast-info { border-color: #bae6fd; color: #0369a1; }
</style>
</head>
<body class="bg-slate-100 text-slate-800 font-sans min-h-screen antialiased">

<header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
  <div class="max-w-[1600px] mx-auto px-3 md:px-5 py-2.5 flex items-center justify-between gap-3">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center shrink-0">
        <i data-lucide="scan-line" class="w-5 h-5 text-cyan-700"></i>
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h1 class="text-base font-bold text-slate-900 leading-tight">POS Studio</h1>
          <span class="badge badge-warn">پروتکل ECR تأیید نشده</span>
        </div>
        <p class="text-[11px] text-slate-500 truncate">آزمایشگاه ارتباط سریال و ترمینال پرداخت — Toshan Techno Q80</p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <span id="sim-header-badge" class="badge badge-sim hidden">شبیه‌ساز</span>
      <div id="header-status" class="status-pill" data-state="disconnected">
        <span id="status-dot" class="status-dot"></span>
        <span id="status-text">غیرمتصل</span>
      </div>
    </div>
  </div>
</header>

<main class="max-w-[1600px] mx-auto p-3 md:p-5 space-y-4 pb-12">

  <div id="error-banner" class="hidden bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2">
    <i data-lucide="alert-triangle" class="w-4 h-4 text-rose-600 mt-0.5 shrink-0"></i>
    <div class="flex-1 min-w-0">
      <div class="text-xs font-bold text-rose-800">خطا</div>
      <div id="error-message" class="text-[11px] text-rose-700 mt-0.5 break-words leading-6"></div>
    </div>
    <button id="error-dismiss" type="button" class="text-rose-500 hover:text-rose-700 text-lg leading-none px-1" aria-label="بستن خطا">&times;</button>
  </div>

  <div id="offline-banner" class="hidden bg-violet-50 border border-violet-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
    <div class="w-8 h-8 rounded-lg bg-violet-100 border border-violet-200 flex items-center justify-center shrink-0">
      <i data-lucide="file-search" class="w-4 h-4 text-violet-700"></i>
    </div>
    <div class="flex-1 min-w-[220px]">
      <div class="text-xs font-bold text-violet-900">حالت فقط‌مطالعه: نشست واردشده</div>
      <div id="offline-info" class="text-[11px] text-violet-700 mt-0.5 leading-6"></div>
    </div>
    <button id="btn-exit-import" type="button" class="btn btn-sm btn-ghost">بازگشت به نشست زنده</button>
  </div>

  <nav class="card p-1.5 flex gap-1 overflow-x-auto" aria-label="بخش‌های POS Studio">
    <button type="button" class="tab-btn active" data-tab="connection">اتصال و پورت</button>
    <button type="button" class="tab-btn" data-tab="monitor">مانیتور ارتباط</button>
    <button type="button" class="tab-btn" data-tab="command">ارسال فرمان</button>
    <button type="button" class="tab-btn" data-tab="payment">آزمایش فرمان‌های پرداخت</button>
    <button type="button" class="tab-btn" data-tab="simulator">شبیه‌ساز</button>
  </nav>

  <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 md:gap-3">
    <div class="stat-card">
      <div class="stat-label">RX بایت</div>
      <div id="stat-rx-bytes" class="stat-value mono ltr">0</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">TX بایت</div>
      <div id="stat-tx-bytes" class="stat-value mono ltr">0</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">قطعات RX</div>
      <div id="stat-rx-chunks" class="stat-value mono ltr">0</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">قطعات TX</div>
      <div id="stat-tx-chunks" class="stat-value mono ltr">0</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">مدت اتصال</div>
      <div id="stat-duration" class="stat-value mono ltr">—</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">حافظه رویدادها</div>
      <div id="stat-buffer" class="stat-value mono ltr">0</div>
      <div id="stat-buffer-sub" class="text-[10px] text-slate-500 mt-0.5">محدودیت: —</div>
    </div>
  </div>

  <section id="panel-connection" class="tab-panel">
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
      <div class="xl:col-span-2 card p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="section-title"><i data-lucide="usb" class="w-4 h-4 text-slate-500"></i> انتخاب پورت سریال</h2>
          <button id="btn-refresh-ports" type="button" class="text-xs font-medium text-cyan-700 hover:text-cyan-600 inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-cyan-50">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> اسکن مجدد
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label for="port-select" class="field-label">پورت شناسایی‌شده</label>
            <select id="port-select" class="field ltr" dir="ltr">
              <option value="">در حال بارگذاری...</option>
            </select>
          </div>
          <div>
            <label for="cfg-custom-path" class="field-label">مسیر دستی (اختیاری)</label>
            <input id="cfg-custom-path" type="text" class="field ltr" dir="ltr" placeholder="/dev/ttyUSB0 یا COM3" spellcheck="false" autocomplete="off">
            <p class="field-hint">اگر این فیلد پر شود، جایگزین پورت انتخاب‌شده می‌شود.</p>
          </div>
        </div>

        <div id="port-info" class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500">
          پورتی انتخاب نشده است.
        </div>

        <div>
          <h3 class="text-xs font-bold text-slate-700 mb-2">تنظیمات سریال</h3>
          <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
            <div>
              <label for="cfg-baud" class="field-label">Baud Rate</label>
              <select id="cfg-baud" class="field ltr" dir="ltr">
                <option value="300">300</option>
                <option value="600">600</option>
                <option value="1200">1200</option>
                <option value="2400">2400</option>
                <option value="4800">4800</option>
                <option value="9600" selected>9600</option>
                <option value="19200">19200</option>
                <option value="38400">38400</option>
                <option value="57600">57600</option>
                <option value="115200">115200</option>
                <option value="230400">230400</option>
              </select>
            </div>
            <div>
              <label for="cfg-data-bits" class="field-label">Data Bits</label>
              <select id="cfg-data-bits" class="field ltr" dir="ltr">
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="8" selected>8</option>
              </select>
            </div>
            <div>
              <label for="cfg-stop-bits" class="field-label">Stop Bits</label>
              <select id="cfg-stop-bits" class="field ltr" dir="ltr">
                <option value="1" selected>1</option>
                <option value="1.5">1.5</option>
                <option value="2">2</option>
              </select>
            </div>
            <div>
              <label for="cfg-parity" class="field-label">Parity</label>
              <select id="cfg-parity" class="field ltr" dir="ltr">
                <option value="none" selected>None</option>
                <option value="even">Even</option>
                <option value="odd">Odd</option>
                <option value="mark">Mark</option>
                <option value="space">Space</option>
              </select>
            </div>
            <div>
              <label for="cfg-flow" class="field-label">Flow Control</label>
              <select id="cfg-flow" class="field ltr" dir="ltr">
                <option value="none" selected>None</option>
                <option value="rtscts">RTS/CTS</option>
                <option value="xonxoff">XON/XOFF</option>
              </select>
            </div>
          </div>
        </div>

        <div class="notice notice-amber">
          <i data-lucide="triangle-alert" class="w-4 h-4"></i>
          <div>
            پیش‌فرض‌های <span class="mono ltr">9600 / 8 / None / 1</span> فقط مقادیر آزمایشی هستند و مشخصات تأییدشده Q80 نیستند.
            Baud، Parity، Framing و پروتکل ECR این ترمینال هنوز ناشناخته است.
          </div>
        </div>
      </div>

      <div class="card p-4 flex flex-col gap-3">
        <h2 class="section-title"><i data-lucide="plug" class="w-4 h-4 text-slate-500"></i> وضعیت اتصال</h2>

        <div id="active-connection" class="rounded-lg border border-slate-200 bg-slate-50 p-3 min-h-[120px] text-[11px]">
          <div class="text-slate-500">هیچ اتصالی فعال نیست.</div>
        </div>

        <div class="rounded-lg border border-slate-200 p-3 space-y-2.5">
          <label class="flex items-start gap-2 cursor-pointer">
            <input id="cfg-simulator" type="checkbox" class="mt-0.5 accent-cyan-600">
            <span>
              <span class="block text-xs font-semibold text-slate-800">اتصال از طریق شبیه‌ساز</span>
              <span class="block text-[10px] text-slate-500 mt-0.5 leading-5">بدون سخت‌افزار؛ همه پاسخ‌ها ساختگی و با برچسب SIM نمایش داده می‌شوند.</span>
            </span>
          </label>
          <label id="cfg-fail-wrap" class="flex items-start gap-2 cursor-pointer opacity-60">
            <input id="cfg-fail-on-connect" type="checkbox" class="mt-0.5 accent-amber-600" disabled>
            <span class="text-[10px] text-slate-600 leading-5">شبیه‌سازی شکست اتصال در تلاش بعدی</span>
          </label>
        </div>

        <button id="btn-connection" type="button" class="btn btn-primary w-full" disabled>
          <i data-lucide="plug-zap" class="w-4 h-4"></i>
          <span id="btn-connection-text">اتصال</span>
        </button>

        <p class="text-[10px] text-slate-500 leading-5">
          پس از اتصال هیچ فرمانی به‌طور خودکار ارسال نمی‌شود. هر ارسال فقط با اقدام صریح شما و با ثبت TX انجام می‌شود.
        </p>
      </div>
    </div>

    <div class="card p-4 mt-4">
      <div class="flex items-center justify-between gap-2 mb-2">
        <h2 class="section-title"><i data-lucide="history" class="w-4 h-4 text-slate-500"></i> تاریخچه اتصال</h2>
        <span id="history-count" class="text-[10px] text-slate-500"></span>
      </div>
      <div id="connection-history" class="max-h-64 overflow-y-auto text-[11px] space-y-1"></div>
    </div>
  </section>

  <section id="panel-monitor" class="tab-panel hidden">
    <div class="card p-3">
      <div class="flex flex-wrap items-center gap-2">
        <div class="segmented" role="group" aria-label="فیلتر جهت داده">
          <button type="button" class="filter-btn active" data-filter="all">همه</button>
          <button type="button" class="filter-btn" data-filter="rx">RX</button>
          <button type="button" class="filter-btn" data-filter="tx">TX</button>
        </div>
        <div class="relative flex-1 min-w-[180px]">
          <i data-lucide="search" class="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
          <input id="log-search" type="text" class="field pr-8" placeholder="جستجو در HEX / ASCII / UTF-8 / شناسه ..." autocomplete="off">
        </div>
        <label class="inline-flex items-center gap-1.5 text-[11px] text-slate-600 select-none">
          <input id="group-enable" type="checkbox" class="accent-cyan-600"> گروه‌بندی فریم
          <input id="group-size" type="number" min="1" max="4096" value="8" class="field w-20 ltr" dir="ltr" disabled style="padding:.22rem .35rem">
          <span class="text-slate-400">بایت</span>
        </label>
        <label class="inline-flex items-center gap-1.5 text-[11px] text-slate-600 select-none">
          <input id="auto-scroll" type="checkbox" checked class="accent-cyan-600"> اسکرول خودکار
        </label>
        <button id="btn-pause" type="button" class="btn btn-sm btn-ghost">
          <i data-lucide="pause" class="w-3.5 h-3.5"></i><span id="btn-pause-text">توقف نمایش</span>
        </button>
        <button id="btn-clear" type="button" class="btn btn-sm btn-ghost-danger">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> پاک کردن
        </button>
        <button id="btn-export" type="button" class="btn btn-sm btn-ghost">
          <i data-lucide="download" class="w-3.5 h-3.5"></i> خروجی JSON
        </button>
        <button id="btn-import" type="button" class="btn btn-sm btn-ghost">
          <i data-lucide="upload" class="w-3.5 h-3.5"></i> ورود نشست
        </button>
        <input id="import-file" type="file" accept="application/json,.json" class="hidden">
      </div>
      <p class="mt-2 text-[10px] text-slate-500 leading-5">
        هر رویداد <span class="mono ltr">data</span> سریال یک chunk خام است و لزوماً معادل یک بسته پروتکل نیست.
        داده اصلی هرگز تغییر نمی‌کند؛ گروه‌بندی فقط یک نمایش جایگزین و غیرمخرب است.
      </p>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4">
      <div class="xl:col-span-2 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[600px]">
        <div class="px-3 py-2 border-b border-slate-800 flex flex-wrap items-center gap-2">
          <span class="text-xs font-semibold text-slate-200">جریان خام ارتباط</span>
          <span id="monitor-rx-badge" class="badge badge-rx-dark">RX 0</span>
          <span id="monitor-tx-badge" class="badge badge-tx-dark">TX 0</span>
          <span id="group-indicator" class="badge badge-amber-dark hidden"></span>
          <span class="flex-1"></span>
          <span id="paused-indicator" class="hidden badge badge-amber-dark">
            <i data-lucide="pause" class="w-3 h-3"></i> نمایش متوقف است — ضبط ادامه دارد
          </span>
        </div>
        <div id="terminal" class="terminal-scroll flex-1 h-[540px] overflow-y-auto bg-slate-950 p-2 mono text-[12px]"></div>
        <div class="border-t border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
          <span id="terminal-info">نمایش ۰ از ۰ رویداد</span>
          <span id="terminal-limit-info"></span>
        </div>
      </div>

      <aside class="card p-3 min-h-[600px]">
        <div class="flex items-center justify-between gap-2 mb-2">
          <h2 class="section-title"><i data-lucide="microscope" class="w-4 h-4 text-slate-500"></i> بازرس پاسخ</h2>
          <div class="flex gap-1">
            <button id="btn-copy-hex" type="button" class="btn btn-xs btn-ghost" disabled>کپی HEX</button>
            <button id="btn-copy-ascii" type="button" class="btn btn-xs btn-ghost" disabled>کپی ASCII</button>
          </div>
        </div>
        <div id="inspector-content" class="text-[11px]"></div>
      </aside>
    </div>
  </section>

  <section id="panel-command" class="tab-panel hidden">
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div class="card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="section-title"><i data-lucide="send" class="w-4 h-4 text-slate-500"></i> ورودی فرمان دستی</h2>
          <div class="segmented" role="group" aria-label="قالب ورودی">
            <button type="button" class="filter-btn active" data-cmd-format="hex">HEX</button>
            <button type="button" class="filter-btn" data-cmd-format="ascii">ASCII</button>
            <button type="button" class="filter-btn" data-cmd-format="utf8">UTF-8</button>
          </div>
        </div>

        <div>
          <label for="cmd-input" class="field-label">داده فرمان</label>
          <textarea id="cmd-input" class="field mono pre-wrap ltr" dir="ltr" rows="6" spellcheck="false" placeholder="02 30 30 30 31 03"></textarea>
          <p id="cmd-input-hint" class="field-hint">HEX با یا بدون فاصله، با پیشوند 0x یا جداکننده‌های , ; : - نیز پذیرفته می‌شود.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label for="cmd-suffix" class="field-label">Suffix خروجی</label>
            <select id="cmd-suffix" class="field ltr" dir="ltr">
              <option value="none" selected>None</option>
              <option value="cr">CR (0D)</option>
              <option value="lf">LF (0A)</option>
              <option value="crlf">CRLF (0D 0A)</option>
              <option value="etx">ETX (03)</option>
              <option value="custom">Custom HEX</option>
            </select>
          </div>
          <div>
            <label for="cmd-custom-suffix" class="field-label">Suffix سفارشی (HEX)</label>
            <input id="cmd-custom-suffix" type="text" class="field mono ltr" dir="ltr" placeholder="0D 0A" disabled spellcheck="false">
          </div>
        </div>

        <label class="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 cursor-pointer">
          <input id="cmd-transactional" type="checkbox" class="mt-0.5 accent-amber-600">
          <span class="text-[11px] text-amber-800 leading-5">
            این فرمان ممکن است مرتبط با تراکنش باشد؛ قبل از ارسال تأییدیه نمایش داده شود.
          </span>
        </label>

        <div class="flex flex-wrap gap-2">
          <button id="cmd-send" type="button" class="btn btn-primary" disabled>
            <i data-lucide="send-horizontal" class="w-4 h-4"></i> ارسال فرمان
          </button>
          <button id="cmd-clear" type="button" class="btn btn-ghost">پاک کردن فرم</button>
        </div>
        <div id="cmd-error" class="hidden rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-[11px] p-2.5 leading-6"></div>
      </div>

      <div class="card p-4 space-y-3">
        <h2 class="section-title"><i data-lucide="eye" class="w-4 h-4 text-slate-500"></i> پیش‌نمایش بایت‌های نهایی</h2>

        <div class="inspector-section">
          <h4>HEX نهایی (Payload + Suffix)</h4>
          <pre id="cmd-preview-hex" class="mono">—</pre>
        </div>
        <div class="inspector-section">
          <h4>ASCII نمایشی</h4>
          <pre id="cmd-preview-ascii" class="mono">—</pre>
        </div>

        <div class="grid grid-cols-2 gap-2 text-[11px]">
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div class="text-slate-500">طول نهایی</div>
            <div id="cmd-preview-len" class="mono font-bold text-slate-800 mt-0.5">0 بایت</div>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div class="text-slate-500">وضعیت</div>
            <div id="cmd-preview-status" class="text-slate-700 mt-0.5 leading-5">در انتظار ورودی</div>
          </div>
        </div>

        <div class="notice notice-slate">
          <i data-lucide="info" class="w-4 h-4"></i>
          <div>
            ارسال موفق به معنی پاسخ ترمینال یا انجام تراکنش نیست. خروجی واقعی فقط در مانیتور و بازرس پاسخ دیده می‌شود.
          </div>
        </div>
      </div>
    </div>

    <div class="card p-4 mt-4">
      <h2 class="section-title mb-2"><i data-lucide="flask-conical" class="w-4 h-4 text-slate-500"></i> نمونه‌های آزمایش ارتباطی (غیرپرداختی)</h2>
      <p class="text-[11px] text-slate-500 leading-6 mb-3">
        این نمونه‌ها فقط برای آزمایش Baud/Parity/Framing و رفتار سریال هستند و هیچ‌کدام فرمان پرداخت معتبر Q80 نیستند.
        دکمه‌ها فقط فرم را پر می‌کنند و چیزی ارسال نمی‌کنند.
      </p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="hello">ASCII: HELLO + CRLF</button>
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="stx">HEX: STX 0001 ETX</button>
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="enq">HEX: ENQ</button>
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="esc">HEX: ESC @</button>
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="persian">UTF-8: متن فارسی</button>
        <button type="button" class="btn btn-sm btn-ghost" data-cmd-example="binary">HEX: دنباله باینری نمونه</button>
      </div>
    </div>
  </section>

  <section id="panel-payment" class="tab-panel hidden">
    <div class="notice notice-rose mb-4">
      <i data-lucide="shield-alert" class="w-4 h-4"></i>
      <div>
        <div class="font-bold mb-1">پروتکل ECR ترمینال Toshan Techno Q80 تأیید نشده است.</div>
        هیچ فرمان پرداختی در این بخش «فرمان واقعی Q80» نیست. قالب‌ها فقط برای آزمایش و کشف پروتکل هستند.
        ارسال بایت به ترمینال به معنی شروع پرداخت یا موفقیت تراکنش نیست. اجرای پرداخت واقعی تا تعریف یک پروتکل تأییدشده غیرفعال می‌ماند.
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div class="card p-4 space-y-3">
        <h2 class="section-title"><i data-lucide="credit-card" class="w-4 h-4 text-slate-500"></i> فرم آزمایش تراکنش</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label for="pay-amount" class="field-label">مبلغ</label>
            <input id="pay-amount" type="text" class="field mono ltr" dir="ltr" inputmode="decimal" placeholder="12500" spellcheck="false">
          </div>
          <div>
            <label for="pay-currency" class="field-label">واحد نمایشی</label>
            <select id="pay-currency" class="field ltr" dir="ltr">
              <option value="IRR">IRR</option>
              <option value="IRT">IRT</option>
              <option value="USD" selected>USD</option>
              <option value="EUR">EUR</option>
              <option value="AED">AED</option>
              <option value="TRY">TRY</option>
            </select>
            <p class="field-hint">فقط نمایشی؛ پشتیبانی ترمینال از واحد پول ناشناخته است.</p>
          </div>
        </div>

        <div>
          <label for="pay-reference" class="field-label">شماره مرجع (اختیاری)</label>
          <input id="pay-reference" type="text" class="field mono ltr" dir="ltr" placeholder="REF-1234" spellcheck="false">
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label for="pay-amount-enc" class="field-label">کدگذاری مبلغ</label>
            <select id="pay-amount-enc" class="field ltr" dir="ltr">
              <option value="ascii-amount">ASCII مبلغ</option>
              <option value="ascii-minor" selected>ASCII مبلغ خرد</option>
              <option value="bcd-minor">BCD مبلغ خرد</option>
              <option value="u32be-minor">HEX ۴ بایت BE مبلغ خرد</option>
              <option value="u16be-minor">HEX ۲ بایت BE مبلغ خرد</option>
            </select>
          </div>
          <div>
            <label for="pay-ref-enc" class="field-label">کدگذاری مرجع</label>
            <select id="pay-ref-enc" class="field ltr" dir="ltr">
              <option value="ascii" selected>ASCII</option>
              <option value="utf8">UTF-8</option>
              <option value="hex">HEX خام</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div class="sm:col-span-1">
            <label for="pay-template-format" class="field-label">قالب Template</label>
            <select id="pay-template-format" class="field ltr" dir="ltr">
              <option value="hex" selected>HEX</option>
              <option value="ascii">ASCII</option>
              <option value="utf8">UTF-8</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label for="pay-template-name" class="field-label">نام قالب برای ذخیره (اختیاری)</label>
            <input id="pay-template-name" type="text" class="field" placeholder="مثلاً STX/ETX آزمایشی">
          </div>
        </div>

        <div>
          <label for="pay-template" class="field-label">Template فرمان</label>
          <textarea id="pay-template" class="field mono pre-wrap ltr" dir="ltr" rows="5" spellcheck="false" placeholder="02 {{amountMinor}} 7C {{reference}} 03"></textarea>
          <p class="field-hint">
            جای‌نگهدارها: <span class="mono ltr">{{amount}}</span>، <span class="mono ltr">{{amountMinor}}</span>، <span class="mono ltr">{{reference}}</span>.
            در حالت HEX، بخش‌های ثابت باید HEX معتبر باشند؛ جای‌نگهدارها به بایت‌های کدگذاری‌شده تبدیل می‌شوند.
            در حالت ASCII/UTF-8، بخش‌های ثابت متن هستند.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button id="pay-send" type="button" class="btn btn-primary" disabled>
            <i data-lucide="flask-conical" class="w-4 h-4"></i> ارسال فرمان آزمایشی
          </button>
          <button id="pay-cancel" type="button" class="btn btn-ghost">لغو آزمایش</button>
          <button id="pay-execute" type="button" class="btn btn-ghost" disabled title="تا تعریف پروتکل تأییدشده غیرفعال است">
            <i data-lucide="lock" class="w-4 h-4"></i> اجرای پرداخت واقعی
          </button>
          <button id="pay-save-template" type="button" class="btn btn-ghost">ذخیره قالب</button>
        </div>

        <div id="pay-status" class="hidden rounded-lg border p-2.5 text-[11px] leading-6"></div>
        <div id="pay-error" class="hidden rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-[11px] p-2.5 leading-6"></div>
      </div>

      <div class="space-y-4">
        <div class="card p-4 space-y-3">
          <h2 class="section-title"><i data-lucide="eye" class="w-4 h-4 text-slate-500"></i> پیش‌نمایش فرمان آزمایشی</h2>
          <div class="inspector-section">
            <h4>HEX نهایی پس از جای‌گذاری</h4>
            <pre id="pay-preview-hex" class="mono">—</pre>
          </div>
          <div class="inspector-section">
            <h4>ASCII نمایشی</h4>
            <pre id="pay-preview-ascii" class="mono">—</pre>
          </div>
          <div class="grid grid-cols-2 gap-2 text-[11px]">
            <div class="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div class="text-slate-500">طول</div>
              <div id="pay-preview-len" class="mono font-bold text-slate-800 mt-0.5">0 بایت</div>
            </div>
            <div class="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div class="text-slate-500">وضعیت قالب</div>
              <div id="pay-preview-status" class="text-slate-700 mt-0.5 leading-5">در انتظار ورودی</div>
            </div>
          </div>
          <div class="notice notice-amber">
            <i data-lucide="triangle-alert" class="w-4 h-4"></i>
            <div>
              این پیش‌نمایش فقط برای بررسی کدگذاری است. هیچ نتیجه‌ای از آن درباره پروتکل Q80 استنتاج نمی‌شود.
              تبدیل مبلغ خرد برای واحدهای دارای اعشار با فرض <span class="mono ltr">×100</span> انجام می‌شود و آزمایشی است.
            </div>
          </div>
        </div>

        <div class="card p-4">
          <h2 class="section-title mb-2"><i data-lucide="list" class="w-4 h-4 text-slate-500"></i> نمونه‌های قالب (غیرتأییدشده)</h2>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-sm btn-ghost" data-pay-example="stx">STX + مبلغ خرد + ETX</button>
            <button type="button" class="btn btn-sm btn-ghost" data-pay-example="enq">ENQ</button>
            <button type="button" class="btn btn-sm btn-ghost" data-pay-example="text">متن آزمایشی</button>
            <button type="button" class="btn btn-sm btn-ghost" data-pay-example="bcd">BCD مبلغ</button>
          </div>
          <p class="text-[10px] text-slate-500 leading-5 mt-2">این نمونه‌ها صرفاً «آزمایش ارتباط» هستند و دستور پرداخت نیستند.</p>
        </div>
      </div>
    </div>

    <div class="card p-4 mt-4">
      <h2 class="section-title mb-2"><i data-lucide="bookmark" class="w-4 h-4 text-slate-500"></i> قالب‌های ذخیره‌شده</h2>
      <div id="pay-saved-templates" class="text-[11px] text-slate-500">هنوز قالبی ذخیره نشده است.</div>
    </div>

    <div class="card p-4 mt-4">
      <h2 class="section-title mb-2"><i data-lucide="git-branch" class="w-4 h-4 text-slate-500"></i> گردش‌کار آینده (پس از کشف پروتکل)</h2>
      <ol class="list-decimal pr-5 space-y-1 text-[11px] text-slate-600 leading-6">
        <li>ورود مبلغ</li>
        <li>ساخت فرمان با قالب پروتکل تأییدشده</li>
        <li>ارسال فرمان به ترمینال</li>
        <li>نمایش پیام درخواست کارت روی ترمینال</li>
        <li>تکمیل تراکنش توسط مشتری روی ترمینال</li>
        <li>دریافت پاسخ ترمینال</li>
        <li>تجزیه پاسخ با parser تأییدشده</li>
        <li>نمایش وضعیت و شماره پیگیری</li>
      </ol>
      <p class="text-[10px] text-slate-500 leading-5 mt-2">
        در پیاده‌سازی فعلی فقط UI و مکانیزم قالب قابل تنظیم وجود دارد. نتیجه تراکنش فقط از پاسخ تأییدشده ترمینال قابل استخراج است، نه از موفقیت نوشتن سریال.
      </p>
    </div>
  </section>

  <section id="panel-simulator" class="tab-panel hidden">
    <div class="notice notice-amber mb-4">
      <i data-lucide="cpu" class="w-4 h-4"></i>
      <div>
        <div class="font-bold mb-1">شبیه‌ساز محلی — همه داده‌ها ساختگی هستند.</div>
        این بخش برای تست رابط کاربری بدون سخت‌افزار است. پاسخ‌های تولیدشده هرگز پاسخ واقعی Q80 نیستند و نباید با آن‌ها اشتباه شوند.
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div class="card p-4 space-y-3">
        <h2 class="section-title"><i data-lucide="plug-zap" class="w-4 h-4 text-slate-500"></i> اتصال شبیه‌ساز</h2>

        <label class="flex items-start gap-2 cursor-pointer rounded-lg border border-slate-200 p-3">
          <input id="sim-enable" type="checkbox" class="mt-0.5 accent-cyan-600">
          <span>
            <span class="block text-xs font-semibold text-slate-800">استفاده از شبیه‌ساز به‌جای سخت‌افزار</span>
            <span class="block text-[10px] text-slate-500 mt-0.5 leading-5">این گزینه با کلید شبیه‌ساز در تب اتصال همگام است.</span>
          </span>
        </label>

        <label class="flex items-start gap-2 cursor-pointer rounded-lg border border-slate-200 p-3">
          <input id="sim-fail-on-connect" type="checkbox" class="mt-0.5 accent-amber-600">
          <span class="text-[11px] text-slate-600 leading-5">شبیه‌سازی شکست در تلاش اتصال بعدی (برای تست پیام خطا)</span>
        </label>

        <div class="flex flex-wrap gap-2">
          <button id="sim-connect" type="button" class="btn btn-primary">اتصال / قطع شبیه‌ساز</button>
          <button id="sim-fail" type="button" class="btn btn-ghost-danger" disabled>شبیه‌سازی قطع ارتباط</button>
        </div>

        <div id="sim-status" class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 leading-6">
          شبیه‌ساز غیرفعال است.
        </div>
      </div>

      <div class="card p-4 space-y-3">
        <h2 class="section-title"><i data-lucide="activity" class="w-4 h-4 text-slate-500"></i> تزریق رویداد شبیه‌سازی‌شده</h2>
        <p class="text-[10px] text-slate-500 leading-5">این دکمه‌ها فقط وقتی شبیه‌ساز متصل است فعال می‌شوند و رویداد RX ساختگی در مانیتور ثبت می‌کنند.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="ack" disabled>ACK (06)</button>
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="nak" disabled>NAK (15)</button>
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="text" disabled>متن نمونه</button>
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="stxetx" disabled>فریم STX/ETX</button>
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="binary" disabled>دنباله باینری</button>
          <button type="button" class="btn btn-sm btn-ghost sim-inject" data-sim="payment" disabled>چرخه پرداخت شبیه‌سازی‌شده</button>
        </div>
        <div class="notice notice-slate">
          <i data-lucide="info" class="w-4 h-4"></i>
          <div>
            در حالت شبیه‌ساز، ارسال فرمان دستی معمولاً یک پاسخ ساختگی تولید می‌کند. فرمان‌های آزمایشی پرداخت نیز یک چرخه ساختگی سه‌مرحله‌ای را اجرا می‌کنند. همه این رویدادها در مانیتور با برچسب SIM مشخص می‌شوند.
          </div>
        </div>
      </div>
    </div>
  </section>

  <footer class="text-center text-[10px] text-slate-400 leading-6 pt-2">
    POS Studio — ابزار توسعه و آزمایش سخت‌افزار. رابط RJ45 شکل ترمینال Q80 به‌عنوان RS232 سریال در نظر گرفته می‌شود، نه Ethernet.
    هیچ فرمان پرداختی بدون تعریف پروتکل تأییدشده اجرا نمی‌شود.
  </footer>
</main>

<div id="toasts" class="fixed bottom-4 left-4 z-50 space-y-2"></div>

<div id="modal" class="fixed inset-0 z-[60] hidden items-center justify-center bg-slate-900/50 p-4">
  <div class="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg">
    <div class="px-4 py-3 border-b border-slate-200">
      <h3 id="modal-title" class="text-sm font-bold text-slate-900">تأیید ارسال</h3>
    </div>
    <div id="modal-body" class="px-4 py-3 text-[11px] text-slate-600 leading-7 space-y-2 max-h-[60vh] overflow-y-auto"></div>
    <div class="px-4 py-3 border-t border-slate-200 flex items-center justify-end gap-2">
      <button id="modal-cancel" type="button" class="btn btn-sm btn-ghost">انصراف</button>
      <button id="modal-confirm" type="button" class="btn btn-sm btn-primary">تأیید و ارسال</button>
    </div>
  </div>
</div>

<script>
(function () {
  'use strict';

  // ============================================================
  // Constants & state
  // ============================================================
  var MAX_CLIENT_RECORDS = 5000;
  var MAX_DISPLAY = 2500;
  var LS_KEY = 'pos-studio-payment-v2';
  var CONTROL_NAMES = {
    0x00: 'NUL', 0x01: 'SOH', 0x02: 'STX', 0x03: 'ETX', 0x04: 'EOT', 0x05: 'ENQ',
    0x06: 'ACK', 0x07: 'BEL', 0x08: 'BS', 0x09: 'HT (TAB)', 0x0a: 'LF', 0x0b: 'VT',
    0x0c: 'FF', 0x0d: 'CR', 0x0e: 'SO', 0x0f: 'SI', 0x10: 'DLE', 0x11: 'DC1 (XON)',
    0x12: 'DC2', 0x13: 'DC3 (XOFF)', 0x14: 'DC4', 0x15: 'NAK', 0x16: 'SYN', 0x17: 'ETB',
    0x18: 'CAN', 0x19: 'EM', 0x1a: 'SUB', 0x1b: 'ESC', 0x1c: 'FS', 0x1d: 'GS',
    0x1e: 'RS', 0x1f: 'US', 0x7f: 'DEL'
  };
  var HISTORY_META = {
    connect_attempt: { label: 'تلاش اتصال', cls: 'badge-warn' },
    connect_success: { label: 'اتصال موفق', cls: 'badge-tx' },
    connect_error: { label: 'خطای اتصال', cls: 'badge-danger' },
    disconnect: { label: 'قطع اتصال', cls: 'badge-muted' },
    unexpected_disconnect: { label: 'قطع غیرمنتظره', cls: 'badge-danger' },
    serial_error: { label: 'خطای سریال', cls: 'badge-danger' },
    write_error: { label: 'خطای نوشتن', cls: 'badge-danger' },
    simulator_connect: { label: 'اتصال شبیه‌ساز', cls: 'badge-sim' },
    simulator_disconnect: { label: 'قطع شبیه‌ساز', cls: 'badge-sim' },
    simulator_failure: { label: 'خطای شبیه‌ساز', cls: 'badge-sim' }
  };

  var state = {
    ports: [],
    stats: null,
    records: [],
    imported: null,
    offline: false,
    selectedKey: null,
    selectedRecord: null,
    filter: 'all',
    search: '',
    paused: false,
    autoScroll: true,
    groupEnabled: false,
    groupSize: 8,
    lastRecordId: 0,
    sessionId: null,
    history: [],
    templates: [],
    currentTemplate: null,
    dismissedError: '',
    commandFormat: 'hex',
    commandBytes: null,
    commandError: '',
    paymentBytes: null,
    paymentError: '',
    simEnabled: false,
    modalResolver: null,
    renderTimer: null,
    searchTimer: null,
    templatePushTimer: null,
    sse: null,
    lastErrorShown: '',
    restoredRecords: false
  };

  var $ = function (id) { return document.getElementById(id); };

  // ============================================================
  // DOM references
  // ============================================================
  var headerStatus = $('header-status');
  var statusDot = $('status-dot');
  var statusText = $('status-text');
  var simHeaderBadge = $('sim-header-badge');
  var errorBanner = $('error-banner');
  var errorMessage = $('error-message');
  var errorDismiss = $('error-dismiss');
  var offlineBanner = $('offline-banner');
  var offlineInfo = $('offline-info');
  var btnExitImport = $('btn-exit-import');

  var statRxBytes = $('stat-rx-bytes');
  var statTxBytes = $('stat-tx-bytes');
  var statRxChunks = $('stat-rx-chunks');
  var statTxChunks = $('stat-tx-chunks');
  var statDuration = $('stat-duration');
  var statBuffer = $('stat-buffer');
  var statBufferSub = $('stat-buffer-sub');

  var tabButtons = document.querySelectorAll('.tab-btn');

  var portSelect = $('port-select');
  var portInfo = $('port-info');
  var btnRefreshPorts = $('btn-refresh-ports');
  var cfgCustomPath = $('cfg-custom-path');
  var cfgBaud = $('cfg-baud');
  var cfgDataBits = $('cfg-data-bits');
  var cfgStopBits = $('cfg-stop-bits');
  var cfgParity = $('cfg-parity');
  var cfgFlow = $('cfg-flow');
  var cfgSimulator = $('cfg-simulator');
  var cfgFailWrap = $('cfg-fail-wrap');
  var cfgFailOnConnect = $('cfg-fail-on-connect');
  var btnConnection = $('btn-connection');
  var btnConnectionText = $('btn-connection-text');
  var activeConnection = $('active-connection');
  var connectionHistory = $('connection-history');
  var historyCount = $('history-count');

  var filterButtons = document.querySelectorAll('.filter-btn[data-filter]');
  var logSearch = $('log-search');
  var groupEnable = $('group-enable');
  var groupSize = $('group-size');
  var autoScrollBox = $('auto-scroll');
  var btnPause = $('btn-pause');
  var btnPauseText = $('btn-pause-text');
  var btnClear = $('btn-clear');
  var btnExport = $('btn-export');
  var btnImport = $('btn-import');
  var importFile = $('import-file');
  var monitorRxBadge = $('monitor-rx-badge');
  var monitorTxBadge = $('monitor-tx-badge');
  var groupIndicator = $('group-indicator');
  var pausedIndicator = $('paused-indicator');
  var terminal = $('terminal');
  var terminalInfo = $('terminal-info');
  var terminalLimitInfo = $('terminal-limit-info');
  var inspectorContent = $('inspector-content');
  var btnCopyHex = $('btn-copy-hex');
  var btnCopyAscii = $('btn-copy-ascii');

  var cmdFormatButtons = document.querySelectorAll('[data-cmd-format]');
  var cmdInput = $('cmd-input');
  var cmdInputHint = $('cmd-input-hint');
  var cmdSuffix = $('cmd-suffix');
  var cmdCustomSuffix = $('cmd-custom-suffix');
  var cmdTransactional = $('cmd-transactional');
  var cmdSend = $('cmd-send');
  var cmdClear = $('cmd-clear');
  var cmdError = $('cmd-error');
  var cmdPreviewHex = $('cmd-preview-hex');
  var cmdPreviewAscii = $('cmd-preview-ascii');
  var cmdPreviewLen = $('cmd-preview-len');
  var cmdPreviewStatus = $('cmd-preview-status');
  var cmdExampleButtons = document.querySelectorAll('[data-cmd-example]');

  var payAmount = $('pay-amount');
  var payCurrency = $('pay-currency');
  var payReference = $('pay-reference');
  var payAmountEnc = $('pay-amount-enc');
  var payRefEnc = $('pay-ref-enc');
  var payTemplateFormat = $('pay-template-format');
  var payTemplateName = $('pay-template-name');
  var payTemplate = $('pay-template');
  var paySend = $('pay-send');
  var payCancel = $('pay-cancel');
  var payExecute = $('pay-execute');
  var paySaveTemplate = $('pay-save-template');
  var payStatus = $('pay-status');
  var payError = $('pay-error');
  var payPreviewHex = $('pay-preview-hex');
  var payPreviewAscii = $('pay-preview-ascii');
  var payPreviewLen = $('pay-preview-len');
  var payPreviewStatus = $('pay-preview-status');
  var payExampleButtons = document.querySelectorAll('[data-pay-example]');
  var paySavedTemplates = $('pay-saved-templates');

  var simEnable = $('sim-enable');
  var simFailOnConnect = $('sim-fail-on-connect');
  var simConnect = $('sim-connect');
  var simFail = $('sim-fail');
  var simStatus = $('sim-status');
  var simInjectButtons = document.querySelectorAll('.sim-inject');

  var toasts = $('toasts');
  var modal = $('modal');
  var modalTitle = $('modal-title');
  var modalBody = $('modal-body');
  var modalCancel = $('modal-cancel');
  var modalConfirm = $('modal-confirm');

  // ============================================================
  // Generic helpers
  // ============================================================
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function formatTime(ms) {
    if (!isFinite(ms)) return '—';
    var d = new Date(ms);
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    var s = String(d.getSeconds()).padStart(2, '0');
    var milli = String(d.getMilliseconds()).padStart(3, '0');
    return h + ':' + m + ':' + s + '.' + milli;
  }

  function formatDuration(ms) {
    if (!isFinite(ms) || ms < 0) return '—';
    var total = Math.floor(ms / 1000);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    if (h > 0) return h + 'h ' + m + 'm ' + s + 's';
    if (m > 0) return m + 'm ' + s + 's';
    return s + 's';
  }

  function formatNumber(value) {
    return String(value == null ? 0 : value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function toast(message, type) {
    var node = el('div', 'toast ' + (type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : 'toast-info'), message);
    toasts.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 4200);
  }

  function showError(message) {
    if (!message) {
      errorBanner.classList.add('hidden');
      return;
    }
    errorMessage.textContent = message;
    errorBanner.classList.remove('hidden');
  }

  function setTab(name) {
    for (var i = 0; i < tabButtons.length; i += 1) {
      var active = tabButtons[i].getAttribute('data-tab') === name;
      tabButtons[i].classList.toggle('active', active);
    }
    var panels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < panels.length; j += 1) {
      panels[j].classList.toggle('hidden', panels[j].id !== 'panel-' + name);
    }
  }

  function bytesFromHex(cleaned) {
    var bytes = [];
    for (var i = 0; i < cleaned.length; i += 2) {
      bytes.push(parseInt(cleaned.substr(i, 2), 16));
    }
    return bytes;
  }

  function parseHexClient(input) {
    if (typeof input !== 'string') throw new Error('داده HEX نامعتبر است.');
    var cleaned = input.replace(/0x/gi, '').replace(/[\s,;:_-]/g, '');
    if (!cleaned) throw new Error('فرمان خالی است.');
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) throw new Error('فرمان HEX شامل کاراکترهای غیرمجاز است.');
    if (cleaned.length % 2 !== 0) throw new Error('طول رشته HEX باید زوج باشد؛ هر بایت دو رقم است.');
    return bytesFromHex(cleaned);
  }

  function hexFromBytes(bytes) {
    var parts = [];
    for (var i = 0; i < bytes.length; i += 1) {
      parts.push((bytes[i] & 0xff).toString(16).padStart(2, '0').toUpperCase());
    }
    return parts.join(' ');
  }

  function escapeAsciiBytes(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i += 1) {
      var b = bytes[i];
      if (b === 0x5c) out += '\\\\';
      else if (b === 0x0a) out += '\\n';
      else if (b === 0x0d) out += '\\r';
      else if (b === 0x09) out += '\\t';
      else if (b >= 0x20 && b <= 0x7e) out += String.fromCharCode(b);
      else out += '\\x' + b.toString(16).padStart(2, '0').toUpperCase();
    }
    return out;
  }

  function escapeUnicodeText(text) {
    var out = '';
    for (var i = 0; i < text.length; i += 1) {
      var ch = text[i];
      var code = text.charCodeAt(i);
      if (ch === '\\') out += '\\\\';
      else if (ch === '\n') out += '\\n';
      else if (ch === '\r') out += '\\r';
      else if (ch === '\t') out += '\\t';
      else if (code < 0x20 || code === 0x7f) out += '\\u' + code.toString(16).padStart(4, '0').toUpperCase();
      else out += ch;
    }
    return out;
  }

  function escapeUtf8Bytes(bytes) {
    try {
      var text = new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(new Uint8Array(bytes));
      return escapeUnicodeText(text);
    } catch (error) {
      return '[UTF-8 decode error]';
    }
  }

  function hasNonPrintableBytes(bytes) {
    for (var i = 0; i < bytes.length; i += 1) {
      if (bytes[i] < 0x20 || bytes[i] === 0x7f) return true;
    }
    return false;
  }

  function hasNonAsciiBytes(bytes) {
    for (var i = 0; i < bytes.length; i += 1) {
      if (bytes[i] > 0x7e) return true;
    }
    return false;
  }

  function luhnValid(digits) {
    var sum = 0;
    var double = false;
    for (var i = digits.length - 1; i >= 0; i -= 1) {
      var value = Number(digits[i]);
      if (double) {
        value *= 2;
        if (value > 9) value -= 9;
      }
      sum += value;
      double = !double;
    }
    return sum % 10 === 0;
  }

  function asciiView(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i += 1) {
      var b = bytes[i];
      out += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '\n';
    }
    return out;
  }

  function detectSensitiveBytes(bytes) {
    var view = asciiView(bytes);
    if (/%B\d{12,19}\^/.test(view)) return true;
    if (/\d{12,19}[=D]\d{4}/.test(view)) return true;
    var pattern = /(?:\d[ -]?){13,19}/g;
    var match;
    while ((match = pattern.exec(view))) {
      var digits = match[0].replace(/\D/g, '');
      if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) return true;
    }
    return false;
  }

  function maskSensitiveText(text) {
    return text
      .replace(/(?:\d[ -]?){13,19}/g, function (match) {
        var digits = match.replace(/\D/g, '');
        if (digits.length < 13 || digits.length > 19) return match;
        if (!luhnValid(digits) && !/[=^]/.test(match)) return match;
        return match.replace(/\d/g, '*');
      })
      .replace(/\d{12,19}[=D]\d{4}/g, function (match) { return match.replace(/\d/g, '*'); })
      .replace(/%B\d{12,19}\^/g, function (match) { return match.replace(/\d/g, '*'); });
  }

  function normalizeDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
  }

  // ============================================================
  // Data sources
  // ============================================================
  function activeRecords() {
    if (state.offline && state.imported) return state.imported.records;
    return state.records;
  }

  function displayStats() {
    if (state.offline && state.imported) return state.imported.stats;
    return state.stats;
  }

  function recordMatches(record) {
    if (state.filter === 'rx' && record.direction !== 'rx') return false;
    if (state.filter === 'tx' && record.direction !== 'tx') return false;

    var query = state.search.trim().toLowerCase();
    if (!query) return true;

    var compact = query.replace(/\s+/g, '');
    var haystack = (
      String(record.id) + ' ' + record.hex + ' ' + (record.ascii || '') + ' ' +
      (record.utf8 || '') + ' ' + record.direction + ' ' + (record.note || '')
    ).toLowerCase();
    var haystackCompact = haystack.replace(/\s+/g, '');
    return haystack.indexOf(query) !== -1 || (compact && haystackCompact.indexOf(compact) !== -1);
  }

  function currentFilteredRecords() {
    var source = activeRecords();
    var filtered = [];
    for (var i = 0; i < source.length; i += 1) {
      if (recordMatches(source[i])) filtered.push(source[i]);
    }
    return filtered;
  }

  // ============================================================
  // Imported session normalization
  // ============================================================
  function normalizeImportedRecord(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    var direction = raw.direction === 'tx' ? 'tx' : raw.direction === 'rx' ? 'rx' : null;
    if (!direction) return null;

    var ts = typeof raw.timestampMs === 'number' && isFinite(raw.timestampMs)
      ? raw.timestampMs
      : Date.parse(raw.timestamp);
    if (!isFinite(ts)) ts = Date.now();

    var redacted = raw.redacted === true || raw.hex === '[REDACTED]';
    var bytes = [];
    var validBytes = false;

    if (Array.isArray(raw.bytes)) {
      validBytes = true;
      for (var i = 0; i < raw.bytes.length; i += 1) {
        var value = raw.bytes[i];
        if (typeof value !== 'number' || !isFinite(value) || value < 0 || value > 255) {
          validBytes = false;
          break;
        }
        bytes.push(Math.floor(value));
      }
    }

    if (!validBytes && !redacted && typeof raw.hex === 'string') {
      var cleaned = raw.hex.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
      if (cleaned.length >= 2) {
        bytes = bytesFromHex(cleaned);
        validBytes = true;
      }
    }

    if (!validBytes && !redacted) return null;

    var sensitive = raw.sensitive === true || (!redacted && detectSensitiveBytes(bytes));
    var ascii = redacted ? '[REDACTED - SENSITIVE DATA]' : escapeAsciiBytes(bytes);
    var utf8 = redacted ? '[REDACTED - SENSITIVE DATA]' : escapeUtf8Bytes(bytes);
    if (sensitive && !redacted) {
      ascii = maskSensitiveText(ascii);
      utf8 = maskSensitiveText(utf8);
    }

    return {
      _key: 'i' + (index + 1),
      id: typeof raw.id === 'number' || typeof raw.id === 'string' ? raw.id : index + 1,
      timestamp: new Date(ts).toISOString(),
      timestampMs: ts,
      direction: direction,
      source: raw.source === 'simulator' ? 'simulator' : 'serial',
      simulated: raw.simulated === true,
      context: typeof raw.context === 'string' ? raw.context : 'imported',
      note: typeof raw.note === 'string' ? raw.note.slice(0, 500) : null,
      byteLength: redacted ? (Number(raw.byteLength) || 0) : bytes.length,
      bytes: bytes,
      hex: redacted ? '[REDACTED]' : hexFromBytes(bytes),
      ascii: ascii,
      utf8: utf8,
      hasNonPrintable: redacted ? false : hasNonPrintableBytes(bytes),
      hasNonAscii: redacted ? false : hasNonAsciiBytes(bytes),
      sensitive: sensitive,
      redacted: redacted,
      imported: true
    };
  }

  function computeImportedStats(records, data) {
    var rxBytes = 0;
    var txBytes = 0;
    var rxChunks = 0;
    var txChunks = 0;
    var lastRxAt = null;
    var lastTxAt = null;
    for (var i = 0; i < records.length; i += 1) {
      var r = records[i];
      if (r.direction === 'rx') {
        rxChunks += 1;
        rxBytes += r.byteLength;
        if (!lastRxAt || r.timestampMs > lastRxAt) lastRxAt = r.timestampMs;
      } else {
        txChunks += 1;
        txBytes += r.byteLength;
        if (!lastTxAt || r.timestampMs > lastTxAt) lastTxAt = r.timestampMs;
      }
    }
    var stats = data.statistics && typeof data.statistics === 'object' ? data.statistics : {};
    var connection = data.connection && typeof data.connection === 'object' ? data.connection : {};
    var durationMs = typeof data.durationMs === 'number' && isFinite(data.durationMs) ? data.durationMs : null;
    return {
      connected: false,
      connecting: false,
      mode: 'imported',
      port: connection.port || connection.lastPort || null,
      lastPort: connection.lastPort || connection.port || null,
      config: data.serialConfiguration || connection.config || null,
      connectedAt: connection.connectedAt || null,
      lastRxAt: lastRxAt ? new Date(lastRxAt).toISOString() : null,
      lastTxAt: lastTxAt ? new Date(lastTxAt).toISOString() : null,
      lastError: null,
      rxChunks: rxChunks,
      rxBytes: rxBytes,
      txChunks: txChunks,
      txBytes: txBytes,
      totalEvents: records.length,
      buffered: records.length,
      dropped: Number(stats.dropped) || 0,
      maxRecords: Number(stats.maxRecords) || null,
      simulatorConnected: false,
      durationMs: durationMs,
      imported: true
    };
  }

  // ============================================================
  // Config helpers
  // ============================================================
  function parityLetter(parity) {
    return { none: 'N', even: 'E', odd: 'O', mark: 'M', space: 'S' }[parity] || 'N';
  }

  function summarizeConfig(config) {
    if (!config) return '';
    var text = config.baudRate + ' ' + config.dataBits + parityLetter(config.parity) + config.stopBits;
    if (config.flowControl === 'rtscts') text += ' RTS/CTS';
    else if (config.flowControl === 'xonxoff') text += ' XON/XOFF';
    return text;
  }

  function readConfig() {
    return {
      baudRate: parseInt(cfgBaud.value, 10),
      dataBits: parseInt(cfgDataBits.value, 10),
      stopBits: parseFloat(cfgStopBits.value),
      parity: cfgParity.value,
      flowControl: cfgFlow.value
    };
  }

  function selectedPath() {
    return cfgCustomPath.value.trim() || portSelect.value;
  }

  function configSummaryText(config) {
    if (!config) return '—';
    return summarizeConfig(config) || '—';
  }

  // ============================================================
  // Stats & control state
  // ============================================================
  function applyStats(stats) {
    if (!stats) return;
    if (stats.sessionId) {
      if (state.sessionId && state.sessionId !== stats.sessionId && !state.offline) {
        state.records = [];
        state.lastRecordId = 0;
        state.selectedKey = null;
        state.selectedRecord = null;
        renderAllRecords(false);
        renderInspector(null);
      }
      state.sessionId = stats.sessionId;
    }
    state.stats = stats;
    updateStatsUI();
  }

  function renderStatsError(stats) {
    if (state.offline) return;
    if (stats && stats.lastError) {
      if (stats.lastError !== state.dismissedError) {
        showError(stats.lastError);
        state.lastErrorShown = stats.lastError;
      }
    } else if (state.lastErrorShown) {
      showError(null);
      state.lastErrorShown = '';
    }
  }

  function renderActiveConnection(stats) {
    clearNode(activeConnection);
    if (state.offline && state.imported) {
      activeConnection.appendChild(el('div', 'text-violet-700 font-semibold mb-1', 'نشست واردشده (فقط مطالعه)'));
      activeConnection.appendChild(el('div', 'text-slate-600 leading-6', 'اتصال سریال و ارسال فرمان در این حالت غیرفعال است.'));
      var meta = state.imported.meta || {};
      if (meta.exportedAt) {
        var exported = el('div', 'text-slate-500 ltr mono text-[10px] mt-1', 'Exported: ' + meta.exportedAt);
        exported.dir = 'ltr';
        activeConnection.appendChild(exported);
      }
      return;
    }

    if (!stats) {
      activeConnection.appendChild(el('div', 'text-slate-500', 'در حال دریافت وضعیت...'));
      return;
    }

    if (stats.connecting) {
      var busy = el('div', 'flex items-center gap-2 text-amber-700');
      busy.appendChild(el('span', 'w-2 h-2 rounded-full bg-amber-400'));
      busy.appendChild(el('span', 'font-semibold', 'در حال باز کردن ارتباط...'));
      activeConnection.appendChild(busy);
      return;
    }

    if (stats.connected) {
      var head = el('div', 'flex items-center gap-2 text-emerald-700 mb-1');
      head.appendChild(el('span', 'w-2 h-2 rounded-full bg-emerald-500'));
      head.appendChild(el('span', 'font-semibold', stats.mode === 'simulator' ? 'متصل به شبیه‌ساز' : 'متصل به سریال'));
      activeConnection.appendChild(head);

      var path = el('div', 'mono text-slate-800 text-[11px] break-all ltr', stats.port || '—');
      path.dir = 'ltr';
      activeConnection.appendChild(path);

      var cfg = el('div', 'mono text-slate-500 text-[10px] ltr mt-0.5', configSummaryText(stats.config));
      cfg.dir = 'ltr';
      activeConnection.appendChild(cfg);

      if (stats.mode === 'simulator') {
        activeConnection.appendChild(el('div', 'text-orange-600 mt-1 leading-5', 'تمام داده‌های این ارتباط ساختگی است.'));
      }
      return;
    }

    activeConnection.appendChild(el('div', 'text-slate-500', 'هیچ اتصالی فعال نیست.'));
    if (stats.lastPort) {
      var last = el('div', 'text-slate-400 mono text-[10px] mt-1 ltr', 'آخرین پورت: ' + stats.lastPort);
      last.dir = 'ltr';
      activeConnection.appendChild(last);
    }
  }

  function refreshControls() {
    var stats = state.stats;
    var connected = Boolean(stats && stats.connected);
    var busy = Boolean(stats && stats.connecting);
    var offline = state.offline;
    var sim = state.simEnabled;
    var settingsLocked = offline || connected || busy;

    btnRefreshPorts.disabled = settingsLocked;
    portSelect.disabled = settingsLocked;
    cfgCustomPath.disabled = settingsLocked;
    cfgBaud.disabled = settingsLocked;
    cfgDataBits.disabled = settingsLocked;
    cfgStopBits.disabled = settingsLocked;
    cfgParity.disabled = settingsLocked;
    cfgFlow.disabled = settingsLocked;
    cfgSimulator.disabled = settingsLocked;
    cfgSimulator.checked = sim;
    cfgFailOnConnect.disabled = offline || !sim || connected || busy;
    cfgFailWrap.classList.toggle('opacity-60', cfgFailOnConnect.disabled);

    btnConnection.disabled = offline || busy || (!sim && !selectedPath());
    btnConnection.className = 'btn w-full ' + (connected ? 'btn-danger' : 'btn-primary');
    btnConnectionText.textContent = busy ? 'در حال اتصال...' : connected ? 'قطع اتصال' : 'اتصال';

    simEnable.disabled = offline || connected || busy;
    simEnable.checked = sim;
    simFailOnConnect.disabled = offline || !sim || connected || busy;
    simFailOnConnect.checked = cfgFailOnConnect.checked;

    simConnect.disabled = offline || busy;
    simConnect.textContent = connected && stats && stats.mode === 'simulator' ? 'قطع شبیه‌ساز' : 'اتصال شبیه‌ساز';

    simFail.disabled = offline || !connected || !(stats && stats.mode === 'simulator');
    for (var i = 0; i < simInjectButtons.length; i += 1) {
      simInjectButtons[i].disabled = offline || !connected || !(stats && stats.mode === 'simulator');
    }

    cmdSend.disabled = offline || !connected || !state.commandBytes || Boolean(state.commandError);
    cmdCustomSuffix.disabled = cmdSuffix.value !== 'custom';

    var paymentReady =
      !offline &&
      connected &&
      Boolean(state.paymentBytes) &&
      !state.paymentError;
    paySend.disabled = !paymentReady;

    btnClear.disabled = offline;
    btnExport.disabled = offline;
    btnImport.disabled = false;
    btnPause.disabled = false;
    payExecute.disabled = true;
  }

  function updateStatsUI() {
    var stats = displayStats();

    if (!stats) {
      headerStatus.setAttribute('data-state', state.offline ? 'offline' : 'disconnected');
      statusDot.className = 'status-dot' + (state.offline ? ' offline' : '');
      statusText.textContent = state.offline ? 'نشست واردشده' : 'غیرمتصل';
      simHeaderBadge.classList.toggle('hidden', true);
      refreshControls();
      renderActiveConnection(null);
      return;
    }

    var rxBytes = stats.rxBytes || 0;
    var txBytes = stats.txBytes || 0;
    var rxChunks = stats.rxChunks || 0;
    var txChunks = stats.txChunks || 0;

    statRxBytes.textContent = formatNumber(rxBytes);
    statTxBytes.textContent = formatNumber(txBytes);
    statRxChunks.textContent = formatNumber(rxChunks);
    statTxChunks.textContent = formatNumber(txChunks);
    statBuffer.textContent = formatNumber(stats.buffered || 0);
    if (state.offline) {
      statBufferSub.textContent = 'نشست واردشده (فقط مطالعه)';
    } else {
      var dropped = stats.dropped || 0;
      statBufferSub.textContent = 'محدودیت: ' + formatNumber(stats.maxRecords || 0) + (dropped ? ' | حذف‌شده: ' + formatNumber(dropped) : '');
    }

    monitorRxBadge.textContent = 'RX ' + formatNumber(rxChunks) + ' / ' + formatNumber(rxBytes) + 'B';
    monitorTxBadge.textContent = 'TX ' + formatNumber(txChunks) + ' / ' + formatNumber(txBytes) + 'B';

    if (state.offline) {
      headerStatus.setAttribute('data-state', 'offline');
      statusDot.className = 'status-dot offline';
      statusText.textContent = 'نشست واردشده';
      simHeaderBadge.classList.add('hidden');
    } else if (stats.connecting) {
      headerStatus.setAttribute('data-state', 'connecting');
      statusDot.className = 'status-dot connecting';
      statusText.textContent = 'در حال اتصال...';
      simHeaderBadge.classList.add('hidden');
    } else if (stats.connected) {
      headerStatus.setAttribute('data-state', 'connected');
      statusDot.className = 'status-dot connected';
      statusText.textContent = stats.mode === 'simulator' ? 'متصل به شبیه‌ساز' : 'متصل';
      simHeaderBadge.classList.toggle('hidden', stats.mode !== 'simulator');
    } else {
      headerStatus.setAttribute('data-state', 'disconnected');
      statusDot.className = 'status-dot';
      statusText.textContent = 'غیرمتصل';
      simHeaderBadge.classList.add('hidden');
    }

    if (stats.connectedAt && !state.offline) {
      statDuration.textContent = formatDuration(Date.now() - new Date(stats.connectedAt).getTime());
    } else if (state.offline && stats.durationMs != null) {
      statDuration.textContent = formatDuration(stats.durationMs);
    } else {
      statDuration.textContent = '—';
    }

    if (stats.dropped > 0 && !state.offline) {
      terminalLimitInfo.textContent = 'حذف‌شده از حافظه: ' + formatNumber(stats.dropped) + ' رویداد (سقف ' + formatNumber(stats.maxRecords) + ')';
      terminalLimitInfo.className = 'text-amber-400';
    } else if (state.offline) {
      terminalLimitInfo.textContent = 'نشست واردشده — فقط مطالعه';
      terminalLimitInfo.className = '';
    } else {
      terminalLimitInfo.textContent = 'سقف حافظه: ' + formatNumber(stats.maxRecords || 0) + ' رویداد';
      terminalLimitInfo.className = '';
    }

    renderActiveConnection(stats);
    renderStatsError(stats);
    refreshControls();
    renderSimStatus();
  }

  function renderSimStatus() {
    var stats = state.stats;
    clearNode(simStatus);
    if (state.offline) {
      simStatus.appendChild(el('div', 'text-violet-700', 'در حالت نشست واردشده، شبیه‌ساز غیرفعال است.'));
      return;
    }
    if (!stats) {
      simStatus.appendChild(el('div', 'text-slate-500', 'در حال دریافت وضعیت...'));
      return;
    }
    if (stats.connecting) {
      simStatus.appendChild(el('div', 'text-amber-700', 'در حال اتصال...'));
      return;
    }
    if (stats.connected && stats.mode === 'simulator') {
      simStatus.appendChild(el('div', 'text-orange-700 font-semibold', 'شبیه‌ساز متصل است — همه داده‌ها ساختگی هستند.'));
      simStatus.appendChild(el('div', 'text-slate-500 text-[10px] mt-1', 'برای تزریق پاسخ ساختگی از دکمه‌های کنار استفاده کنید.'));
      return;
    }
    if (stats.connected) {
      simStatus.appendChild(el('div', 'text-slate-600', 'اتصال سریال فعال است. شبیه‌ساز غیرفعال است.'));
      return;
    }
    simStatus.appendChild(el('div', 'text-slate-500', 'شبیه‌ساز غیرفعال است.'));
  }

  // ============================================================
  // History
  // ============================================================
  function renderHistory() {
    clearNode(connectionHistory);
    var list = state.history.slice().reverse();
    historyCount.textContent = list.length ? formatNumber(state.history.length) + ' رویداد' : '';
    if (!list.length) {
      connectionHistory.appendChild(el('div', 'text-slate-400 text-center py-6', 'هنوز رویداد اتصالی ثبت نشده است.'));
      return;
    }
    for (var i = 0; i < list.length && i < 60; i += 1) {
      var entry = list[i];
      var meta = HISTORY_META[entry.type] || { label: entry.type || 'رویداد', cls: 'badge-muted' };
      var row = el('div', 'flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5');
      var time = el('span', 'mono text-[10px] text-slate-400 ltr', formatTime(new Date(entry.timestamp).getTime()));
      time.dir = 'ltr';
      row.appendChild(time);
      row.appendChild(el('span', 'badge ' + meta.cls, meta.label));
      row.appendChild(el('span', 'text-slate-600 flex-1 min-w-[140px]', entry.message || ''));
      if (entry.configSummary) {
        var cfg = el('span', 'mono text-[10px] text-slate-400 ltr', entry.configSummary);
        cfg.dir = 'ltr';
        row.appendChild(cfg);
      }
      if (entry.path) {
        var path = el('span', 'mono text-[10px] text-slate-400 ltr', entry.path);
        path.dir = 'ltr';
        row.appendChild(path);
      }
      connectionHistory.appendChild(row);
    }
  }

  // ============================================================
  // Ports
  // ============================================================
  function renderPortInfo() {
    clearNode(portInfo);
    var custom = cfgCustomPath.value.trim();
    if (custom) {
      portInfo.appendChild(el('div', 'text-slate-600', 'مسیر دستی انتخاب شده است:'));
      var customPath = el('div', 'mono text-slate-800 mt-1 ltr break-all', custom);
      customPath.dir = 'ltr';
      portInfo.appendChild(customPath);
      return;
    }

    var selected = portSelect.value;
    if (!selected) {
      portInfo.appendChild(el('div', 'text-slate-500', 'پورتی انتخاب نشده است. می‌توانید مسیر را دستی وارد کنید.'));
      return;
    }

    var port = null;
    for (var i = 0; i < state.ports.length; i += 1) {
      if (state.ports[i].path === selected) {
        port = state.ports[i];
        break;
      }
    }
    if (!port) {
      portInfo.appendChild(el('div', 'text-slate-500', 'اطلاعات این پورت در دسترس نیست.'));
      return;
    }

    var grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1');
    var rows = [
      ['مسیر', port.path, true],
      ['سازنده', port.manufacturer || '—', false],
      ['شماره سریال', port.serialNumber || '—', true],
      ['VID', port.vendorId || '—', true],
      ['PID', port.productId || '—', true],
      ['PnP ID', port.pnpId || '—', true],
      ['Location', port.locationId || '—', true]
    ];
    for (var j = 0; j < rows.length; j += 1) {
      var line = el('div', 'flex items-center justify-between gap-2');
      line.appendChild(el('span', 'text-slate-500', rows[j][0]));
      var value = el('span', 'text-slate-700 mono text-[10px] break-all' + (rows[j][2] ? ' ltr' : ''), rows[j][1]);
      if (rows[j][2]) value.dir = 'ltr';
      line.appendChild(value);
      grid.appendChild(line);
    }
    portInfo.appendChild(grid);
  }

  function renderPortList() {
    var previous = portSelect.value;
    clearNode(portSelect);
    if (!state.ports.length) {
      var empty = el('option', '', 'هیچ پورت سریالی یافت نشد');
      empty.value = '';
      portSelect.appendChild(empty);
      renderPortInfo();
      refreshControls();
      return;
    }

    var placeholder = el('option', '', '— انتخاب پورت —');
    placeholder.value = '';
    portSelect.appendChild(placeholder);

    for (var i = 0; i < state.ports.length; i += 1) {
      var port = state.ports[i];
      var label = port.path;
      if (port.manufacturer) label += ' — ' + port.manufacturer;
      var option = el('option', '', label);
      option.value = port.path;
      portSelect.appendChild(option);
    }

    if (previous && state.ports.some(function (p) { return p.path === previous; })) {
      portSelect.value = previous;
    }
    renderPortInfo();
    refreshControls();
  }

  async function refreshPorts() {
    if (state.offline) return;
    btnRefreshPorts.disabled = true;
    try {
      var response = await fetch('/api/ports');
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || 'خطا در دریافت پورت‌ها');
      state.ports = Array.isArray(data.ports) ? data.ports : [];
      renderPortList();
    } catch (error) {
      state.ports = [];
      renderPortList();
      showError('خطا در دریافت لیست پورت‌های سریال: ' + error.message);
    } finally {
      btnRefreshPorts.disabled = false;
    }
  }

  // ============================================================
  // Connection actions
  // ============================================================
  async function doDisconnect() {
    try {
      var response = await fetch('/api/disconnect', { method: 'POST' });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || 'خطا در قطع اتصال');
      if (data.stats) applyStats(data.stats);
      toast('اتصال قطع شد.', 'info');
    } catch (error) {
      showError('خطا در قطع اتصال: ' + error.message);
    }
  }

  async function doConnect() {
    if (state.offline) {
      showError('در حالت نشست واردشده امکان اتصال وجود ندارد.');
      return;
    }
    var stats = state.stats || {};
    if (stats.connected) {
      await doDisconnect();
      return;
    }
    if (stats.connecting) return;

    var sim = state.simEnabled;
    var body = readConfig();
    body.mode = sim ? 'simulator' : 'serial';

    if (!sim) {
      var path = selectedPath();
      if (!path) {
        showError('لطفاً یک پورت انتخاب کنید یا مسیر دستی وارد کنید.');
        return;
      }
      body.path = path;
    } else if (cfgFailOnConnect.checked || simFailOnConnect.checked) {
      body.failOnConnect = true;
    }

    btnConnection.disabled = true;
    btnConnectionText.textContent = 'در حال اتصال...';
    try {
      var response = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      var data = await response.json();
      if (data.stats) applyStats(data.stats);
      if (!response.ok) {
        showError(data.error || 'خطا در اتصال');
        return;
      }
      toast(sim ? 'اتصال شبیه‌ساز برقرار شد (داده‌ها ساختگی هستند).' : 'اتصال سریال برقرار شد.', 'success');
    } catch (error) {
      showError('خطا در اتصال: ' + error.message);
    } finally {
      updateStatsUI();
    }
  }

  function setSimulatorEnabled(enabled) {
    state.simEnabled = Boolean(enabled);
    cfgSimulator.checked = state.simEnabled;
    simEnable.checked = state.simEnabled;
    if (!state.simEnabled) {
      cfgFailOnConnect.checked = false;
      simFailOnConnect.checked = false;
    }
    refreshControls();
  }

  // ============================================================
  // Monitor rendering
  // ============================================================
  function renderRecordRow(record) {
    var row = el('div', 'record-row');
    row.setAttribute('data-key', record._key);
    if (state.selectedKey === record._key) row.classList.add('selected');

    var meta = el('div', 'rec-meta');
    meta.dir = 'ltr';
    meta.appendChild(el('span', record.direction === 'rx' ? 'badge badge-rx-dark' : 'badge badge-tx-dark', record.direction.toUpperCase()));

    var idText = record.group ? 'G' + String(record.id) : '#' + String(record.id).padStart(4, '0');
    meta.appendChild(el('span', 'font-semibold text-slate-300', idText));
    meta.appendChild(el('span', '', formatTime(record.timestampMs)));
    meta.appendChild(el('span', 'text-slate-600', '·'));
    meta.appendChild(el('span', '', record.byteLength + 'B'));

    if (record.group) {
      meta.appendChild(el('span', 'badge badge-amber-dark', 'گروه ' + record.byteLength + ' بایتی' + (record.partial ? ' ناقص' : '')));
      if (record.recordCount) meta.appendChild(el('span', 'text-slate-500', record.recordCount + ' رویداد'));
    }
    if (record.simulated) meta.appendChild(el('span', 'badge badge-sim-dark', 'SIM'));
    if (record.sensitive) meta.appendChild(el('span', 'badge badge-danger', 'حساس'));
    if (record.redacted) meta.appendChild(el('span', 'badge badge-danger', 'حذف‌شده'));
    if (record.hasNonPrintable) meta.appendChild(el('span', 'badge badge-muted', 'کنترل'));
    row.appendChild(meta);

    var ascii = el('div', 'rec-ascii', record.ascii || '');
    ascii.dir = 'ltr';
    row.appendChild(ascii);

    var hex = el('div', 'rec-hex', record.hex || '');
    hex.dir = 'ltr';
    row.appendChild(hex);

    if (record.note) {
      row.appendChild(el('div', 'rec-note', record.note));
    }

    row.addEventListener('click', function () {
      selectRecord(record);
    });
    return row;
  }

  function emptyTerminalNode() {
    var wrap = el('div', 'h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4 py-10 text-slate-600');
    wrap.appendChild(el('div', 'text-sm font-medium text-slate-400', state.offline ? 'این نشست واردشده خالی است.' : 'هنوز داده‌ای در حافظه نیست.'));
    wrap.appendChild(el('div', 'text-[11px] text-slate-600 mt-1 leading-6', state.offline ? 'رکورد معتبری در فایل پیدا نشد.' : 'برای شروع، به یک پورت سریال یا شبیه‌ساز متصل شوید.'));
    return wrap;
  }

  function buildGroups(list) {
    var size = Math.max(1, Math.min(4096, parseInt(state.groupSize, 10) || 8));
    var groups = [];
    var run = null;

    function flushRun() {
      if (!run || !run.bytes.length) {
        run = null;
        return;
      }
      for (var offset = 0; offset < run.bytes.length; offset += size) {
        var slice = run.bytes.slice(offset, offset + size);
        groups.push({
          direction: run.direction,
          bytes: slice,
          partial: slice.length < size,
          recordCount: run.records,
          startTs: run.startTs,
          endTs: run.endTs,
          simulated: run.simulated,
          sensitive: run.sensitive,
          source: run.source
        });
      }
      run = null;
    }

    for (var i = 0; i < list.length; i += 1) {
      var record = list[i];
      if (!run || run.direction !== record.direction) {
        flushRun();
        run = {
          direction: record.direction,
          bytes: [],
          records: 0,
          startTs: record.timestampMs,
          endTs: record.timestampMs,
          simulated: false,
          sensitive: false,
          source: record.source
        };
      }
      for (var b = 0; b < record.bytes.length; b += 1) run.bytes.push(record.bytes[b]);
      run.records += 1;
      run.endTs = record.timestampMs;
      run.simulated = run.simulated || record.simulated;
      run.sensitive = run.sensitive || record.sensitive;
    }
    flushRun();
    return groups;
  }

  function groupToRecord(group, index) {
    var sensitive = group.sensitive || detectSensitiveBytes(group.bytes);
    var ascii = escapeAsciiBytes(group.bytes);
    var utf8 = escapeUtf8Bytes(group.bytes);
    if (sensitive) {
      ascii = maskSensitiveText(ascii);
      utf8 = maskSensitiveText(utf8);
    }
    return {
      _key: 'g' + index + '-' + group.startTs,
      id: index + 1,
      timestamp: new Date(group.startTs).toISOString(),
      timestampMs: group.startTs,
      endTimestampMs: group.endTs,
      direction: group.direction,
      source: group.source,
      simulated: group.simulated,
      context: 'grouped-view',
      note: group.partial ? 'نمایش گروه‌بندی‌شده؛ آخرین گروه کمتر از طول انتخابی است. داده خام دست‌نخورده است.' : 'نمایش گروه‌بندی‌شده؛ داده خام دست‌نخورده است.',
      byteLength: group.bytes.length,
      bytes: group.bytes,
      hex: hexFromBytes(group.bytes),
      ascii: ascii,
      utf8: utf8,
      hasNonPrintable: hasNonPrintableBytes(group.bytes),
      hasNonAscii: hasNonAsciiBytes(group.bytes),
      sensitive: sensitive,
      group: true,
      partial: group.partial,
      recordCount: group.recordCount
    };
  }

  function buildDisplayList() {
    var filtered = currentFilteredRecords();
    var list;
    if (state.groupEnabled) {
      var groups = buildGroups(filtered);
      list = [];
      for (var i = 0; i < groups.length; i += 1) list.push(groupToRecord(groups[i], i));
    } else {
      list = filtered;
    }
    if (list.length > MAX_DISPLAY) list = list.slice(list.length - MAX_DISPLAY);
    return { list: list, filteredCount: filtered.length };
  }

  function renderAllRecords(scrollToBottom) {
    var result = buildDisplayList();
    clearNode(terminal);
    if (!result.list.length) {
      terminal.appendChild(emptyTerminalNode());
      terminalInfo.textContent = 'نمایش ۰ از ' + formatNumber(activeRecords().length) + ' رویداد';
      updateGroupIndicator();
      return;
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < result.list.length; i += 1) {
      fragment.appendChild(renderRecordRow(result.list[i]));
    }
    terminal.appendChild(fragment);
    terminalInfo.textContent = 'نمایش ' + formatNumber(result.list.length) + ' از ' + formatNumber(activeRecords().length) + ' رویداد';
    updateGroupIndicator();

    if (state.autoScroll || scrollToBottom) {
      terminal.scrollTop = terminal.scrollHeight;
    }
  }

  function scheduleFullRender() {
    if (state.renderTimer) return;
    state.renderTimer = setTimeout(function () {
      state.renderTimer = null;
      renderAllRecords(false);
    }, 120);
  }

  function appendLiveRow(record) {
    if (state.groupEnabled) {
      scheduleFullRender();
      return;
    }
    if (!recordMatches(record)) {
      terminalInfo.textContent = 'نمایش ' + terminal.querySelectorAll('.record-row').length + ' از ' + formatNumber(activeRecords().length) + ' رویداد';
      return;
    }
    if (terminal.childElementCount === 1 && !terminal.querySelector('.record-row')) {
      clearNode(terminal);
    }
    terminal.appendChild(renderRecordRow(record));
    while (terminal.querySelectorAll('.record-row').length > MAX_DISPLAY) {
      var first = terminal.querySelector('.record-row');
      if (!first) break;
      terminal.removeChild(first);
    }
    if (state.autoScroll) terminal.scrollTop = terminal.scrollHeight;
    terminalInfo.textContent = 'نمایش ' + terminal.querySelectorAll('.record-row').length + ' از ' + formatNumber(activeRecords().length) + ' رویداد';
    updateGroupIndicator();
  }

  function updateGroupIndicator() {
    if (state.groupEnabled) {
      groupIndicator.textContent = 'نمایش گروه‌بندی‌شده: ' + state.groupSize + ' بایت';
      groupIndicator.classList.remove('hidden');
    } else {
      groupIndicator.classList.add('hidden');
    }
  }

  function addLiveRecord(record) {
    if (state.offline) return;
    if (typeof record.id === 'number' && record.id <= state.lastRecordId) return;
    record._key = 'l' + record.id;
    if (typeof record.id === 'number') state.lastRecordId = record.id;
    state.records.push(record);
    if (state.records.length > MAX_CLIENT_RECORDS) {
      state.records.splice(0, state.records.length - MAX_CLIENT_RECORDS);
    }
    if (!state.paused) appendLiveRow(record);
  }

  // ============================================================
  // Inspector
  // ============================================================
  function controlName(byte) {
    return CONTROL_NAMES[byte] || '';
  }

  function addInspectorSection(title, text) {
    var section = el('div', 'inspector-section');
    section.appendChild(el('h4', '', title));
    var pre = el('pre', 'mono', text);
    pre.dir = 'ltr';
    section.appendChild(pre);
    return section;
  }

  function renderInspector(record) {
    clearNode(inspectorContent);
    btnCopyHex.disabled = !record;
    btnCopyAscii.disabled = !record;

    if (!record) {
      var empty = el('div', 'inspector-empty');
      empty.appendChild(el('div', 'text-sm font-medium text-slate-500 mb-1', 'یک رویداد را برای بررسی انتخاب کنید'));
      empty.appendChild(el('div', '', 'روی هر ردیف در ترمینال کلیک کنید تا HEX، ASCII، UTF-8، بایت‌ها و تحلیل اولیه نمایش داده شود.'));
      inspectorContent.appendChild(empty);
      return;
    }

    var wrapper = el('div', 'space-y-2.5');

    var header = el('div', 'rounded-lg border border-slate-200 bg-slate-50 p-2.5');
    var headLine = el('div', 'flex flex-wrap items-center gap-1.5');
    headLine.dir = 'ltr';
    headLine.appendChild(el('span', record.direction === 'rx' ? 'badge badge-rx' : 'badge badge-tx', record.direction.toUpperCase()));
    headLine.appendChild(el('span', 'mono text-[10px] font-semibold text-slate-700', '#' + String(record.id)));
    if (record.simulated) headLine.appendChild(el('span', 'badge badge-sim', 'SIMULATED'));
    if (record.sensitive) headLine.appendChild(el('span', 'badge badge-danger', 'SENSITIVE'));
    if (record.redacted) headLine.appendChild(el('span', 'badge badge-danger', 'REDACTED'));
    if (record.hasNonPrintable) headLine.appendChild(el('span', 'badge badge-muted', 'NON-PRINTABLE'));
    header.appendChild(headLine);

    var time = el('div', 'mono text-[10px] text-slate-500 mt-1 ltr', new Date(record.timestampMs).toISOString());
    time.dir = 'ltr';
    header.appendChild(time);

    var detail = el('div', 'mono text-[10px] text-slate-500 mt-0.5 ltr', record.byteLength + ' bytes · source: ' + record.source + ' · context: ' + (record.context || '—'));
    detail.dir = 'ltr';
    header.appendChild(detail);
    wrapper.appendChild(header);

    if (record.sensitive) {
      var sensitiveNotice = el('div', 'notice notice-rose');
      sensitiveNotice.appendChild(el('div', '', 'داده حساس احتمالی (PAN/Track) شناسایی شد. پیش‌نمایش ASCII/UTF-8 ماسک شده است. HEX فقط برای بررسی محلی نمایش داده می‌شود و در خروجی JSON حذف خواهد شد.'));
      wrapper.appendChild(sensitiveNotice);
    }

    if (record.simulated) {
      var simNotice = el('div', 'notice notice-amber');
      simNotice.appendChild(el('div', '', 'این رویداد توسط شبیه‌ساز محلی ساخته شده است و پاسخ واقعی Q80 نیست.'));
      wrapper.appendChild(simNotice);
    }

    wrapper.appendChild(addInspectorSection('HEX', record.hex || '—'));
    wrapper.appendChild(addInspectorSection('ASCII (non-printable escaped)', record.ascii || '—'));
    wrapper.appendChild(addInspectorSection('UTF-8 preview', record.utf8 || '—'));

    var decimalText = record.redacted ? '[REDACTED]' : record.bytes.slice(0, 4096).join(' ');
    if (!record.redacted && record.bytes.length > 4096) decimalText += ' … (فقط ۴۰۹۶ بایت اول)';
    wrapper.appendChild(addInspectorSection('Decimal bytes', decimalText || '—'));

    var controls = el('div', 'inspector-section');
    controls.appendChild(el('h4', '', 'کاراکترهای کنترلی شناسایی‌شده'));
    if (record.redacted) {
      controls.appendChild(el('div', 'text-[10px] text-slate-500', 'داده حذف شده است.'));
    } else {
      var countMap = {};
      for (var i = 0; i < record.bytes.length; i += 1) {
        var b = record.bytes[i];
        var name = controlName(b);
        if (name) countMap[name] = (countMap[name] || 0) + 1;
      }
      var names = Object.keys(countMap);
      if (!names.length) {
        controls.appendChild(el('div', 'text-[10px] text-slate-500', 'کاراکتر کنترلی شناخته‌شده‌ای یافت نشد.'));
      } else {
        var chipRow = el('div', 'flex flex-wrap gap-1');
        for (var n = 0; n < names.length; n += 1) {
          chipRow.appendChild(el('span', 'badge badge-muted', names[n] + ' × ' + countMap[names[n]]));
        }
        controls.appendChild(chipRow);
      }
    }
    wrapper.appendChild(controls);

    if (!record.redacted && record.bytes.length) {
      wrapper.appendChild(renderByteTable(record));
    }

    wrapper.appendChild(renderAnalysis(record));

    inspectorContent.appendChild(wrapper);
  }

  function renderByteTable(record) {
    var section = el('div', 'inspector-section');
    section.appendChild(el('h4', '', 'جدول بایت‌ها' + (record.bytes.length > 1024 ? ' (۱۰۲۴ بایت اول)' : '')));
    var wrap = el('div', 'max-h-56 overflow-auto rounded border border-slate-200 bg-white');
    var table = el('table', 'byte-table');
    var thead = el('thead');
    var headRow = el('tr');
    var headers = ['Offset', 'HEX', 'Dec', 'Printable', 'Control'];
    for (var h = 0; h < headers.length; h += 1) headRow.appendChild(el('th', '', headers[h]));
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = el('tbody');
    var limit = Math.min(record.bytes.length, 1024);
    for (var i = 0; i < limit; i += 1) {
      var byte = record.bytes[i];
      var tr = el('tr');
      tr.appendChild(el('td', 'mono', i.toString(16).padStart(4, '0').toUpperCase()));
      tr.appendChild(el('td', 'mono', byte.toString(16).padStart(2, '0').toUpperCase()));
      tr.appendChild(el('td', 'mono', String(byte)));
      tr.appendChild(el('td', '', byte >= 0x20 && byte <= 0x7e ? '✓' : '✗'));
      tr.appendChild(el('td', '', controlName(byte) || '—'));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    section.appendChild(wrap);
    return section;
  }

  function renderAnalysis(record) {
    var section = el('div', 'inspector-section');
    section.appendChild(el('h4', '', 'تحلیل ابتدایی (غیرقطعی)'));

    if (record.redacted || !record.bytes.length) {
      section.appendChild(el('div', 'text-[10px] text-slate-500', 'داده کافی برای تحلیل وجود ندارد.'));
      return section;
    }

    var bytes = record.bytes.slice(0, 4096);
    var markers = [
      [0x01, 'SOH'], [0x02, 'STX'], [0x03, 'ETX'], [0x04, 'EOT'], [0x05, 'ENQ'],
      [0x06, 'ACK'], [0x15, 'NAK'], [0x0d, 'CR'], [0x0a, 'LF'], [0x1b, 'ESC']
    ];
    var markerPositions = {};
    for (var i = 0; i < bytes.length; i += 1) {
      for (var m = 0; m < markers.length; m += 1) {
        if (bytes[i] === markers[m][0]) {
          if (!markerPositions[markers[m][1]]) markerPositions[markers[m][1]] = [];
          if (markerPositions[markers[m][1]].length < 20) markerPositions[markers[m][1]].push(i);
        }
      }
    }

    var markerNames = Object.keys(markerPositions);
    if (!markerNames.length) {
      section.appendChild(el('div', 'text-[10px] text-slate-500 mb-1', 'نشانگر کنترلی شناخته‌شده‌ای برای مرز فریم یافت نشد.'));
    } else {
      for (var k = 0; k < markerNames.length; k += 1) {
        var name = markerNames[k];
        var positions = markerPositions[name];
        var line = el('div', 'text-[10px] text-slate-600 leading-6');
        line.appendChild(el('span', 'mono font-semibold text-slate-700', name));
        line.appendChild(document.createTextNode(' در آفست‌های '));
        line.appendChild(el('span', 'mono ltr', positions.join(', ')));
        section.appendChild(line);
      }
    }

    if (markerPositions.STX && markerPositions.ETX) {
      var hint = el('div', 'text-[10px] text-cyan-800 bg-cyan-50 border border-cyan-100 rounded p-1.5 mt-1 leading-5');
      hint.textContent = 'STX و ETX در این قطعه دیده می‌شوند؛ ممکن است نشانه یک محدوده فریم باشند، اما این یک فرض تأییدنشده است.';
      section.appendChild(hint);
    }

    var runs = [];
    var index = 0;
    while (index < bytes.length) {
      var runByte = bytes[index];
      var end = index + 1;
      while (end < bytes.length && bytes[end] === runByte) end += 1;
      if (end - index >= 2) runs.push({ byte: runByte, length: end - index, offset: index });
      index = end;
    }
    if (runs.length) {
      section.appendChild(el('div', 'text-[10px] font-semibold text-slate-600 mt-2 mb-1', 'تکرار پشت‌سرهم بایت'));
      for (var r = 0; r < runs.length && r < 8; r += 1) {
        var run = runs[r];
        section.appendChild(el('div', 'mono text-[10px] text-slate-600 ltr', (controlName(run.byte) || run.byte.toString(16).padStart(2, '0').toUpperCase()) + ' × ' + run.length + ' @ 0x' + run.offset.toString(16).padStart(4, '0').toUpperCase()));
      }
    }

    var pairCounts = {};
    for (var p = 0; p + 1 < bytes.length; p += 1) {
      var key = bytes[p].toString(16).padStart(2, '0') + ' ' + bytes[p + 1].toString(16).padStart(2, '0');
      pairCounts[key] = (pairCounts[key] || 0) + 1;
    }
    var pairs = Object.keys(pairCounts).filter(function (key) { return pairCounts[key] >= 3; });
    pairs.sort(function (a, b) { return pairCounts[b] - pairCounts[a]; });
    if (pairs.length) {
      section.appendChild(el('div', 'text-[10px] font-semibold text-slate-600 mt-2 mb-1', 'جفت‌بایت‌های پرتکرار'));
      for (var q = 0; q < pairs.length && q < 5; q += 1) {
        section.appendChild(el('div', 'mono text-[10px] text-slate-600 ltr', pairs[q].toUpperCase() + ' × ' + pairCounts[pairs[q]]));
      }
    }

    section.appendChild(el('div', 'text-[10px] text-slate-500 mt-2 leading-5', 'این تحلیل فقط الگوهای ساده را نشان می‌دهد و به معنی تأیید پروتکل، بسته یا فرمان نیست.'));
    return section;
  }

  function selectRecord(record) {
    state.selectedKey = record._key;
    state.selectedRecord = record;
    var rows = terminal.querySelectorAll('.record-row');
    for (var i = 0; i < rows.length; i += 1) {
      rows[i].classList.toggle('selected', rows[i].getAttribute('data-key') === record._key);
    }
    renderInspector(record);
  }

  async function copyText(text, label) {
    if (text == null) return;
    try {
      await navigator.clipboard.writeText(text);
      toast(label + ' کپی شد.', 'success');
    } catch (error) {
      var helper = document.createElement('textarea');
      helper.value = text;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      try {
        document.execCommand('copy');
        toast(label + ' کپی شد.', 'success');
      } catch (copyError) {
        toast('کپی انجام نشد.', 'error');
      }
      document.body.removeChild(helper);
    }
  }

  // ============================================================
  // Clear / pause / export / import
  // ============================================================
  async function handleClear() {
    if (state.offline) return;
    var ok = await openConfirm({
      title: 'پاک کردن لاگ ارتباط',
      lines: [{ label: 'عملیات', value: 'همه رویدادهای ذخیره‌شده از حافظه سرور حذف می‌شوند.', mono: false }],
      warning: 'این عمل قابل بازگشت نیست. اتصال فعلی و تنظیمات سریال حفظ می‌شوند.',
      confirmText: 'پاک کردن'
    });
    if (!ok) return;
    try {
      var response = await fetch('/api/clear', { method: 'POST' });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || 'خطا در پاک کردن');
      state.records = [];
      state.lastRecordId = 0;
      state.selectedKey = null;
      state.selectedRecord = null;
      if (data.stats) applyStats(data.stats);
      renderAllRecords(false);
      renderInspector(null);
      toast('لاگ ارتباط پاک شد.', 'info');
    } catch (error) {
      showError('خطا در پاک کردن لاگ: ' + error.message);
    }
  }

  function togglePause() {
    state.paused = !state.paused;
    btnPauseText.textContent = state.paused ? 'ادامه نمایش' : 'توقف نمایش';
    pausedIndicator.classList.toggle('hidden', !state.paused);
    if (!state.paused) renderAllRecords(false);
  }

  async function handleExport() {
    if (state.offline) {
      toast('در حالت نشست واردشده، خروجی سرور غیرفعال است.', 'info');
      return;
    }
    try {
      await pushTemplatesNow();
      btnExport.disabled = true;
      var response = await fetch('/api/export');
      if (!response.ok) throw new Error('خروجی گرفتن ناموفق بود');
      var blob = await response.blob();
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'pos-studio-session-' + Date.now() + '.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('خروجی JSON آماده شد.', 'success');
    } catch (error) {
      showError('خطا در خروجی گرفتن: ' + error.message);
    } finally {
      if (!state.offline) btnExport.disabled = false;
    }
  }

  async function handleImportFile(file) {
    if (!file) return;
    try {
      if (file.size > 25 * 1024 * 1024) {
        throw new Error('حجم فایل بیش از 25 مگابایت است.');
      }
      var text = await file.text();
      var data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !Array.isArray(data.records)) {
        throw new Error('ساختار فایل شامل آرایه records نیست.');
      }
      var rawRecords = data.records.slice(0, MAX_CLIENT_RECORDS);
      var records = [];
      for (var i = 0; i < rawRecords.length; i += 1) {
        var normalized = normalizeImportedRecord(rawRecords[i], i);
        if (normalized) records.push(normalized);
      }
      var importedStats = computeImportedStats(records, data);
      state.imported = {
        meta: data,
        records: records,
        stats: importedStats,
        filename: file.name
      };
      state.offline = true;
      state.selectedKey = null;
      state.selectedRecord = null;
      state.paused = false;
      pausedIndicator.classList.add('hidden');
      btnPauseText.textContent = 'توقف نمایش';

      var exportedAt = data.exportedAt || '—';
      var port = (data.connection && (data.connection.port || data.connection.lastPort)) || '—';
      offlineInfo.textContent = 'فایل: ' + file.name + ' | خروجی: ' + exportedAt + ' | رویدادها: ' + formatNumber(records.length) + ' | پورت: ' + port + ' | فقط مطالعه';
      offlineBanner.classList.remove('hidden');
      renderAllRecords(true);
      renderInspector(null);
      updateStatsUI();
      setTab('monitor');
      toast('نشست وارد شد؛ حالت فقط‌مطالعه فعال است.', 'success');
    } catch (error) {
      showError('فایل JSON نامعتبر است: ' + error.message);
    } finally {
      importFile.value = '';
    }
  }

  async function exitOfflineMode() {
    state.offline = false;
    state.imported = null;
    state.selectedKey = null;
    state.selectedRecord = null;
    offlineBanner.classList.add('hidden');
    try {
      var results = await Promise.all([
        fetch('/api/stats').then(function (r) { return r.json(); }),
        fetch('/api/records?limit=5000').then(function (r) { return r.json(); })
      ]);
      var stats = results[0];
      var recordsData = results[1];
      state.records = [];
      var maxId = 0;
      if (Array.isArray(recordsData.records)) {
        for (var i = 0; i < recordsData.records.length; i += 1) {
          var record = recordsData.records[i];
          record._key = 'l' + record.id;
          state.records.push(record);
          if (typeof record.id === 'number' && record.id > maxId) maxId = record.id;
        }
      }
      state.lastRecordId = maxId;
      if (stats && stats.sessionId) state.sessionId = stats.sessionId;
      applyStats(stats || recordsData.stats);
      renderAllRecords(true);
      renderInspector(null);
      if (stats && stats.lastError) showError(stats.lastError);
      toast('به نشست زنده بازگشتید.', 'info');
    } catch (error) {
      showError('خطا در بازگشت به نشست زنده: ' + error.message);
    }
  }

  // ============================================================
  // Confirmation modal
  // ============================================================
  function openConfirm(options) {
    options = options || {};
    return new Promise(function (resolve) {
      if (state.modalResolver) {
        var previous = state.modalResolver;
        state.modalResolver = null;
        previous(false);
      }
      state.modalResolver = resolve;
      modalTitle.textContent = options.title || 'تأیید ارسال';
      clearNode(modalBody);

      var details = options.details || options.lines || [];
      for (var i = 0; i < details.length; i += 1) {
        var item = details[i];
        var row = el('div', 'flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5');
        row.appendChild(el('span', 'text-slate-500 shrink-0', item.label || ''));
        var value = el('span', (item.mono === false ? '' : 'mono ltr ') + 'text-slate-800 break-all text-left', item.value == null ? '—' : String(item.value));
        if (item.mono !== false) value.dir = 'ltr';
        row.appendChild(value);
        modalBody.appendChild(row);
      }

      if (options.warning) {
        var warning = el('div', 'notice notice-rose');
        warning.appendChild(el('div', '', options.warning));
        modalBody.appendChild(warning);
      }

      modalConfirm.textContent = options.confirmText || 'تأیید و ارسال';
      modalCancel.textContent = options.cancelText || 'انصراف';
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      setTimeout(function () { modalConfirm.focus(); }, 20);
    });
  }

  function closeModal(result) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    var resolver = state.modalResolver;
    state.modalResolver = null;
    if (resolver) resolver(Boolean(result));
  }

  // ============================================================
  // Manual command sender
  // ============================================================
  function setCommandFormat(format) {
    state.commandFormat = format;
    for (var i = 0; i < cmdFormatButtons.length; i += 1) {
      cmdFormatButtons[i].classList.toggle('active', cmdFormatButtons[i].getAttribute('data-cmd-format') === format);
    }
    if (format === 'hex') {
      cmdInput.placeholder = '02 30 30 30 31 03';
      cmdInputHint.textContent = 'HEX با یا بدون فاصله، با پیشوند 0x یا جداکننده‌های , ; : - نیز پذیرفته می‌شود.';
    } else if (format === 'ascii') {
      cmdInput.placeholder = 'HELLO';
      cmdInputHint.textContent = 'ASCII فقط کاراکترهای 0 تا 127 را می‌پذیرد. برای متن فارسی از UTF-8 استفاده کنید.';
    } else {
      cmdInput.placeholder = 'سلام';
      cmdInputHint.textContent = 'متن به بایت‌های UTF-8 تبدیل می‌شود.';
    }
    updateCommandPreview();
  }

  function getSuffixBytes() {
    var value = cmdSuffix.value;
    if (value === 'none') return [];
    if (value === 'cr') return [0x0d];
    if (value === 'lf') return [0x0a];
    if (value === 'crlf') return [0x0d, 0x0a];
    if (value === 'etx') return [0x03];
    if (value === 'custom') {
      if (!cmdCustomSuffix.value.trim()) return [];
      return parseHexClient(cmdCustomSuffix.value);
    }
    return [];
  }

  function updateCommandPreview() {
    var bytes = null;
    var error = '';
    var text = cmdInput.value;
    if (!text.length) {
      state.commandBytes = null;
      state.commandError = '';
      cmdError.classList.add('hidden');
      cmdPreviewHex.textContent = '—';
      cmdPreviewAscii.textContent = '—';
      cmdPreviewLen.textContent = '—';
      cmdPreviewStatus.textContent = 'فرمان را وارد کنید';
      cmdPreviewStatus.className = 'text-slate-600 mt-0.5 leading-5';
      refreshControls();
      return;
    }
    try {
      var payload;
      if (state.commandFormat === 'hex') {
        payload = parseHexClient(text);
      } else if (state.commandFormat === 'ascii') {
        if (/[^\x00-\x7f]/.test(text)) {
          throw new Error('در حالت ASCII فقط کاراکترهای ۰ تا ۱۲۷ مجاز هستند. برای متن فارسی UTF-8 را انتخاب کنید.');
        }
        payload = [];
        for (var i = 0; i < text.length; i += 1) payload.push(text.charCodeAt(i));
      } else {
        payload = Array.from(new TextEncoder().encode(text));
      }
      var suffix = getSuffixBytes();
      bytes = payload.concat(suffix);
      if (bytes.length === 0) throw new Error('فرمان نهایی خالی است.');
      if (bytes.length > 8192) throw new Error('طول فرمان بیش از ۸۱۹۲ بایت است.');
    } catch (commandError) {
      error = commandError.message;
      bytes = null;
    }

    state.commandBytes = bytes;
    state.commandError = error;

    if (error) {
      cmdError.textContent = error;
      cmdError.classList.remove('hidden');
      cmdPreviewHex.textContent = '—';
      cmdPreviewAscii.textContent = '—';
      cmdPreviewLen.textContent = '—';
      cmdPreviewStatus.textContent = 'ورودی نامعتبر';
      cmdPreviewStatus.className = 'text-rose-600 mt-0.5 leading-5';
    } else {
      cmdError.classList.add('hidden');
      cmdPreviewHex.textContent = hexFromBytes(bytes);
      cmdPreviewAscii.textContent = escapeAsciiBytes(bytes);
      cmdPreviewLen.textContent = bytes.length + ' بایت';
      var stats = state.stats;
      if (state.offline) {
        cmdPreviewStatus.textContent = 'نشست واردشده — ارسال غیرفعال';
        cmdPreviewStatus.className = 'text-violet-700 mt-0.5 leading-5';
      } else if (stats && stats.connected) {
        cmdPreviewStatus.textContent = 'آماده ارسال';
        cmdPreviewStatus.className = 'text-emerald-700 mt-0.5 leading-5';
      } else {
        cmdPreviewStatus.textContent = 'برای ارسال ابتدا متصل شوید';
        cmdPreviewStatus.className = 'text-slate-600 mt-0.5 leading-5';
      }
    }
    refreshControls();
  }

  async function sendHexPayload(hex, context) {
    if (state.offline) {
      showError('در حالت نشست واردشده امکان ارسال فرمان وجود ندارد.');
      return null;
    }
    try {
      var response = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hex: hex, context: context })
      });
      var data = await response.json();
      if (data.stats) applyStats(data.stats);
      if (!response.ok) {
        showError(data.error || 'ارسال فرمان ناموفق بود.');
        return null;
      }
      return data.record || true;
    } catch (error) {
      showError('خطا در ارسال فرمان: ' + error.message);
      return null;
    }
  }

  async function sendManualCommand() {
    if (state.commandError || !state.commandBytes) {
      showError(state.commandError || 'فرمان معتبر نیست.');
      return;
    }
    var bytes = state.commandBytes.slice();
    var hex = hexFromBytes(bytes);

    if (cmdTransactional.checked) {
      var ok = await openConfirm({
        title: 'تأیید ارسال فرمان مرتبط با تراکنش',
        details: [
          { label: 'طول', value: bytes.length + ' بایت' },
          { label: 'HEX نهایی', value: hex }
        ],
        warning: 'این فرمان تأییدنشده است. ارسال موفق سریال به معنی انجام تراکنش یا موفقیت پرداخت نیست. فقط با آگاهی کامل ادامه دهید.',
        confirmText: 'ارسال آزمایشی'
      });
      if (!ok) return;
    }

    var result = await sendHexPayload(hex, 'manual');
    if (result) {
      cmdPreviewStatus.textContent = 'ارسال شد و به‌عنوان TX ثبت گردید — نتیجه نامشخص';
      cmdPreviewStatus.className = 'text-cyan-700 mt-0.5 leading-5';
      toast('فرمان ارسال شد و در مانیتور ثبت گردید.', 'success');
    }
  }

  // ============================================================
  // Payment experiment builder
  // ============================================================
  function currencyDecimals(currency) {
    return currency === 'IRR' || currency === 'IRT' ? 0 : 2;
  }

  function parseAmountInput() {
    var raw = normalizeDigits(payAmount.value).replace(/,/g, '').trim();
    if (!raw) throw new Error('مبلغ را وارد کنید.');
    if (!/^\d+(\.\d{1,4})?$/.test(raw)) throw new Error('مبلغ معتبر نیست. فقط رقم و حداکثر ۴ رقم اعشار مجاز است.');
    var value = Number(raw);
    if (!isFinite(value) || value <= 0) throw new Error('مبلغ باید بزرگ‌تر از صفر باشد.');
    if (value > 1000000000000) throw new Error('مبلغ برای این آزمایش بیش از حد بزرگ است.');
    return { amount: value, text: raw };
  }

  function asciiBytes(text, label) {
    var out = [];
    for (var i = 0; i < text.length; i += 1) {
      var code = text.charCodeAt(i);
      if (code > 0x7f) throw new Error(label + ' شامل کاراکتر غیر ASCII است. UTF-8 را انتخاب کنید.');
      out.push(code);
    }
    return out;
  }

  function bcdBytesFromDigits(digits) {
    var text = String(digits).replace(/\D/g, '');
    if (!text) return [0];
    if (text.length % 2 !== 0) text = '0' + text;
    var out = [];
    for (var i = 0; i < text.length; i += 2) {
      out.push((parseInt(text[i], 10) << 4) | parseInt(text[i + 1], 10));
    }
    return out;
  }

  function uintBytes(value, length) {
    var max = length === 2 ? 0xffff : 0xffffffff;
    if (value > max) throw new Error('مبلغ خرد برای کدگذاری ' + length + ' بایتی بیش از حد بزرگ است.');
    var out = [];
    for (var i = length - 1; i >= 0; i -= 1) {
      out.push(Math.floor(value / Math.pow(256, i)) & 0xff);
    }
    return out;
  }

  function encodeAmount(value, amountText, encoding) {
    var decimals = currencyDecimals(payCurrency.value);
    var minor = Math.round(value * Math.pow(10, decimals));
    if (minor > Number.MAX_SAFE_INTEGER) throw new Error('مبلغ خرد از محدوده امن عبور کرده است.');
    if (encoding === 'ascii-amount') return { bytes: asciiBytes(amountText, 'مبلغ'), minor: minor };
    if (encoding === 'ascii-minor') return { bytes: asciiBytes(String(minor), 'مبلغ خرد'), minor: minor };
    if (encoding === 'bcd-minor') return { bytes: bcdBytesFromDigits(String(minor)), minor: minor };
    if (encoding === 'u32be-minor') return { bytes: uintBytes(minor, 4), minor: minor };
    if (encoding === 'u16be-minor') return { bytes: uintBytes(minor, 2), minor: minor };
    throw new Error('کدگذاری مبلغ نامعتبر است.');
  }

  function encodeReference(reference, encoding) {
    if (!reference) return [];
    if (encoding === 'ascii') return asciiBytes(reference, 'شماره مرجع');
    if (encoding === 'utf8') return Array.from(new TextEncoder().encode(reference));
    if (encoding === 'hex') return parseHexClient(reference);
    throw new Error('کدگذاری مرجع نامعتبر است.');
  }

  function encodeLiteral(text, format) {
    if (!text) return [];
    if (format === 'hex') return parseHexClient(text);
    if (format === 'ascii') return asciiBytes(text, 'قالب ASCII');
    if (format === 'utf8') return Array.from(new TextEncoder().encode(text));
    throw new Error('فرمت قالب نامعتبر است.');
  }

  function renderPaymentTemplate() {
    var template = payTemplate.value;
    if (!template || !template.trim()) throw new Error('قالب فرمان خالی است.');

    var allowed = /\{\{(amount|amountMinor|reference)\}\}/g;
    var stripped = template.replace(allowed, '');
    if (/\{\{|\}\}/.test(stripped)) {
      throw new Error('جای‌نگهدار ناشناخته در قالب وجود دارد. فقط amount، amountMinor و reference مجاز هستند.');
    }

    var needsAmount = /\{\{(?:amount|amountMinor)\}\}/.test(template);
    var needsReference = /\{\{reference\}\}/.test(template);
    var reference = payReference.value.trim();
    if (needsReference && !reference) throw new Error('برای این قالب باید شماره مرجع را وارد کنید.');

    var amountInfo = needsAmount ? parseAmountInput() : { amount: 0, text: '' };
    var amountEncoded = needsAmount
      ? encodeAmount(amountInfo.amount, amountInfo.text, payAmountEnc.value)
      : { bytes: [], minor: null };
    var referenceBytes = needsReference ? encodeReference(reference, payRefEnc.value) : [];
    var format = payTemplateFormat.value;
    var out = [];
    var tokenPattern = /\{\{(amount|amountMinor|reference)\}\}/g;
    var lastIndex = 0;
    var match;

    while ((match = tokenPattern.exec(template))) {
      out = out.concat(encodeLiteral(template.slice(lastIndex, match.index), format));
      var token = match[1];
      if (token === 'amount' || token === 'amountMinor') {
        out = out.concat(amountEncoded.bytes);
      } else {
        out = out.concat(referenceBytes);
      }
      lastIndex = match.index + match[0].length;
    }
    out = out.concat(encodeLiteral(template.slice(lastIndex), format));

    if (!out.length) throw new Error('فرمان حاصل خالی است.');
    if (out.length > 8192) throw new Error('طول فرمان بیش از ۸۱۹۲ بایت است.');
    return {
      bytes: out,
      amount: needsAmount ? amountInfo.amount : null,
      minor: amountEncoded.minor,
      reference: needsReference ? reference : ''
    };
  }

  function updatePaymentPreview() {
    var result = null;
    var error = '';
    try {
      result = renderPaymentTemplate();
    } catch (paymentError) {
      error = paymentError.message;
      result = null;
    }

    state.paymentBytes = result ? result.bytes : null;
    state.paymentError = error;

    if (error) {
      payError.textContent = error;
      payError.classList.remove('hidden');
      payPreviewHex.textContent = '—';
      payPreviewAscii.textContent = '—';
      payPreviewLen.textContent = '—';
      payPreviewStatus.textContent = 'قالب نامعتبر';
      payPreviewStatus.className = 'text-rose-600 mt-0.5 leading-5';
    } else {
      payError.classList.add('hidden');
      payPreviewHex.textContent = hexFromBytes(result.bytes);
      payPreviewAscii.textContent = escapeAsciiBytes(result.bytes);
      payPreviewLen.textContent = result.bytes.length + ' بایت';
      payPreviewStatus.textContent = 'آماده ارسال آزمایشی';
      payPreviewStatus.className = 'text-amber-700 mt-0.5 leading-5';
    }

    scheduleTemplatePersist();
    refreshControls();
    return result;
  }

  async function sendPaymentExperiment() {
    var result = updatePaymentPreview();
    if (!result) {
      showError(state.paymentError || 'قالب فرمان معتبر نیست.');
      return;
    }
    if (state.offline) {
      showError('در حالت نشست واردشده امکان ارسال فرمان وجود ندارد.');
      return;
    }
    var stats = state.stats;
    if (!stats || !stats.connected) {
      showError('برای ارسال فرمان آزمایشی ابتدا به سریال یا شبیه‌ساز متصل شوید.');
      return;
    }

    var hex = hexFromBytes(result.bytes);
    var paymentDetails = [];
    if (result.amount != null) paymentDetails.push({ label: 'مبلغ', value: payAmount.value + ' ' + payCurrency.value });
    if (result.minor != null) paymentDetails.push({ label: 'مبلغ خرد (آزمایشی)', value: String(result.minor) });
    if (result.reference) paymentDetails.push({ label: 'مرجع', value: result.reference });
    paymentDetails.push({ label: 'طول فرمان', value: result.bytes.length + ' بایت' });
    paymentDetails.push({ label: 'HEX نهایی', value: hex });

    var ok = await openConfirm({
      title: 'ارسال فرمان آزمایشی پرداخت — تأییدنشده',
      details: paymentDetails,
      warning: 'این فرمان، فرمان پرداخت تأییدشده Q80 نیست و ممکن است هیچ اثری نداشته باشد. ارسال موفق به معنی شروع پرداخت یا موفقیت تراکنش نیست. نتیجه فقط با پاسخ تأییدشده ترمینال قابل تشخیص است.',
      confirmText: 'ارسال آزمایشی'
    });
    if (!ok) return;

    var sentRecord = await sendHexPayload(hex, 'payment-experiment');
    if (!sentRecord) return;

    var sim = stats.mode === 'simulator';
    payStatus.classList.remove('hidden');
    payStatus.className = 'rounded-lg border p-2.5 text-[11px] leading-6 ' + (sim ? 'border-orange-200 bg-orange-50 text-orange-800' : 'border-cyan-200 bg-cyan-50 text-cyan-800');
    if (sim) {
      payStatus.textContent = 'فرمان آزمایشی به شبیه‌ساز ارسال شد. پاسخ‌های بعدی ساختگی هستند و نتیجه واقعی تراکنش نیستند.';
    } else {
      payStatus.textContent = 'فرمان آزمایشی به پورت سریال نوشته شد و به‌عنوان TX ثبت گردید. نتیجه تراکنش نامشخص است؛ نوشتن موفق در سریال به معنی موفقیت پرداخت نیست.';
    }
    toast('فرمان آزمایشی ارسال شد؛ نتیجه تراکنش نامشخص است.', 'info');
  }

  function clearPaymentExperiment() {
    payAmount.value = '';
    payReference.value = '';
    payStatus.classList.add('hidden');
    payStatus.textContent = '';
    payError.classList.add('hidden');
    updatePaymentPreview();
    toast('آزمایش لغو شد؛ هیچ فرمانی ارسال نشد.', 'info');
  }

  // ============================================================
  // Template persistence
  // ============================================================
  function buildTemplateConfig() {
    return {
      name: payTemplateName.value.trim().slice(0, 80),
      format: payTemplateFormat.value,
      template: payTemplate.value.slice(0, 8000),
      amountEncoding: payAmountEnc.value,
      referenceEncoding: payRefEnc.value,
      currency: payCurrency.value,
      amount: payAmount.value.slice(0, 40),
      reference: payReference.value.slice(0, 200)
    };
  }

  function saveTemplatesToStorage() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        templates: state.templates,
        current: buildTemplateConfig()
      }));
    } catch (error) {
      // ignore storage errors
    }
  }

  function renderSavedTemplates() {
    clearNode(paySavedTemplates);
    if (!state.templates.length) {
      paySavedTemplates.appendChild(el('div', 'text-slate-500', 'هنوز قالبی ذخیره نشده است.'));
      return;
    }
    var list = el('div', 'space-y-1.5');
    for (var i = 0; i < state.templates.length; i += 1) {
      (function (index) {
        var template = state.templates[index];
        var row = el('div', 'flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5');
        row.appendChild(el('span', 'font-semibold text-slate-700', template.name || 'قالب بدون نام'));
        row.appendChild(el('span', 'badge badge-muted', (template.format || 'hex').toUpperCase()));
        row.appendChild(el('span', 'mono text-[10px] text-slate-500 ltr', template.template || ''));
        row.appendChild(el('span', 'flex-1'));
        var load = el('button', 'btn btn-xs btn-ghost', 'بارگذاری');
        load.type = 'button';
        load.addEventListener('click', function () {
          loadSavedTemplate(index);
        });
        row.appendChild(load);
        var remove = el('button', 'btn btn-xs btn-ghost-danger', 'حذف');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          state.templates.splice(index, 1);
          saveTemplatesToStorage();
          renderSavedTemplates();
          scheduleTemplatePersist();
          toast('قالب حذف شد.', 'info');
        });
        row.appendChild(remove);
        list.appendChild(row);
      })(i);
    }
    paySavedTemplates.appendChild(list);
  }

  function loadSavedTemplate(index) {
    var template = state.templates[index];
    if (!template) return;
    payTemplateName.value = template.name || '';
    payTemplateFormat.value = template.format || 'hex';
    payTemplate.value = template.template || '';
    payAmountEnc.value = template.amountEncoding || 'ascii-minor';
    payRefEnc.value = template.referenceEncoding || 'ascii';
    payCurrency.value = template.currency || 'USD';
    payAmount.value = template.amount || payAmount.value;
    payReference.value = template.reference || '';
    updatePaymentPreview();
    toast('قالب بارگذاری شد.', 'success');
  }

  function saveCurrentTemplate() {
    var name = payTemplateName.value.trim();
    if (!name) {
      var error = 'برای ذخیره قالب، یک نام وارد کنید.';
      payError.textContent = error;
      payError.classList.remove('hidden');
      return;
    }
    var config = buildTemplateConfig();
    config.name = name.slice(0, 80);
    config.savedAt = new Date().toISOString();

    var replaced = false;
    for (var i = 0; i < state.templates.length; i += 1) {
      if (state.templates[i].name === config.name) {
        state.templates[i] = config;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      state.templates.push(config);
      if (state.templates.length > 20) state.templates.shift();
    }
    saveTemplatesToStorage();
    renderSavedTemplates();
    scheduleTemplatePersist();
    toast(replaced ? 'قالب به‌روزرسانی شد.' : 'قالب ذخیره شد.', 'success');
  }

  function loadTemplatesFromStorage() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.templates)) {
        state.templates = data.templates.filter(function (item) {
          return item && typeof item === 'object';
        }).slice(0, 20);
      }
      if (data && data.current && typeof data.current === 'object') {
        state.currentTemplate = data.current;
        payTemplateName.value = data.current.name || '';
        payTemplateFormat.value = data.current.format || 'hex';
        payTemplate.value = data.current.template || '';
        payAmountEnc.value = data.current.amountEncoding || 'ascii-minor';
        payRefEnc.value = data.current.referenceEncoding || 'ascii';
        payCurrency.value = data.current.currency || 'USD';
        payAmount.value = data.current.amount || '';
        payReference.value = data.current.reference || '';
      }
    } catch (error) {
      // ignore malformed local storage
    }
  }

  function scheduleTemplatePersist() {
    saveTemplatesToStorage();
    if (state.templatePushTimer) clearTimeout(state.templatePushTimer);
    state.templatePushTimer = setTimeout(function () {
      state.templatePushTimer = null;
      pushTemplatesNow();
    }, 600);
  }

  async function pushTemplatesNow() {
    try {
      var response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templates: state.templates,
          current: buildTemplateConfig()
        })
      });
      if (!response.ok) return;
      var data = await response.json();
      if (data.templates) state.currentTemplate = data.templates.current || buildTemplateConfig();
    } catch (error) {
      // offline or server stopped; keep local copy
    }
  }

  // ============================================================
  // Simulator actions
  // ============================================================
  async function connectSimulatorAction() {
    if (state.offline) return;
    var stats = state.stats || {};
    if (stats.connected) {
      if (stats.mode === 'simulator') {
        await doDisconnect();
      } else {
        showError('اتصال سریال فعال است. ابتدا آن را قطع کنید و سپس شبیه‌ساز را متصل کنید.');
      }
      return;
    }
    setSimulatorEnabled(true);
    await doConnect();
  }

  async function triggerSimulatorFailure() {
    if (state.offline) return;
    try {
      var response = await fetch('/api/sim/fail', { method: 'POST' });
      var data = await response.json();
      if (data.stats) applyStats(data.stats);
      if (!response.ok) throw new Error(data.error || 'خطا در شبیه‌سازی قطع ارتباط');
      toast('قطع ارتباط شبیه‌سازی شد.', 'info');
    } catch (error) {
      showError('خطا در شبیه‌سازی قطع ارتباط: ' + error.message);
    }
  }

  async function injectSimulatorEvent(type) {
    if (state.offline) return;
    try {
      var response = await fetch('/api/sim/inject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: type })
      });
      var data = await response.json();
      if (data.stats) applyStats(data.stats);
      if (!response.ok) throw new Error(data.error || 'خطا در تزریق رویداد');
      toast('رویداد شبیه‌سازی‌شده ثبت شد.', 'success');
    } catch (error) {
      showError('خطا در تزریق رویداد شبیه‌ساز: ' + error.message);
    }
  }

  // ============================================================
  // SSE
  // ============================================================
  function connectSSE() {
    if (state.sse) {
      try { state.sse.close(); } catch (error) { /* ignore */ }
    }
    state.sse = new EventSource('/api/stream?since=' + (state.lastRecordId || 0));

    state.sse.addEventListener('stats', function (event) {
      try {
        applyStats(JSON.parse(event.data));
      } catch (error) {
        // ignore malformed event
      }
    });

    state.sse.addEventListener('record', function (event) {
      try {
        var data = JSON.parse(event.data);
        if (data.stats) applyStats(data.stats);
        if (data.record && !state.offline) addLiveRecord(data.record);
      } catch (error) {
        // ignore malformed event
      }
    });

    state.sse.addEventListener('history', function (event) {
      try {
        var data = JSON.parse(event.data);
        if (Array.isArray(data.history)) {
          state.history = data.history;
          renderHistory();
        }
      } catch (error) {
        // ignore
      }
    });

    state.sse.addEventListener('reset', function (event) {
      try {
        var data = JSON.parse(event.data);
        state.records = [];
        state.lastRecordId = 0;
        state.selectedKey = null;
        state.selectedRecord = null;
        if (data && data.stats) applyStats(data.stats);
        if (!state.offline) {
          renderAllRecords(false);
          renderInspector(null);
        }
      } catch (error) {
        // ignore
      }
    });

    state.sse.onerror = function () {
      // EventSource reconnects automatically.
    };
  }

  // ============================================================
  // Initial load
  // ============================================================
  async function loadInitialState() {
    try {
      var results = await Promise.all([
        fetch('/api/stats').then(function (r) { return r.json(); }),
        fetch('/api/records?limit=5000').then(function (r) { return r.json(); }),
        fetch('/api/history').then(function (r) { return r.json(); })
      ]);

      var stats = results[0];
      var recordsData = results[1];
      var historyData = results[2];

      state.records = [];
      var maxId = 0;
      if (recordsData && Array.isArray(recordsData.records)) {
        for (var i = 0; i < recordsData.records.length; i += 1) {
          var record = recordsData.records[i];
          record._key = 'l' + record.id;
          state.records.push(record);
          if (typeof record.id === 'number' && record.id > maxId) maxId = record.id;
        }
      }
      state.lastRecordId = maxId;
      if (stats && stats.sessionId) state.sessionId = stats.sessionId;
      if (historyData && Array.isArray(historyData.history)) {
        state.history = historyData.history;
        renderHistory();
      }
      applyStats(stats || (recordsData && recordsData.stats));
      renderAllRecords(true);
      state.restoredRecords = true;
    } catch (error) {
      showError('ارتباط با سرور POS Studio برقرار نشد: ' + error.message);
    }
  }

  // ============================================================
  // Examples
  // ============================================================
  function loadCommandExample(name) {
    setTab('command');
    if (name === 'hello') {
      setCommandFormat('ascii');
      cmdInput.value = 'HELLO';
      cmdSuffix.value = 'crlf';
    } else if (name === 'stx') {
      setCommandFormat('hex');
      cmdInput.value = '02 30 30 30 31 03';
      cmdSuffix.value = 'none';
    } else if (name === 'enq') {
      setCommandFormat('hex');
      cmdInput.value = '05';
      cmdSuffix.value = 'none';
    } else if (name === 'esc') {
      setCommandFormat('hex');
      cmdInput.value = '1B 40';
      cmdSuffix.value = 'none';
    } else if (name === 'persian') {
      setCommandFormat('utf8');
      cmdInput.value = 'سلام';
      cmdSuffix.value = 'none';
    } else if (name === 'binary') {
      setCommandFormat('hex');
      cmdInput.value = '00 01 02 03 05 06 0D 0A 15 7F FF';
      cmdSuffix.value = 'none';
    }
    cmdCustomSuffix.disabled = cmdSuffix.value !== 'custom';
    updateCommandPreview();
  }

  function loadPaymentExample(name) {
    setTab('payment');
    if (name === 'stx') {
      payTemplateFormat.value = 'hex';
      payTemplate.value = '02 {{amountMinor}} 7C {{reference}} 03';
      payAmountEnc.value = 'ascii-minor';
      payRefEnc.value = 'ascii';
      if (!payAmount.value.trim()) payAmount.value = '12500';
      if (!payReference.value.trim()) payReference.value = 'TEST1';
    } else if (name === 'enq') {
      payTemplateFormat.value = 'hex';
      payTemplate.value = '05';
    } else if (name === 'text') {
      payTemplateFormat.value = 'ascii';
      payTemplate.value = 'TEST {{amountMinor}} {{reference}}';
      payAmountEnc.value = 'ascii-minor';
      payRefEnc.value = 'ascii';
      if (!payAmount.value.trim()) payAmount.value = '12500';
    } else if (name === 'bcd') {
      payTemplateFormat.value = 'hex';
      payTemplate.value = '02 {{amount}} 03';
      payAmountEnc.value = 'bcd-minor';
      if (!payAmount.value.trim()) payAmount.value = '12500';
    }
    updatePaymentPreview();
  }

  // ============================================================
  // Event bindings
  // ============================================================
  function bindEvents() {
    for (var t = 0; t < tabButtons.length; t += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          setTab(button.getAttribute('data-tab'));
        });
      })(tabButtons[t]);
    }

    errorDismiss.addEventListener('click', function () {
      state.dismissedError = state.stats && state.stats.lastError ? state.stats.lastError : '';
      showError(null);
    });

    btnRefreshPorts.addEventListener('click', refreshPorts);
    portSelect.addEventListener('change', function () {
      renderPortInfo();
      refreshControls();
    });
    cfgCustomPath.addEventListener('input', function () {
      renderPortInfo();
      refreshControls();
    });

    btnConnection.addEventListener('click', doConnect);

    cfgSimulator.addEventListener('change', function () {
      setSimulatorEnabled(cfgSimulator.checked);
    });
    simEnable.addEventListener('change', function () {
      setSimulatorEnabled(simEnable.checked);
    });
    cfgFailOnConnect.addEventListener('change', function () {
      simFailOnConnect.checked = cfgFailOnConnect.checked;
    });
    simFailOnConnect.addEventListener('change', function () {
      cfgFailOnConnect.checked = simFailOnConnect.checked;
    });

    for (var f = 0; f < filterButtons.length; f += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          state.filter = button.getAttribute('data-filter');
          for (var i = 0; i < filterButtons.length; i += 1) {
            filterButtons[i].classList.toggle('active', filterButtons[i] === button);
          }
          renderAllRecords(false);
        });
      })(filterButtons[f]);
    }

    logSearch.addEventListener('input', function () {
      if (state.searchTimer) clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(function () {
        state.search = logSearch.value;
        renderAllRecords(false);
      }, 150);
    });

    groupEnable.addEventListener('change', function () {
      state.groupEnabled = groupEnable.checked;
      groupSize.disabled = !state.groupEnabled;
      if (state.groupEnabled) state.groupSize = Math.max(1, Math.min(4096, parseInt(groupSize.value, 10) || 8));
      renderAllRecords(false);
    });

    groupSize.addEventListener('change', function () {
      state.groupSize = Math.max(1, Math.min(4096, parseInt(groupSize.value, 10) || 8));
      groupSize.value = state.groupSize;
      if (state.groupEnabled) renderAllRecords(false);
    });

    autoScrollBox.addEventListener('change', function () {
      state.autoScroll = autoScrollBox.checked;
    });

    terminal.addEventListener('scroll', function () {
      var atBottom = terminal.scrollHeight - terminal.scrollTop - terminal.clientHeight < 48;
      if (atBottom) {
        state.autoScroll = true;
        autoScrollBox.checked = true;
      } else {
        state.autoScroll = false;
        autoScrollBox.checked = false;
      }
    });

    btnPause.addEventListener('click', togglePause);
    btnClear.addEventListener('click', handleClear);
    btnExport.addEventListener('click', handleExport);
    btnImport.addEventListener('click', function () { importFile.click(); });
    importFile.addEventListener('change', function () {
      if (importFile.files && importFile.files[0]) handleImportFile(importFile.files[0]);
    });
    btnExitImport.addEventListener('click', exitOfflineMode);

    btnCopyHex.addEventListener('click', function () {
      if (state.selectedRecord) copyText(state.selectedRecord.hex, 'HEX');
    });
    btnCopyAscii.addEventListener('click', function () {
      if (state.selectedRecord) copyText(state.selectedRecord.ascii, 'ASCII');
    });

    for (var cf = 0; cf < cmdFormatButtons.length; cf += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          setCommandFormat(button.getAttribute('data-cmd-format'));
        });
      })(cmdFormatButtons[cf]);
    }

    cmdInput.addEventListener('input', updateCommandPreview);
    cmdSuffix.addEventListener('change', function () {
      cmdCustomSuffix.disabled = cmdSuffix.value !== 'custom';
      updateCommandPreview();
    });
    cmdCustomSuffix.addEventListener('input', updateCommandPreview);
    cmdSend.addEventListener('click', sendManualCommand);
    cmdClear.addEventListener('click', function () {
      cmdInput.value = '';
      cmdSuffix.value = 'none';
      cmdCustomSuffix.value = '';
      cmdCustomSuffix.disabled = true;
      cmdTransactional.checked = false;
      updateCommandPreview();
    });

    for (var ce = 0; ce < cmdExampleButtons.length; ce += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          loadCommandExample(button.getAttribute('data-cmd-example'));
        });
      })(cmdExampleButtons[ce]);
    }

    payAmount.addEventListener('input', updatePaymentPreview);
    payCurrency.addEventListener('change', updatePaymentPreview);
    payReference.addEventListener('input', updatePaymentPreview);
    payAmountEnc.addEventListener('change', updatePaymentPreview);
    payRefEnc.addEventListener('change', updatePaymentPreview);
    payTemplateFormat.addEventListener('change', updatePaymentPreview);
    payTemplate.addEventListener('input', updatePaymentPreview);
    paySend.addEventListener('click', sendPaymentExperiment);
    payCancel.addEventListener('click', clearPaymentExperiment);
    paySaveTemplate.addEventListener('click', saveCurrentTemplate);
    payExecute.addEventListener('click', function () {
      toast('اجرای پرداخت واقعی تا تعریف پروتکل تأییدشده غیرفعال است.', 'info');
    });

    for (var pe = 0; pe < payExampleButtons.length; pe += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          loadPaymentExample(button.getAttribute('data-pay-example'));
        });
      })(payExampleButtons[pe]);
    }

    simConnect.addEventListener('click', connectSimulatorAction);
    simFail.addEventListener('click', triggerSimulatorFailure);
    for (var si = 0; si < simInjectButtons.length; si += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          injectSimulatorEvent(button.getAttribute('data-sim'));
        });
      })(simInjectButtons[si]);
    }

    modalCancel.addEventListener('click', function () { closeModal(false); });
    modalConfirm.addEventListener('click', function () { closeModal(true); });
    modal.addEventListener('click', function (event) {
      if (event.target === modal) closeModal(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.modalResolver) closeModal(false);
    });
  }

  // ============================================================
  // Init
  // ============================================================
  async function init() {
    bindEvents();
    loadTemplatesFromStorage();
    renderSavedTemplates();
    setCommandFormat('hex');
    updateCommandPreview();
    if (!payTemplate.value) payTemplate.value = '02 {{amountMinor}} 7C {{reference}} 03';
    if (!payAmount.value.trim()) payAmount.value = '12500';
    if (!payReference.value.trim()) payReference.value = 'TEST1';
    updatePaymentPreview();
    renderHistory();
    renderInspector(null);
    renderPortList();
    updateStatsUI();

    await refreshPorts();
    await loadInitialState();
    connectSSE();
    pushTemplatesNow();

    setInterval(function () {
      var stats = displayStats();
      if (!stats) return;
      if (stats.connectedAt && !state.offline) {
        statDuration.textContent = formatDuration(Date.now() - new Date(stats.connectedAt).getTime());
      }
    }, 1000);

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
</script>
</body>
</html>
`;

// ============================================================
// Start server
// ============================================================
const server = http.createServer(app);

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error('');
    console.error('Error: Port ' + PORT + ' is already in use.');
    console.error('Another instance of POS Studio or another service may be running.');
    console.error('Stop it or change the PORT constant in scripts/pos-studio.mjs.');
    console.error('');
    process.exit(1);
  }
  console.error('POS Studio server error:', error.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  POS Studio');
  console.log('  Serial Communication Lab for Toshan Techno Q80');
  console.log('');
  console.log('  → http://' + HOST + ':' + PORT);
  console.log('  Press Ctrl+C to stop');
  console.log('');
});

// ============================================================
// Graceful shutdown
// ============================================================
let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nShutting down POS Studio...');

  try {
    simulator.clearTimers();
    await disconnectAll();
  } catch (error) {
    // ignore
  }

  for (const client of state.sseClients) {
    try {
      client.end();
    } catch (error) {
      // ignore
    }
  }
  state.sseClients.clear();

  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

process.on('uncaughtException', (error) => {
  console.error('POS Studio uncaught exception:', error);
  state.lastError = 'خطای داخلی غیرمنتظره: ' + error.message;
  broadcastStats();
});

process.on('unhandledRejection', (reason) => {
  console.error('POS Studio unhandled rejection:', reason);
});
