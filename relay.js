// server/relay.js — Anime Academy internet relay (matchmaking by room code).
//
// Two players (desktop or web) each open a WebSocket to this server. One creates
// a room (gets a 4-char code), the other joins with that code; the relay pairs
// them and forwards every game message between the two. No game logic lives here
// — it's a dumb, stateless-per-room forwarder, so it's tiny and cheap to host.
//
// Deploy on any free Node host (Render / Railway / Fly.io / Glitch). The host
// must provide a public wss:// URL. Then point the game at it:
//   localStorage.setItem('aa_relay_url', 'wss://YOUR-RELAY-HOST')
// (or set window.AA_RELAY_URL, or DEFAULT_RELAY_URL in src/game/network.js).
//
// Run locally:  npm install && npm start   (listens on PORT env or 7788)

const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 7788;

// Attach the WebSocket server to a plain HTTP server (instead of binding ws to
// the port directly). Render/Railway/Fly detect the open port and run an HTTP
// health check against `/`; a bare ws server answers no HTTP, which can make the
// host mark the service unhealthy. Here GET / (and /healthz) return 200, so the
// platform sees a live service and a browser hitting the https URL gets a
// friendly note instead of a connection error. WebSocket upgrades still work.
const httpServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Anime Academy relay OK — connect via WebSocket (wss).\n');
});
const wss = new WebSocketServer({ server: httpServer });

// code -> { host: ws, guest: ws|null }
const rooms = new Map();

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous 0/O/1/I
function genCode() {
  let c;
  do {
    c = Array.from({ length: 4 }, () =>
      CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
  } while (rooms.has(c));
  return c;
}

function send(ws, obj) {
  try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); } catch (_) {}
}

wss.on('connection', (ws) => {
  ws._code = null;
  ws._role = null;

  ws.on('message', (data) => {
    let m;
    try { m = JSON.parse(data.toString()); } catch (_) { return; }

    if (m.t === 'create') {
      // Leaving any previous room first (a client should only host one).
      const code = genCode();
      rooms.set(code, { host: ws, guest: null });
      ws._code = code;
      ws._role = 'host';
      send(ws, { t: 'created', code });

    } else if (m.t === 'join') {
      const code = String(m.code || '').toUpperCase();
      const room = rooms.get(code);
      if (!room) { send(ws, { t: 'error', reason: 'not_found' }); return; }
      if (room.guest) { send(ws, { t: 'error', reason: 'full' }); return; }
      room.guest = ws;
      ws._code = code;
      ws._role = 'guest';
      send(room.host, { t: 'paired', role: 'host' });
      send(ws, { t: 'paired', role: 'guest' });

    } else if (m.t === 'msg') {
      const room = rooms.get(ws._code);
      if (!room) return;
      const peer = ws._role === 'host' ? room.guest : room.host;
      send(peer, { t: 'msg', d: m.d });
    }
  });

  ws.on('close', () => {
    const room = rooms.get(ws._code);
    if (!room) return;
    const peer = ws._role === 'host' ? room.guest : room.host;
    send(peer, { t: 'peer-left' });
    rooms.delete(ws._code); // tear down the room when either side leaves
  });

  ws.on('error', () => { /* close handler cleans up */ });
});

httpServer.listen(PORT, () => {
  console.log(`[relay] Anime Academy relay listening on port ${PORT}`);
});
