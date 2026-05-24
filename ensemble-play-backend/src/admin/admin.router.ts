import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import type Room from "../models/Room.js";
import { roomRepository } from "../repositories/room.repository.js";
import { config } from "../config.js";

const adminRouter = Router();

adminRouter.use((_: Request, res: Response, next: NextFunction) => {
  if (!config.adminToken) {
    res.status(503).json({ error: "Admin panel not configured: ADMIN_TOKEN is not set" });
    return;
  }

  const auth = _.headers.authorization ?? "";
  if (!auth.startsWith("Basic ")) {
    res.setHeader("WWW-Authenticate", 'Basic realm="EnsemblePlay Admin"');
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const credentials = Buffer.from(auth.slice("Basic ".length), "base64").toString("utf-8");
  const password = credentials.split(":").slice(1).join(":");

  if (password !== config.adminToken) {
    res.setHeader("WWW-Authenticate", 'Basic realm="EnsemblePlay Admin"');
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
});

const toRoomSummary = (room: Room) => ({
  roomId: room.getRoomId(),
  expiresAt: room.getExpiresAt(),
  host: {
    socketId: room.getHost().getSocketId(),
    displayName: room.getHost().getDisplayName(),
    joinedAt: room.getHost().getJoinedAt(),
  },
  viewers: room.getViewersList().map((v) => ({
    socketId: v.getSocketId(),
    displayName: v.getDisplayName(),
    joinedAt: v.getJoinedAt(),
    isReady: v.getIsReady(),
  })),
  playback: {
    remoteURL: room.getPlaybackInfo().getRemoteURL(),
    isPlaying: room.getPlaybackInfo().getIsPlaying(),
    currentTime: room.getPlaybackInfo().getCurrentTime(),
    lastSynced: room.getPlaybackInfo().getLastSynced(),
  },
});

adminRouter.get("/rooms", (_: Request, res: Response) => {
  const rooms = roomRepository.getAll().map(toRoomSummary);
  const totalViewers = rooms.reduce((sum, r) => sum + r.viewers.length, 0);
  res.json({ totalRooms: rooms.length, totalViewers, rooms });
});

adminRouter.get("/", (_: Request, res: Response) => {
  res.setHeader("Content-Type", "text/html");
  res.send(adminHTML());
});

function adminHTML(): string {
  return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EnsemblePlay Admin</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #0f1117;
      color: #e2e8f0;
      min-height: 100vh;
      padding: 24px;
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 32px;
      padding-bottom: 16px;
      border-bottom: 1px solid #1e2535;
    }

    header h1 { font-size: 1.25rem; font-weight: 600; color: #f8fafc; }
    header h1 span { color: #6366f1; }

    #refresh-status {
      font-size: 0.8rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: #22c55e;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }

    .stats {
      display: flex;
      gap: 16px;
      margin-bottom: 32px;
    }

    .stat-card {
      background: #1e2535;
      border: 1px solid #2d3748;
      border-radius: 10px;
      padding: 20px 28px;
      min-width: 160px;
    }

    .stat-card .label { font-size: 0.75rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px; }
    .stat-card .value { font-size: 2rem; font-weight: 700; color: #f8fafc; }

    #rooms-container { display: flex; flex-direction: column; gap: 20px; }

    .empty {
      text-align: center;
      padding: 60px 0;
      color: #64748b;
      font-size: 0.95rem;
    }

    .room-card {
      background: #1e2535;
      border: 1px solid #2d3748;
      border-radius: 10px;
      overflow: hidden;
    }

    .room-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      background: #16202f;
      border-bottom: 1px solid #2d3748;
      flex-wrap: wrap;
      gap: 12px;
    }

    .room-id { font-family: monospace; font-size: 1.05rem; font-weight: 600; color: #6366f1; }

    .room-meta { display: flex; gap: 16px; align-items: center; font-size: 0.8rem; color: #94a3b8; }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 500;
    }

    .badge-playing { background: #14532d; color: #4ade80; }
    .badge-paused  { background: #1e293b; color: #94a3b8; }
    .badge-no-src  { background: #1e293b; color: #475569; }

    .room-body { padding: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

    @media (max-width: 700px) { .room-body { grid-template-columns: 1fr; } }

    .section-title {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 12px;
    }

    .info-row { display: flex; gap: 8px; margin-bottom: 8px; font-size: 0.85rem; }
    .info-row .key { color: #64748b; min-width: 90px; }
    .info-row .val { color: #e2e8f0; font-family: monospace; word-break: break-all; }

    table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    th { text-align: left; color: #64748b; font-weight: 500; padding: 0 8px 8px 0; }
    td { padding: 6px 8px 6px 0; border-top: 1px solid #2d3748; color: #cbd5e1; vertical-align: middle; }
    td:first-child { font-family: monospace; color: #94a3b8; }

    .ready-badge {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.7rem;
    }
    .ready-yes { background: #14532d; color: #4ade80; }
    .ready-no  { background: #1e293b; color: #475569; }

    .error-banner {
      background: #450a0a;
      border: 1px solid #7f1d1d;
      color: #fca5a5;
      padding: 14px 20px;
      border-radius: 8px;
      margin-bottom: 24px;
      font-size: 0.875rem;
    }
  </style>
</head>
<body>
  <header>
    <h1><span>EnsemblePlay</span> Admin</h1>
    <div id="refresh-status"><div class="dot"></div><span>Refreshing in <b id="countdown">5</b>s</span></div>
  </header>

  <div id="error-container"></div>

  <div class="stats">
    <div class="stat-card">
      <div class="label">Active Rooms</div>
      <div class="value" id="total-rooms">—</div>
    </div>
    <div class="stat-card">
      <div class="label">Total Viewers</div>
      <div class="value" id="total-viewers">—</div>
    </div>
  </div>

  <div id="rooms-container"><div class="empty">Loading…</div></div>

  <script>
    let countdown = 5;
    const countdownEl = document.getElementById('countdown');
    const roomsEl = document.getElementById('rooms-container');
    const errorEl = document.getElementById('error-container');

    function fmt(seconds) {
      const m = Math.floor(seconds / 60).toString().padStart(2, '0');
      const s = Math.floor(seconds % 60).toString().padStart(2, '0');
      return m + ':' + s;
    }

    function playbackBadge(pb) {
      if (!pb.remoteURL) return '<span class="badge badge-no-src">No source</span>';
      if (pb.isPlaying) return '<span class="badge badge-playing">▶ Playing at ' + fmt(pb.currentTime) + '</span>';
      return '<span class="badge badge-paused">⏸ Paused at ' + fmt(pb.currentTime) + '</span>';
    }

    function renderRoom(room) {
      const viewerRows = room.viewers.map(v =>
        '<tr>' +
        '<td>' + esc(v.socketId) + '</td>' +
        '<td>' + esc(v.displayName) + '</td>' +
        '<td>' + new Date(v.joinedAt).toLocaleTimeString() + '</td>' +
        '<td><span class="ready-badge ' + (v.isReady ? 'ready-yes' : 'ready-no') + '">' + (v.isReady ? 'Ready' : 'Not ready') + '</span></td>' +
        '</tr>'
      ).join('');

      return \`
        <div class="room-card">
          <div class="room-header">
            <span class="room-id">\${esc(room.roomId)}</span>
            <div class="room-meta">
              \${playbackBadge(room.playback)}
              <span>Expires \${new Date(room.expiresAt).toLocaleTimeString()}</span>
            </div>
          </div>
          <div class="room-body">
            <div>
              <div class="section-title">Host</div>
              <div class="info-row"><span class="key">Name</span><span class="val">\${esc(room.host.displayName)}</span></div>
              <div class="info-row"><span class="key">Socket</span><span class="val">\${esc(room.host.socketId)}</span></div>
              <div class="info-row"><span class="key">Joined</span><span class="val">\${new Date(room.host.joinedAt).toLocaleTimeString()}</span></div>
              <br/>
              <div class="section-title">Playback</div>
              <div class="info-row"><span class="key">Source</span><span class="val">\${room.playback.remoteURL ? esc(room.playback.remoteURL) : '—'}</span></div>
              <div class="info-row"><span class="key">Last synced</span><span class="val">\${room.playback.lastSynced ? new Date(room.playback.lastSynced).toLocaleTimeString() : '—'}</span></div>
            </div>
            <div>
              <div class="section-title">Viewers (\${room.viewers.length})</div>
              \${room.viewers.length === 0
                ? '<span style="color:#475569;font-size:.85rem">No viewers yet</span>'
                : '<table><thead><tr><th>Socket</th><th>Name</th><th>Joined</th><th>Status</th></tr></thead><tbody>' + viewerRows + '</tbody></table>'
              }
            </div>
          </div>
        </div>
      \`;
    }

    function esc(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    async function fetchRooms() {
      try {
        const res = await fetch('/admin/rooms');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        errorEl.innerHTML = '';
        document.getElementById('total-rooms').textContent = data.totalRooms;
        document.getElementById('total-viewers').textContent = data.totalViewers;
        roomsEl.innerHTML = data.rooms.length === 0
          ? '<div class="empty">No active rooms</div>'
          : data.rooms.map(renderRoom).join('');
      } catch (e) {
        errorEl.innerHTML = '<div class="error-banner">Failed to fetch room data: ' + esc(e.message) + '</div>';
      }
    }

    fetchRooms();

    setInterval(() => {
      countdown--;
      if (countdown <= 0) {
        countdown = 5;
        fetchRooms();
      }
      countdownEl.textContent = countdown;
    }, 1000);
  </script>
</body>
</html>`;
}

export default adminRouter;
