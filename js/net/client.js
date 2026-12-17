// js/net/client.js
// Cliente WebSocket con reconexión automática usando sessionStorage.

const SESSION_KEY = 'quizwheel_net_session_v1';

export class NetClient {
  constructor() {
    this.ws = null;
    this.handlers = new Set();
    this.session = this.loadSession();
  }

  loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveSession(data) {
    this.session = data;
    try {
      if (data) sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignorar
    }
  }

  onMessage(fn) {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  connect() {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === 1) {
        resolve();
        return;
      }
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${location.host}`;
      this.ws = new WebSocket(url);

      this.ws.addEventListener('open', () => resolve(), { once: true });
      this.ws.addEventListener('error', (err) => reject(err), { once: true });

      this.ws.addEventListener('message', (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        if (msg.type === 'room_created') {
          this.saveSession({ roomCode: msg.roomCode, role: 'host', token: msg.hostToken, mode: msg.mode });
        } else if (msg.type === 'joined_room') {
          this.saveSession({ roomCode: msg.roomCode, role: msg.role, token: msg.token });
        }
        this.handlers.forEach((fn) => fn(msg));
      });

      this.ws.addEventListener('close', () => {
        // Intentar reconexión si hay sesión activa
        if (this.session) {
          setTimeout(() => {
            this.connect()
              .then(() => {
                if (this.session) {
                  this.send({
                    type: 'reconnect',
                    roomCode: this.session.roomCode,
                    role: this.session.role,
                    token: this.session.token,
                  });
                }
              })
              .catch(() => {});
          }, 1500);
        }
      });
    });
  }

  send(payload) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  disconnect() {
    this.saveSession(null);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const netClient = new NetClient();
