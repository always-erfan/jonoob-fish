/* eslint-disable no-undef */
import express from 'express';
import { SerialPort } from 'serialport';
import http from 'node:http';

// ============================================================
// Configuration
// ============================================================
const HOST = '127.0.0.1';
const PORT = 3457;
const MAX_RECORDS = 50000; // Memory limit for buffered records

// ============================================================
// State
// ============================================================
const state = {
  port: null,
  portPath: null,
  config: null,
  connected: false,
  connecting: false,
  records: [],
  totalEvents: 0,
  totalBytes: 0,
  droppedEvents: 0,
  connectedAt: null,
  lastDataAt: null,
  lastError: null,
  sseClients: new Set(),
  nextId: 1,
};

// ============================================================
// Helpers
// ============================================================
function getStats() {
  return {
    connected: state.connected,
    connecting: state.connecting,
    port: state.portPath,
    config: state.config,
    events: state.totalEvents,
    totalBytes: state.totalBytes,
    buffered: state.records.length,
    dropped: state.droppedEvents,
    connectedAt: state.connectedAt,
    lastDataAt: state.lastDataAt,
    lastError: state.lastError,
    maxRecords: MAX_RECORDS,
  };
}

function broadcastStats() {
  const payload = 'event: stats\ndata: ' + JSON.stringify(getStats()) + '\n\n';
  for (const client of state.sseClients) {
    try {
      client.write(payload);
    } catch (e) {
      state.sseClients.delete(client);
    }
  }
}

function decodeBuffer(buf, encoding) {
  try {
    if (encoding === 'utf-16be') {
      const swapped = Buffer.from(buf);

      for (let i = 0; i + 1 < swapped.length; i += 2) {
        const temp = swapped[i];
        swapped[i] = swapped[i + 1];
        swapped[i + 1] = temp;
      }

      return new TextDecoder('utf-16le').decode(swapped);
    }

    return new TextDecoder(encoding).decode(buf);
  } catch (error) {
    return `[Decode error: ${error.message}]`;
  }
}

function getDecodings(buf) {
  return {
    utf8: decodeBuffer(buf, 'utf-8'),
    windows1256: decodeBuffer(buf, 'windows-1256'),
    windows1252: decodeBuffer(buf, 'windows-1252'),
    utf16le: decodeBuffer(buf, 'utf-16le'),
    utf16be: decodeBuffer(buf, 'utf-16be'),
    ascii: buf.toString('ascii'),
  };
}

function addRecord(buf) {
  const now = new Date();

  const record = {
    id: state.nextId++,
    timestamp: now.toISOString(),
    timestampMs: now.getTime(),
    byteLength: buf.length,

    rawText: buf.toString('utf8'),
    decodings: getDecodings(buf),

    hex: buf.toString('hex')
      .replace(/(..)/g, '$1 ')
      .trim()
      .toUpperCase(),

    bytes: Array.from(buf),
  };

  state.totalEvents++;
  state.totalBytes += buf.length;
  state.lastDataAt = now.toISOString();

  state.records.push(record);

  if (state.records.length > MAX_RECORDS) {
    const excess = state.records.length - MAX_RECORDS;
    state.records.splice(0, excess);
    state.droppedEvents += excess;
  }

  const payload =
    'id: ' + record.id +
    '\nevent: record\ndata: ' +
    JSON.stringify({ record, stats: getStats() }) +
    '\n\n';

  for (const client of state.sseClients) {
    try {
      client.write(payload);
    } catch (e) {
      state.sseClients.delete(client);
    }
  }
}

async function connectPort(path, config) {
  if (state.connected || state.connecting) {
    throw new Error('Already connected or connecting to a port');
  }

  state.connecting = true;
  state.portPath = path;
  state.config = config;
  state.lastError = null;
  broadcastStats();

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
        autoOpen: false,
      });
    } catch (err) {
      state.connecting = false;
      state.lastError = err.message;
      broadcastStats();
      reject(err);
      return;
    }

    port.open((err) => {
      state.connecting = false;
      if (err) {
        state.lastError = err.message;
        state.port = null;
        state.connected = false;
        state.portPath = null;
        broadcastStats();
        reject(err);
        return;
      }

      state.port = port;
      state.connected = true;
      state.connectedAt = new Date().toISOString();
      broadcastStats();

      port.on('data', (buf) => {
        try {
          addRecord(buf);
        } catch (e) {
          state.lastError = e.message;
          broadcastStats();
        }
      });

      port.on('error', (err) => {
        state.lastError = err.message;
        broadcastStats();
      });

      port.on('close', () => {
        if (state.port === port) {
          state.port = null;
          state.connected = false;
          state.portPath = null;
          broadcastStats();
        }
      });

      resolve();
    });
  });
}

async function disconnectPort() {
  const port = state.port;
  state.port = null;
  if (port && port.isOpen) {
    await new Promise((resolve) => {
      port.close(() => resolve());
    });
  }
  state.connected = false;
  state.portPath = null;
  broadcastStats();
}

// ============================================================
// HTTP Server
// ============================================================
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.type('html').send(HTML_PAGE);
});

app.get('/api/ports', async (req, res) => {
  try {
    const ports = await SerialPort.list();
    res.json({ ports });
  } catch (err) {
    res.status(500).json({ error: err.message, ports: [] });
  }
});

app.get('/api/stats', (req, res) => {
  res.json(getStats());
});

