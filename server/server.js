// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fetch = require('node-fetch');
const Papa = require('papaparse');
const cors = require('cors');


const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
cors: { origin: '*' },
});


// CONFIG
const PORT = process.env.PORT || 4000;
const SHEET_URL = process.env.SHEET_URL ||
'https://docs.google.com/spreadsheets/d/e/2PACX-1vQAntt1Pgd9zqlGkf29HzQHObqiX9lSvoYC3dpaUIEpIvsI5Mn9XzX425N_UEl9IxhIU4yASzoUZNqO/pub?output=csv';
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS) || 3000;


let lastJson = null;


async function fetchSheet() {
try {
const resp = await fetch(SHEET_URL, { cache: 'no-store' });
if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
const text = await resp.text();
const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
// sanitize rows: trim strings
const rows = parsed.data.map(r => {
const obj = {};
Object.keys(r).forEach(k => {
const v = r[k];
obj[k.trim()] = typeof v === 'string' ? v.trim() : v;
});
return obj;
});
return rows;
} catch (err) {
console.error('fetchSheet error:', err.message);
return null;
}
}


async function pollLoop() {
const rows = await fetchSheet();
if (!rows) return;
const j = JSON.stringify(rows);
if (lastJson === null) {
// first load, emit full data
lastJson = j;
io.emit('sheet_update', { rows });
console.log('Emitted initial sheet_update — rows:', rows.length);
return;
}
if (lastJson !== j) {
// compute simple diffs counts (added/removed/updated)
const prev = JSON.parse(lastJson);
const prevSet = new Set(prev.map(r => JSON.stringify(r)));
const newSet = new Set(rows.map(r => JSON.stringify(r)));
let added = 0, removed = 0;
rows.forEach(r => { if (!prevSet.has(JSON.stringify(r))) added++; });
prev.forEach(r => { if (!newSet.has(JSON.stringify(r))) removed++; });


lastJson = j;
io.emit('sheet_update', { rows, diff: { added, removed } });
console.log(`Sheet changed — added:${added} removed:${removed} — emitted sheet_update`);
}
}


// Start polling
setInterval(pollLoop, POLL_INTERVAL_MS);
;