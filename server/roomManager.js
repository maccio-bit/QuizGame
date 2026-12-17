// server/roomManager.js
// Gestión de salas: códigos únicos sin caracteres confusos, reconexión y expiración.

import crypto from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sin O, 0, I, 1
const INACTIVITY_MS = 30 * 60 * 1000; // 30 minutos de inactividad

export class RoomManager {
  constructor() {
    this.rooms = new Map(); // code -> room
    setInterval(() => this.cleanupExpired(), 60 * 1000).unref();
  }

  generateCode(length = 4) {
    let code = '';
    do {
      code = Array.from({ length }, () =>
        CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
      ).join('');
    } while (this.rooms.has(code));
    return code;
  }

  generateToken() {
    return crypto.randomBytes(12).toString('hex');
  }

  createRoom({ mode, hostWs, settings = {} }) {
    const code = this.generateCode(4);
    const hostToken = this.generateToken();
    const room = {
      code,
      mode, // 'phones' | 'shared'
      hostToken,
      hostWs,
      controllerWs: null,
      controllerToken: mode === 'shared' ? this.generateToken() : null,
      players: [], // { id, name, color, avatar, token, ws, connected, score, wedges, eliminated, stats }
      settings,
      engine: null,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      finishedAt: null,
    };
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    if (!code) return null;
    const room = this.rooms.get(String(code).trim().toUpperCase());
    if (room) room.lastActivity = Date.now();
    return room || null;
  }

  touch(room) {
    if (room) room.lastActivity = Date.now();
  }

  deleteRoom(code) {
    this.rooms.delete(code);
  }

  cleanupExpired() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const inactive = now - room.lastActivity > INACTIVITY_MS;
      const finishedOld = room.finishedAt && now - room.finishedAt > 10 * 60 * 1000;
      if (inactive || finishedOld) {
        this.rooms.delete(code);
      }
    }
  }
}