app.get('/api/records', (req, res) => {
  const since = parseInt(req.query.since || '0', 10) || 0;
  const limit = Math.min(parseInt(req.query.limit || '500', 10) || 500, 5000);
  const filtered = state.records.filter((r) => r.id > since);
  const records = filtered.slice(-limit);
  res.json({ records, stats: getStats() });
});

app.post('/api/connect', async (req, res) => {
  try {
    const { path, baudRate, dataBits, stopBits, parity, rtscts } = req.body || {};
    if (!path || typeof path !== 'string') {
      return res.status(400).json({ error: 'Port path is required' });
    }
    const config = {
      baudRate: Number(baudRate) || 9600,
      dataBits: Number(dataBits) || 8,
      stopBits: Number(stopBits) || 1,
      parity: parity || 'none',
      rtscts: Boolean(rtscts),
    };
    await connectPort(path, config);
    res.json({ ok: true, stats: getStats() });
  } catch (err) {
    res.status(500).json({ error: err.message, stats: getStats() });
  }
});

app.post('/api/disconnect', async (req, res) => {
  try {
    await disconnectPort();
    res.json({ ok: true, stats: getStats() });
  } catch (err) {
    res.status(500).json({ error: err.message, stats: getStats() });
  }
});

app.post('/api/clear', (req, res) => {
  state.records = [];
  state.totalEvents = 0;
  state.totalBytes = 0;
  state.droppedEvents = 0;
  state.nextId = 1;
  broadcastStats();
  res.json({ ok: true, stats: getStats() });
});

