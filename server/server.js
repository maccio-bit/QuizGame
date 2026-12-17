// server/server.js
// Servidor HTTP estático + WebSocket en el mismo puerto para Quiz Wheel (Modo 1 y Modo 2).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { RoomManager } from './roomManager.js';
import { RoomEngine } from './roomEngine.js';
import { CONFIG } from '../js/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
};

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const iface of Object.values(nets)) {
    for (const alias of iface || []) {
      if (alias.family === 'IPv4' && !alias.internal) {
        return alias.address;
      }
    }
  }
  return 'localhost';
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/host-info') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ lanIp: getLanIp(), port: PORT }));
    return;
  }

  let filePath = path.join(ROOT_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
});

const wss = new WebSocketServer({ server });
const roomManager = new RoomManager();

function send(ws, data) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

wss.on('connection', (ws) => {
  ws.meta = { roomCode: null, role: null, playerId: null };

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    switch (msg.type) {
      case 'create_room': {
        const mode = msg.mode === 'shared' ? 'shared' : 'phones';
        const room = roomManager.createRoom({ mode, hostWs: ws, settings: msg.settings || {} });
        room.engine = new RoomEngine(room);

        if (mode === 'shared' && Array.isArray(msg.settings?.playerNames)) {
          room.players = msg.settings.playerNames.map((p, idx) => ({
            id: `p_${idx}`,
            name: String(p.name || `Jugador ${idx + 1}`).trim(),
            avatar: p.avatar || CONFIG.PLAYER_AVATARS[idx % CONFIG.PLAYER_AVATARS.length],
            color: p.color || CONFIG.PLAYER_COLORS[idx % CONFIG.PLAYER_COLORS.length],
            connected: true,
          }));
        }

        ws.meta = { roomCode: room.code, role: 'host', playerId: null };
        send(ws, {
          type: 'room_created',
          roomCode: room.code,
          hostToken: room.hostToken,
          mode: room.mode,
        });
        room.engine.broadcastState();
        break;
      }

      case 'join_room': {
        const room = roomManager.getRoom(msg.roomCode);
        if (!room) {
          send(ws, { type: 'error', message: 'Sala no encontrada o expirada.' });
          return;
        }

        if (room.mode === 'shared') {
          room.controllerWs = ws;
          ws.meta = { roomCode: room.code, role: 'controller', playerId: null };
          send(ws, {
            type: 'joined_room',
            role: 'controller',
            roomCode: room.code,
            token: room.controllerToken,
          });
          room.engine.broadcastState();
          return;
        }

        // Modo 1: phones
        if (room.engine.phase !== 'LOBBY') {
          send(ws, { type: 'error', message: 'La partida ya comenzó.' });
          return;
        }
        if (room.players.length >= 8) {
          send(ws, { type: 'error', message: 'La sala está llena.' });
          return;
        }

        const idx = room.players.length;
        const player = {
          id: `p_${idx}`,
          name: String(msg.name || `Jugador ${idx + 1}`).trim().slice(0, 16),
          avatar: msg.avatar || CONFIG.PLAYER_AVATARS[idx % CONFIG.PLAYER_AVATARS.length],
          color: msg.color || CONFIG.PLAYER_COLORS[idx % CONFIG.PLAYER_COLORS.length],
          token: roomManager.generateToken(),
          ws,
          connected: true,
        };
        room.players.push(player);
        ws.meta = { roomCode: room.code, role: 'player', playerId: player.id };

        send(ws, {
          type: 'joined_room',
          role: 'player',
          roomCode: room.code,
          playerId: player.id,
          token: player.token,
        });
        room.engine.broadcastState();
        break;
      }

      case 'reconnect': {
        const room = roomManager.getRoom(msg.roomCode);
        if (!room) {
          send(ws, { type: 'error', message: 'La sala ya no existe.' });
          return;
        }
        if (msg.role === 'host' && msg.token === room.hostToken) {
          room.hostWs = ws;
          ws.meta = { roomCode: room.code, role: 'host', playerId: null };
          room.engine.broadcastState();
        } else if (msg.role === 'controller' && msg.token === room.controllerToken) {
          room.controllerWs = ws;
          ws.meta = { roomCode: room.code, role: 'controller', playerId: null };
          room.engine.broadcastState();
        } else if (msg.role === 'player') {
          const p = room.players.find((pl) => pl.token === msg.token);
          if (p) {
            p.ws = ws;
            p.connected = true;
            ws.meta = { roomCode: room.code, role: 'player', playerId: p.id };
            send(ws, { type: 'joined_room', role: 'player', roomCode: room.code, playerId: p.id, token: p.token });
            room.engine.broadcastState();
          } else {
            send(ws, { type: 'error', message: 'No se pudo reconectar el jugador.' });
          }
        }
        break;
      }

      case 'start_match': {
        const room = roomManager.getRoom(ws.meta.roomCode);
        if (!room || ws.meta.role !== 'host') return;
        if (room.players.length < 1) {
          send(ws, { type: 'error', message: 'Se necesita al menos 1 jugador.' });
          return;
        }
        room.engine.startMatch();
        break;
      }

      case 'host_next': {
        const room = roomManager.getRoom(ws.meta.roomCode);
        if (!room || ws.meta.role !== 'host') return;
        room.engine.nextStepFromHost();
        break;
      }

      case 'select_category': {
        const room = roomManager.getRoom(ws.meta.roomCode);
        if (!room) return;
        room.engine.selectCategory(ws.meta.playerId, msg.categoryId);
        break;
      }

      case 'controller_ready': {
        const room = roomManager.getRoom(ws.meta.roomCode);
        if (!room || ws.meta.role !== 'controller') return;
        room.engine.confirmSharedReady();
        break;
      }

      case 'submit_answer': {
        const room = roomManager.getRoom(ws.meta.roomCode);
        if (!room) return;
        room.engine.submitAnswer(ws.meta.playerId, Number(msg.choiceIndex));
        break;
      }
    }
  });

  ws.on('close', () => {
    const { roomCode, role, playerId } = ws.meta || {};
    if (!roomCode) return;
    const room = roomManager.getRoom(roomCode);
    if (!room) return;
    if (role === 'player') {
      const p = room.players.find((pl) => pl.id === playerId);
      if (p) {
        p.connected = false;
        room.engine.broadcastState();
      }
    } else if (role === 'controller') {
      room.controllerWs = null;
      room.engine.broadcastState();
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLanIp();
  console.log(`Quiz Wheel corriendo en:`);
  console.log(`  Local: http://localhost:${PORT}`);
  console.log(`  Red:   http://${ip}:${PORT}`);
});