app.get('/api/export', (req, res) => {
  const notes = [];
  if (state.droppedEvents > 0) {
    notes.push(
      state.droppedEvents +
      ' events were dropped from memory due to the MAX_RECORDS limit (' +
      MAX_RECORDS +
      '). The records array only contains the most recent ' +
      state.records.length +
      ' events.'
    );
  }
  const data = {
    application: 'Scale Studio',
    exportedAt: new Date().toISOString(),
    connection: {
      port: state.portPath || (state.config ? state.config.port : null),
      baudRate: state.config ? state.config.baudRate : null,
      dataBits: state.config ? state.config.dataBits : null,
      stopBits: state.config ? state.config.stopBits : null,
      parity: state.config ? state.config.parity : null,
      rtscts: state.config ? state.config.rtscts : null,
    },
    statistics: {
      events: state.totalEvents,
      totalBytes: state.totalBytes,
      buffered: state.records.length,
      dropped: state.droppedEvents,
      maxRecords: MAX_RECORDS,
    },
    notes: notes.length > 0 ? notes : undefined,
    records: state.records,
  };
  const filename = 'scale-studio-export-' + Date.now() + '.json';
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.type('application/json').send(JSON.stringify(data, null, 2));
});

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const lastEventId = parseInt(req.headers['last-event-id'] || '0', 10) || 0;

  // Send current stats immediately
  res.write('event: stats\ndata: ' + JSON.stringify(getStats()) + '\n\n');

  // Replay missed records if reconnecting
  if (lastEventId > 0) {
    const missed = state.records.filter((r) => r.id > lastEventId).slice(-1000);
    for (const record of missed) {
      res.write(
        'id: ' + record.id +
        '\nevent: record\ndata: ' +
        JSON.stringify({ record, stats: getStats() }) +
        '\n\n'
      );
    }
  }

  state.sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (e) {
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

// ============================================================
// HTML Page (embedded)
// ============================================================
const HTML_PAGE = String.raw`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Scale Studio — Serial Monitor</title>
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
  html { scrollbar-width: thin; scrollbar-color: #3f3f46 #18181b; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track { background: #18181b; }
  ::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #52525b; }
  .terminal-scroll { scrollbar-width: thin; }
</style>
</head>
<body class="bg-zinc-950 text-zinc-100 font-sans min-h-screen antialiased">

<!-- Header -->
<header class="border-b border-zinc-800 bg-zinc-900/50 sticky top-0 z-20 backdrop-blur">
  <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
    <div class="flex items-center gap-3">
      <div class="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
        <i data-lucide="activity" class="w-5 h-5 text-cyan-400"></i>
      </div>
      <div>
        <h1 class="text-base font-semibold text-zinc-100">Scale Studio</h1>
        <p class="text-xs text-zinc-500">مانیتور سریال و بازرس داده خام</p>
      </div>
    </div>
    <div id="header-status" class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-800 border border-zinc-700 text-xs">
      <span id="status-dot" class="w-2 h-2 rounded-full bg-zinc-500"></span>
      <span id="status-text" class="text-zinc-400">غیرمتصل</span>
    </div>
  </div>
</header>

<main class="max-w-7xl mx-auto p-3 md:p-4 space-y-3 md:space-y-4">

  <!-- Error banner -->
  <div id="error-banner" class="hidden bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-2">
    <i data-lucide="alert-triangle" class="w-4 h-4 text-red-400 mt-0.5 shrink-0"></i>
    <div class="flex-1 min-w-0">
      <div class="text-sm text-red-300 font-medium">خطا</div>
      <div id="error-message" class="text-xs text-red-400/80 mt-0.5 break-all font-mono" dir="ltr"></div>
    </div>
  </div>

  <!-- Settings & Connection Panel -->
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">

    <!-- Port Selection -->
    <div class="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <i data-lucide="usb" class="w-4 h-4 text-zinc-400"></i>
          انتخاب پورت سریال
        </h2>
        <button id="btn-refresh-ports" class="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 px-2 py-1 rounded hover:bg-cyan-500/10 transition-colors">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
          اسکن مجدد
        </button>
      </div>

      <div class="space-y-3">
        <div>
          <label for="port-select" class="block text-xs text-zinc-400 mb-1.5">پورت</label>
          <select id="port-select" class="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed" dir="ltr">
            <option value="">در حال بارگذاری...</option>
          </select>
        </div>

        <div id="port-info" class="text-xs bg-zinc-950/50 border border-zinc-800 rounded-lg p-3">
          <div class="text-zinc-500">پورتی انتخاب نشده است</div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
          <div>
            <label for="baud-rate" class="block text-[11px] text-zinc-400 mb-1">Baud Rate</label>
            <select id="baud-rate" class="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50" dir="ltr">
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
            <label for="data-bits" class="block text-[11px] text-zinc-400 mb-1">Data Bits</label>
            <select id="data-bits" class="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50" dir="ltr">
              <option value="5">5</option>
              <option value="6">6</option>
              <option value="7">7</option>
              <option value="8" selected>8</option>
            </select>
          </div>
          <div>
            <label for="stop-bits" class="block text-[11px] text-zinc-400 mb-1">Stop Bits</label>
            <select id="stop-bits" class="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50" dir="ltr">
              <option value="1" selected>1</option>
              <option value="2">2</option>
            </select>
          </div>
          <div>
            <label for="parity" class="block text-[11px] text-zinc-400 mb-1">Parity</label>
            <select id="parity" class="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50" dir="ltr">
              <option value="none" selected>None</option>
              <option value="even">Even</option>
              <option value="odd">Odd</option>
              <option value="mark">Mark</option>
              <option value="space">Space</option>
            </select>
          </div>
          <div>
            <label for="flow-control" class="block text-[11px] text-zinc-400 mb-1">Flow Control</label>
            <select id="flow-control" class="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50" dir="ltr">
              <option value="none" selected>None</option>
              <option value="rtscts">RTS/CTS</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Connection Actions -->
    <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col">
      <h2 class="text-sm font-semibold text-zinc-200 mb-3 flex items-center gap-2">
        <i data-lucide="plug" class="w-4 h-4 text-zinc-400"></i>
        وضعیت اتصال
      </h2>

      <div class="flex-1 space-y-3">
        <div id="active-connection" class="bg-zinc-950/50 border border-zinc-800 rounded-lg p-3 min-h-[60px]">
          <div class="text-xs text-zinc-500">هیچ اتصالی فعال نیست</div>
        </div>
      </div>

      <button id="btn-connect" class="w-full mt-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed">
        <i data-lucide="plug-zap" class="w-4 h-4"></i>
        <span id="btn-connect-text">اتصال</span>
      </button>
    </div>
  </div>

  <!-- Stats Cards -->
  <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
    <div class="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
      <div class="text-[11px] text-zinc-500">تعداد رویدادها</div>
      <div id="stat-events" class="text-xl font-mono font-semibold text-zinc-100 mt-1">0</div>
    </div>
    <div class="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
      <div class="text-[11px] text-zinc-500">مجموع بایت‌ها</div>
      <div id="stat-bytes" class="text-xl font-mono font-semibold text-zinc-100 mt-1">0</div>
    </div>
    <div class="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
      <div class="text-[11px] text-zinc-500">زمان سپری‌شده</div>
      <div id="stat-elapsed" class="text-xl font-mono font-semibold text-zinc-100 mt-1">—</div>
    </div>
    <div class="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
      <div class="text-[11px] text-zinc-500">آخرین دریافت</div>
      <div id="stat-last" class="text-xs font-mono font-semibold text-zinc-100 mt-1 pt-1">—</div>
    </div>
    <div class="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
      <div class="text-[11px] text-zinc-500">وضعیت دریافت</div>
      <div id="stat-receive-status" class="text-sm font-medium text-zinc-400 mt-1 pt-1">غیرفعال</div>
    </div>
  </div>

  <!-- Terminal -->
  <div class="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col">

    <!-- Terminal Toolbar -->
    <div class="border-b border-zinc-800 px-3 py-2 flex flex-wrap items-center gap-2">
      <div class="flex items-center gap-1.5">
        <i data-lucide="terminal" class="w-4 h-4 text-zinc-400"></i>
        <span class="text-sm font-medium text-zinc-200">ترمینال زنده</span>
      </div>

      <div class="flex-1"></div>

      <!-- View mode -->
      <div class="flex items-center bg-zinc-950 border border-zinc-800 rounded-md p-0.5 text-xs">
        <button data-view="both" class="view-btn px-2.5 py-1 rounded text-zinc-400 hover:text-zinc-200 transition-colors">هر دو</button>
        <button data-view="text" class="view-btn px-2.5 py-1 rounded text-zinc-400 hover:text-zinc-200 transition-colors">متن</button>
        <button data-view="hex" class="view-btn px-2.5 py-1 rounded text-zinc-400 hover:text-zinc-200 transition-colors">HEX</button>
      </div>

      <!-- Controls -->
      <button id="btn-pause" class="px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors flex items-center gap-1.5">
        <i data-lucide="pause" class="w-3.5 h-3.5"></i>
        <span id="btn-pause-text">توقف</span>
      </button>
      <button id="btn-clear" class="px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-800 hover:bg-red-500/20 text-zinc-200 hover:text-red-300 transition-colors flex items-center gap-1.5">
        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        پاک کردن
      </button>
      <button id="btn-export" class="px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-800 hover:bg-cyan-500/20 text-zinc-200 hover:text-cyan-300 transition-colors flex items-center gap-1.5">
        <i data-lucide="download" class="w-3.5 h-3.5"></i>
        خروجی JSON
      </button>
    </div>

    <!-- Terminal body -->
    <div class="relative">
      <div id="terminal" class="terminal-scroll h-[400px] md:h-[500px] overflow-y-auto bg-zinc-950 font-mono text-sm">
        <div id="terminal-empty" class="flex flex-col items-center justify-center h-full text-zinc-600 text-center px-4">
          <i data-lucide="inbox" class="w-10 h-10 mb-3 text-zinc-700"></i>
          <div class="text-sm">هنوز داده‌ای دریافت نشده</div>
          <div class="text-xs text-zinc-700 mt-1">برای شروع، به یک پورت متصل شوید</div>
        </div>
      </div>

      <!-- Scroll to bottom button -->
      <button id="btn-scroll-bottom" class="hidden absolute bottom-4 left-4 px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-medium shadow-lg items-center gap-1.5" style="display: none;">
        <i data-lucide="arrow-down" class="w-3.5 h-3.5"></i>
        جدیدترین
      </button>

      <!-- Paused overlay -->
      <div id="paused-overlay" class="hidden absolute top-3 left-3 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center gap-1.5">
        <i data-lucide="pause" class="w-3.5 h-3.5"></i>
        نمایش متوقف شده — دریافت ادامه دارد
      </div>
    </div>

    <!-- Terminal footer -->
    <div class="border-t border-zinc-800 px-3 py-1.5 flex items-center justify-between text-[11px] text-zinc-500">
      <div id="terminal-info">نمایش 0 از 0 رکورد</div>
      <div id="terminal-limit-info"></div>
    </div>
  </div>

</main>

<script>
(function() {
  'use strict';

  // ============================================================
  // State
  // ============================================================
  var ports = [];
  var currentStats = null;
  var clientRecords = [];
  var paused = false;
  var autoScroll = true;
  var viewMode = 'both';
  var lastReceivedId = 0;
  var renderQueue = [];
  var renderScheduled = false;
  var MAX_DISPLAY = 2000;
  var sse = null;

  // ============================================================
  // DOM refs
  // ============================================================
  var $ = function(id) { return document.getElementById(id); };

  var portSelect = $('port-select');
  var portInfo = $('port-info');
  var activeConnection = $('active-connection');
  var btnConnect = $('btn-connect');
  var btnConnectText = $('btn-connect-text');
  var btnRefresh = $('btn-refresh-ports');
  var btnPause = $('btn-pause');
  var btnPauseText = $('btn-pause-text');
  var btnClear = $('btn-clear');
  var btnExport = $('btn-export');
  var btnScrollBottom = $('btn-scroll-bottom');
  var terminal = $('terminal');
  var terminalEmpty = $('terminal-empty');
  var terminalInfo = $('terminal-info');
  var terminalLimitInfo = $('terminal-limit-info');
  var pausedOverlay = $('paused-overlay');
  var errorBanner = $('error-banner');
  var errorMessage = $('error-message');
  var statusDot = $('status-dot');
  var statusText = $('status-text');

  var statEvents = $('stat-events');
  var statBytes = $('stat-bytes');
  var statElapsed = $('stat-elapsed');
  var statLast = $('stat-last');
  var statReceiveStatus = $('stat-receive-status');

  var baudRate = $('baud-rate');
  var dataBits = $('data-bits');
  var stopBits = $('stop-bits');
  var parity = $('parity');
  var flowControl = $('flow-control');

  var viewButtons = document.querySelectorAll('.view-btn');

  // ============================================================
  // Helpers
  // ============================================================
  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function formatTime(ms) {
    var d = new Date(ms);
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    var s = String(d.getSeconds()).padStart(2, '0');
    var msStr = String(d.getMilliseconds()).padStart(3, '0');
    return h + ':' + m + ':' + s + '.' + msStr;
  }

  function formatDuration(ms) {
    if (ms < 0) ms = 0;
    var totalSec = Math.floor(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (h > 0) return h + 'h ' + m + 'm ' + s + 's';
    if (m > 0) return m + 'm ' + s + 's';
    return s + 's';
  }

  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // Escape non-printable characters for readable display while preserving
  // printable Unicode. Original data is preserved in bytes/hex/rawText.
  function displayText(str) {
    var result = '';
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      var code = str.charCodeAt(i);
      if (code === 0x0a) {
        result += '\n';
      } else if (code === 0x0d) {
        result += '\\r';
      } else if (code === 0x09) {
        result += '\t';
      } else if (code >= 0x20 && code <= 0x7e) {
        result += ch;
      } else if (code >= 0xa0) {
        result += ch;
      } else {
        result += '\\x' + code.toString(16).padStart(2, '0');
      }
    }
    return result;
  }

  function showError(msg) {
    if (!msg) {
      errorBanner.classList.add('hidden');
      return;
    }
    errorMessage.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  // ============================================================
  // Ports
  // ============================================================
  async function refreshPorts() {
    portSelect.disabled = true;
    portSelect.innerHTML = '';
    portSelect.appendChild(createEl('option', '', 'در حال اسکن...'));

    try {
      var res = await fetch('/api/ports');
      var data = await res.json();
      ports = data.ports || [];
      renderPortList();
    } catch (err) {
      ports = [];
      portSelect.innerHTML = '';
      portSelect.appendChild(createEl('option', '', 'خطا در اسکن پورت‌ها'));
      showError('خطا در اسکن پورت‌ها: ' + err.message);
    } finally {
      portSelect.disabled = false;
    }
  }

  function renderPortList() {
    portSelect.innerHTML = '';

    if (!ports || ports.length === 0) {
      portSelect.appendChild(createEl('option', '', 'هیچ پورت سریالی یافت نشد'));
      renderPortInfo();
      return;
    }

    portSelect.appendChild(createEl('option', '', '— انتخاب پورت —'));

    for (var i = 0; i < ports.length; i++) {
      var p = ports[i];
      var label = p.path;
      if (p.manufacturer) {
        label += ' — ' + p.manufacturer;
      }
      var opt = createEl('option', '', label);
      opt.value = p.path;
      portSelect.appendChild(opt);
    }

    renderPortInfo();
  }

  function renderPortInfo() {
    portInfo.innerHTML = '';
    var selectedPath = portSelect.value;
    if (!selectedPath) {
      portInfo.appendChild(createEl('div', 'text-zinc-500', 'پورتی انتخاب نشده است'));
      return;
    }

    var port = null;
    for (var i = 0; i < ports.length; i++) {
      if (ports[i].path === selectedPath) { port = ports[i]; break; }
    }
    if (!port) {
      portInfo.appendChild(createEl('div', 'text-zinc-500', 'اطلاعات پورت در دسترس نیست'));
      return;
    }

    var grid = createEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5');
    function addRow(label, value, ltr) {
      var row = createEl('div', 'flex items-center justify-between gap-2');
      row.appendChild(createEl('span', 'text-zinc-500', label));
      var valEl = createEl('span', 'text-zinc-300 font-mono text-[11px] break-all', value);
      if (ltr) valEl.dir = 'ltr';
      row.appendChild(valEl);
      grid.appendChild(row);
    }

    addRow('مسیر', port.path, true);
    if (port.manufacturer) addRow('سازنده', port.manufacturer, false);
    if (port.vendorId || port.productId) {
      addRow('VID:PID', (port.vendorId || '?') + ':' + (port.productId || '?'), true);
    }
    if (port.serialNumber) addRow('شماره سریال', port.serialNumber, true);

    portInfo.appendChild(grid);
  }

  // ============================================================
  // Stats UI
  // ============================================================
  function updateStatsUI() {
    var s = currentStats;
    if (!s) return;

    statEvents.textContent = formatNumber(s.events || 0);
    statBytes.textContent = formatNumber(s.totalBytes || 0);

    // Header status
    statusDot.className = 'w-2 h-2 rounded-full ';
    statusText.textContent = '';
    if (s.connecting) {
      statusDot.className += 'bg-amber-400 animate-pulse';
      statusText.textContent = 'در حال اتصال...';
      statusText.className = 'text-amber-300';
    } else if (s.connected) {
      statusDot.className += 'bg-emerald-400';
      statusText.textContent = 'متصل';
      statusText.className = 'text-emerald-300';
    } else {
      statusDot.className += 'bg-zinc-500';
      statusText.textContent = 'غیرمتصل';
      statusText.className = 'text-zinc-400';
    }

    // Receive status
    if (s.connected) {
      if (s.lastDataAt) {
        statReceiveStatus.textContent = 'در حال دریافت';
        statReceiveStatus.className = 'text-sm font-medium text-emerald-400 mt-1 pt-1';
      } else {
        statReceiveStatus.textContent = 'منتظر داده...';
        statReceiveStatus.className = 'text-sm font-medium text-amber-400 mt-1 pt-1';
      }
    } else {
      statReceiveStatus.textContent = 'غیرفعال';
      statReceiveStatus.className = 'text-sm font-medium text-zinc-500 mt-1 pt-1';
    }

    // Last data time
    if (s.lastDataAt) {
      statLast.textContent = formatTime(new Date(s.lastDataAt).getTime());
      statLast.dir = 'ltr';
    } else {
      statLast.textContent = '—';
    }

    // Active connection panel
    activeConnection.innerHTML = '';
    if (s.connected && s.port) {
      var cfg = s.config || {};
      var info = createEl('div', 'space-y-1');
      var row1 = createEl('div', 'flex items-center gap-2');
      row1.appendChild(createEl('span', 'w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0'));
      var pathEl = createEl('span', 'text-xs font-mono text-zinc-200 break-all', s.port);
      pathEl.dir = 'ltr';
      row1.appendChild(pathEl);
      info.appendChild(row1);

      var cfgStr = (cfg.baudRate || '?') + ' ' + (cfg.dataBits || '?') + 'N' + (cfg.stopBits || '?');
      if (cfg.rtscts) cfgStr += ' RTS/CTS';
      var cfgEl = createEl('div', 'text-[11px] text-zinc-500 font-mono', cfgStr);
      cfgEl.dir = 'ltr';
      info.appendChild(cfgEl);
      activeConnection.appendChild(info);
    } else if (s.connecting) {
      activeConnection.appendChild(createEl('div', 'text-xs text-amber-400', 'در حال باز کردن پورت...'));
    } else {
      activeConnection.appendChild(createEl('div', 'text-xs text-zinc-500', 'هیچ اتصالی فعال نیست'));
    }

    // Connect button state
    if (s.connecting) {
      btnConnect.disabled = true;
      btnConnect.className = 'w-full mt-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 bg-zinc-700 text-zinc-400 cursor-not-allowed';
      btnConnectText.textContent = 'در حال اتصال...';
    } else if (s.connected) {
      btnConnect.disabled = false;
      btnConnect.className = 'w-full mt-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 bg-red-500/90 hover:bg-red-500 text-white';
      btnConnectText.textContent = 'قطع اتصال';
    } else {
      btnConnect.disabled = !portSelect.value;
      btnConnect.className = 'w-full mt-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 ' +
        (portSelect.value ? 'bg-cyan-500 hover:bg-cyan-400 text-zinc-950' : 'bg-zinc-700 text-zinc-500 cursor-not-allowed');
      btnConnectText.textContent = 'اتصال';
    }

    // Settings disabled while connected/connecting
    var settingsDisabled = s.connected || s.connecting;
    baudRate.disabled = settingsDisabled;
    dataBits.disabled = settingsDisabled;
    stopBits.disabled = settingsDisabled;
    parity.disabled = settingsDisabled;
    flowControl.disabled = settingsDisabled;
    portSelect.disabled = settingsDisabled || ports.length === 0;
    btnRefresh.disabled = settingsDisabled;

    // Last error
    if (s.lastError) {
      showError(s.lastError);
    }

    // Memory limit info
    if (s.dropped > 0) {
      terminalLimitInfo.textContent = 'حذف‌شده از حافظه: ' + formatNumber(s.dropped) + ' رویداد (محدودیت ' + formatNumber(s.maxRecords) + ')';
      terminalLimitInfo.className = 'text-amber-400';
    } else {
      terminalLimitInfo.textContent = 'محدودیت حافظه: ' + formatNumber(s.maxRecords) + ' رویداد';
      terminalLimitInfo.className = '';
    }
  }

  // ============================================================
  // Record Rendering
  // ============================================================
  function renderRecord(record) {
    var container = createEl('div', 'record border-b border-zinc-800/60 py-2 px-3 hover:bg-zinc-900/40 transition-colors');

    // Header
    var header = createEl('div', 'flex items-center gap-2 text-[11px] text-zinc-500 font-mono flex-wrap');
    var idEl = createEl('span', 'text-cyan-400 font-medium', '#' + String(record.id).padStart(4, '0'));
    header.appendChild(idEl);
    header.appendChild(createEl('span', '', formatTime(record.timestampMs)));
    header.appendChild(createEl('span', '', '·'));
    header.appendChild(createEl('span', '', record.byteLength + 'B'));
    header.dir = 'ltr';
    container.appendChild(header);

    // Text view
    if (viewMode === 'both' || viewMode === 'text') {
      var textEl = createEl('div', 'mt-1 font-mono text-[13px] text-zinc-200 whitespace-pre-wrap break-all leading-relaxed', displayText(record.rawText));
      textEl.dir = 'ltr';
      container.appendChild(textEl);
    }

    // Hex view
    if (viewMode === 'both' || viewMode === 'hex') {
      var hexEl = createEl('div', 'mt-1 font-mono text-[11px] text-zinc-400 break-all leading-relaxed', record.hex);
      hexEl.dir = 'ltr';
      container.appendChild(hexEl);
    }


// Multiple Encoding Decoder
if (record.decodings) {
    var decodeDetails = createEl(
        'details',
        'mt-2 text-[11px] text-zinc-500'
    );

    decodeDetails.open = true;

    decodeDetails.appendChild(
        createEl(
            'summary',
            'cursor-pointer hover:text-cyan-300 select-none',
            'خروجی Encodingهای مختلف'
        )
    );

    var decodeList = createEl('div', 'mt-2 space-y-2');

    var decodeLabels = [
        ['utf8', 'UTF-8'],
        ['windows1256', 'Windows-1256'],
        ['windows1252', 'Windows-1252'],
        ['utf16le', 'UTF-16 LE'],
        ['utf16be', 'UTF-16 BE'],
        ['ascii', 'ASCII'],
    ];

    for (var d = 0; d < decodeLabels.length; d++) {
        var key = decodeLabels[d][0];
        var label = decodeLabels[d][1];

        var decodeRow = createEl(
            'div',
            'rounded-md bg-zinc-950/70 border border-zinc-800 p-2'
        );

        decodeRow.appendChild(
            createEl('div', 'text-cyan-400 mb-1', label)
        );

        var decodedValue = record.decodings[key] || '';

        var decodedText = createEl(
            'div',
            'font-mono text-zinc-200 whitespace-pre-wrap break-all leading-relaxed',
            displayText(decodedValue)
        );

        decodedText.dir = 'ltr';

        decodeRow.appendChild(decodedText);
        decodeList.appendChild(decodeRow);
    }

    decodeDetails.appendChild(decodeList);
    container.appendChild(decodeDetails);
}



    // Bytes array (collapsible)
    var details = createEl('details', 'mt-1 text-[11px] text-zinc-500');
    var summary = createEl('summary', 'cursor-pointer hover:text-zinc-300 select-none', 'آرایه بایت‌ها (' + record.byteLength + ')');
    summary.dir = 'ltr';
    details.appendChild(summary);
    var bytesEl = createEl('div', 'font-mono text-[11px] text-zinc-400 mt-1 break-all', '[' + record.bytes.join(', ') + ']');
    bytesEl.dir = 'ltr';
    details.appendChild(bytesEl);
    container.appendChild(details);

    return container;
  }

  function scheduleRender() {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(function() {
      renderScheduled = false;
      flushRenderQueue();
    });
  }

  function flushRenderQueue() {
    if (renderQueue.length === 0) return;

    if (terminalEmpty && terminalEmpty.parentNode === terminal) {
      terminal.removeChild(terminalEmpty);
      terminalEmpty = null;
    }

    var frag = document.createDocumentFragment();
    var batch = renderQueue.splice(0, 100);
    for (var i = 0; i < batch.length; i++) {
      frag.appendChild(renderRecord(batch[i]));
    }
    terminal.appendChild(frag);

    // Cap DOM nodes
    while (terminal.childElementCount > MAX_DISPLAY) {
      terminal.removeChild(terminal.firstElementChild);
    }

    if (autoScroll) {
      terminal.scrollTop = terminal.scrollHeight;
    }

    updateTerminalInfo();

    if (renderQueue.length > 0) {
      scheduleRender();
    }
  }

  function updateTerminalInfo() {
    var displayed = terminal.querySelectorAll('.record').length;
    terminalInfo.textContent = 'نمایش ' + formatNumber(displayed) + ' از ' + formatNumber(clientRecords.length) + ' رکورد';
  }

  function renderAllRecords() {
    // Clear terminal
    terminal.innerHTML = '';
    if (clientRecords.length === 0) {
      terminalEmpty = document.createElement('div');
      terminalEmpty.id = 'terminal-empty';
      terminalEmpty.className = 'flex flex-col items-center justify-center h-full text-zinc-600 text-center px-4';
      terminalEmpty.innerHTML = '<i data-lucide="inbox" class="w-10 h-10 mb-3 text-zinc-700"></i><div class="text-sm">هنوز داده‌ای دریافت نشده</div><div class="text-xs text-zinc-700 mt-1">برای شروع، به یک پورت متصل شوید</div>';
      terminal.appendChild(terminalEmpty);
      if (window.lucide) window.lucide.createIcons();
      updateTerminalInfo();
      return;
    }

    var frag = document.createDocumentFragment();
    var start = Math.max(0, clientRecords.length - MAX_DISPLAY);
    for (var i = start; i < clientRecords.length; i++) {
      frag.appendChild(renderRecord(clientRecords[i]));
    }
    terminal.appendChild(frag);

    if (autoScroll) {
      terminal.scrollTop = terminal.scrollHeight;
    }
    updateTerminalInfo();
  }

  // ============================================================
  // Record Processing
  // ============================================================
  function processRecord(record) {
    if (record.id > lastReceivedId) lastReceivedId = record.id;

    clientRecords.push(record);
    if (clientRecords.length > MAX_DISPLAY) {
      clientRecords.shift();
    }

    if (!paused) {
      renderQueue.push(record);
      scheduleRender();
    }
  }

  // ============================================================
  // SSE
  // ============================================================
  function connectSSE() {
    if (sse) {
      try { sse.close(); } catch (e) {}
    }
    sse = new EventSource('/api/stream');

    sse.addEventListener('stats', function(e) {
      try {
        currentStats = JSON.parse(e.data);
        updateStatsUI();
      } catch (err) { /* ignore */ }
    });

    sse.addEventListener('record', function(e) {
      try {
        var data = JSON.parse(e.data);
        currentStats = data.stats;
        updateStatsUI();
        processRecord(data.record);
      } catch (err) { /* ignore */ }
    });

    sse.onerror = function() {
      // EventSource will auto-reconnect
    };
  }

  // ============================================================
  // Actions
  // ============================================================
  async function handleConnectClick() {
    if (!currentStats) return;

    if (currentStats.connected) {
      // Disconnect
      try {
        btnConnect.disabled = true;
        var res = await fetch('/api/disconnect', { method: 'POST' });
        var data = await res.json();
        if (data.stats) {
          currentStats = data.stats;
          updateStatsUI();
        }
      } catch (err) {
        showError('خطا در قطع اتصال: ' + err.message);
        btnConnect.disabled = false;
      }
      return;
    }

    // Connect
    var path = portSelect.value;
    if (!path) {
      showError('لطفاً ابتدا یک پورت انتخاب کنید');
      return;
    }

    showError(null);
    try {
      btnConnect.disabled = true;
      btnConnectText.textContent = 'در حال اتصال...';

      var body = {
        path: path,
        baudRate: parseInt(baudRate.value, 10),
        dataBits: parseInt(dataBits.value, 10),
        stopBits: parseInt(stopBits.value, 10),
        parity: parity.value,
        rtscts: flowControl.value === 'rtscts',
      };

      var res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      var data = await res.json();
      if (!res.ok) {
        showError(data.error || 'خطا در اتصال');
      }
      if (data.stats) {
        currentStats = data.stats;
        updateStatsUI();
      }
    } catch (err) {
      showError('خطا در اتصال: ' + err.message);
    } finally {
      if (currentStats && !currentStats.connected && !currentStats.connecting) {
        updateStatsUI();
      }
    }
  }

  async function handleClear() {
    if (!confirm('آیا از پاک کردن خروجی و آمار مطمئن هستید؟')) return;
    try {
      var res = await fetch('/api/clear', { method: 'POST' });
      var data = await res.json();
      if (data.stats) {
        currentStats = data.stats;
      }
      clientRecords = [];
      lastReceivedId = 0;
      renderQueue = [];
      renderAllRecords();
      updateStatsUI();
    } catch (err) {
      showError('خطا در پاک کردن: ' + err.message);
    }
  }

  async function handleExport() {
    try {
      btnExport.disabled = true;
      var res = await fetch('/api/export');
      if (!res.ok) throw new Error('Export failed');
      var blob = await res.blob();
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'scale-studio-export-' + Date.now() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
    } catch (err) {
      showError('خطا در خروجی گرفتن: ' + err.message);
    } finally {
      btnExport.disabled = false;
    }
  }

  function handlePauseToggle() {
    paused = !paused;
    if (paused) {
      btnPauseText.textContent = 'ادامه';
      btnPause.innerHTML = '<i data-lucide="play" class="w-3.5 h-3.5"></i><span id="btn-pause-text">ادامه</span>';
      btnPauseText = document.getElementById('btn-pause-text');
      pausedOverlay.classList.remove('hidden');
      pausedOverlay.style.display = 'flex';
    } else {
      btnPauseText.textContent = 'توقف';
      btnPause.innerHTML = '<i data-lucide="pause" class="w-3.5 h-3.5"></i><span id="btn-pause-text">توقف</span>';
      btnPauseText = document.getElementById('btn-pause-text');
      pausedOverlay.classList.add('hidden');
      pausedOverlay.style.display = 'none';
      // Re-render current records
      renderAllRecords();
    }
    if (window.lucide) window.lucide.createIcons();
  }

  function setViewMode(mode) {
    viewMode = mode;
    for (var i = 0; i < viewButtons.length; i++) {
      var b = viewButtons[i];
      if (b.dataset.view === mode) {
        b.classList.add('bg-zinc-800', 'text-zinc-100');
        b.classList.remove('text-zinc-400');
      } else {
        b.classList.remove('bg-zinc-800', 'text-zinc-100');
        b.classList.add('text-zinc-400');
      }
    }
    // Re-render
    if (clientRecords.length > 0) {
      renderAllRecords();
    }
  }

  // ============================================================
  // Event Listeners
  // ============================================================
  portSelect.addEventListener('change', function() {
    renderPortInfo();
    updateStatsUI();
  });

  btnRefresh.addEventListener('click', function() {
    refreshPorts();
  });

  btnConnect.addEventListener('click', handleConnectClick);
  btnClear.addEventListener('click', handleClear);
  btnExport.addEventListener('click', handleExport);
  btnPause.addEventListener('click', handlePauseToggle);

  for (var i = 0; i < viewButtons.length; i++) {
    (function(btn) {
      btn.addEventListener('click', function() {
        setViewMode(btn.dataset.view);
      });
    })(viewButtons[i]);
  }

  terminal.addEventListener('scroll', function() {
    var isAtBottom = terminal.scrollHeight - terminal.scrollTop - terminal.clientHeight < 50;
    autoScroll = isAtBottom;
    if (isAtBottom) {
      btnScrollBottom.style.display = 'none';
    } else {
      btnScrollBottom.style.display = 'flex';
    }
  });

  btnScrollBottom.addEventListener('click', function() {
    autoScroll = true;
    terminal.scrollTop = terminal.scrollHeight;
    btnScrollBottom.style.display = 'none';
  });

  // Elapsed time updater
  setInterval(function() {
    if (currentStats && currentStats.connectedAt) {
      var elapsed = Date.now() - new Date(currentStats.connectedAt).getTime();
      statElapsed.textContent = formatDuration(elapsed);
      statElapsed.dir = 'ltr';
    } else {
      statElapsed.textContent = '—';
    }

    // Update receive status based on last data age
    if (currentStats && currentStats.connected && currentStats.lastDataAt) {
      var age = Date.now() - new Date(currentStats.lastDataAt).getTime();
      if (age > 5000) {
        statReceiveStatus.textContent = 'سکوت (' + Math.floor(age / 1000) + ' ثانیه)';
        statReceiveStatus.className = 'text-sm font-medium text-zinc-400 mt-1 pt-1';
      }
    }
  }, 1000);

  // ============================================================
  // Init
  // ============================================================
  async function init() {
    // Set default view mode button
    setViewMode('both');

    // Load initial data
    await refreshPorts();

    // Load recent records
    try {
      var res = await fetch('/api/records?limit=500');
      var data = await res.json();
      if (data.stats) {
        currentStats = data.stats;
        updateStatsUI();
      }
      if (data.records && data.records.length > 0) {
        for (var i = 0; i < data.records.length; i++) {
          var r = data.records[i];
          clientRecords.push(r);
          if (r.id > lastReceivedId) lastReceivedId = r.id;
        }
        renderAllRecords();
      }
    } catch (err) {
      // ignore
    }

    // Connect SSE
    connectSSE();

    // Icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
</script>
</body>
</html>`;

// ============================================================
// Start Server
// ============================================================
const server = http.createServer(app);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('');
    console.error('Error: Port ' + PORT + ' is already in use.');
    console.error('Another instance of Scale Studio may be running.');
    console.error('Stop it or edit the PORT constant in scripts/scale-studio.mjs.');
    console.error('');
    process.exit(1);
  }
  console.error('Server error:', err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Scale Studio');
  console.log('  Serial Port Monitor & Raw Data Inspector');
  console.log('');
  console.log('  → http://' + HOST + ':' + PORT);
  console.log('  Press Ctrl+C to stop');
  console.log('');
});

// Graceful shutdown
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nShutting down...');
  try {
    await disconnectPort();
  } catch (e) { /* ignore */ }
  for (const client of state.sseClients) {
    try { client.end(); } catch (e) { /* ignore */ }
  }
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 1500);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);