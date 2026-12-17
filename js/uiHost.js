// js/uiHost.js
// Pantallas del Anfitrión (Host) para Modo 1 (Sala con celulares) y Modo 2 (Celular compartido).

import { CONFIG } from './config.js';
import { dom, getCategoryMeta, escapeHtml } from './ui.js';

let cachedJoinBaseUrl = null;

async function resolveJoinBaseUrl() {
  if (cachedJoinBaseUrl) return cachedJoinBaseUrl;
  try {
    const res = await fetch('/api/host-info');
    if (res.ok) {
      const info = await res.json();
      const host = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
        ? `${info.lanIp}:${info.port}`
        : location.host;
      cachedJoinBaseUrl = `${location.protocol}//${host}`;
      return cachedJoinBaseUrl;
    }
  } catch {
    // Fallback
  }
  cachedJoinBaseUrl = location.origin;
  return cachedJoinBaseUrl;
}

export function renderHostSetup({ mode, onCreateRoom, onBack }) {
  dom.hud.classList.add('hidden');
  dom.roundBadge.classList.add('hidden');
  dom.btnPause.classList.add('hidden');

  const isShared = mode === 'shared';
  let sharedCount = 3;

  const buildSharedRows = (n) => {
    let html = '';
    for (let i = 0; i < n; i++) {
      const color = CONFIG.PLAYER_COLORS[i % CONFIG.PLAYER_COLORS.length];
      html += `
        <div class="player-row" data-idx="${i}">
          <select class="cfg-p-avatar" aria-label="Avatar ${i + 1}">
            ${CONFIG.PLAYER_AVATARS.map((av, aIdx) => `<option value="${av}" ${aIdx === i % CONFIG.PLAYER_AVATARS.length ? 'selected' : ''}>${av}</option>`).join('')}
          </select>
          <input type="text" class="cfg-p-name" value="Jugador ${i + 1}" maxlength="16" />
          <input type="color" class="cfg-p-color" value="${color}" />
        </div>
      `;
    }
    return html;
  };

  dom.stage.innerHTML = `
    <h2 style="text-align:center; margin-bottom:1rem;">
      ${isShared ? 'Modo 2: Un celular compartido (Host)' : 'Modo 1: Sala con celulares (Host)'}
    </h2>
    <div class="config-grid">
      ${isShared ? `
        <div class="config-card">
          <h3>Jugadores presentes</h3>
          <div style="margin-bottom:0.75rem;">
            <label for="host-p-count">Cantidad: </label>
            <select id="host-p-count">
              ${[2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === sharedCount ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
          <div id="host-p-list">${buildSharedRows(sharedCount)}</div>
          <div style="margin-top:0.75rem;">
            <label for="host-turn-order">Orden de turnos: </label>
            <select id="host-turn-order">
              <option value="rotating" selected>Rotativo por pregunta</option>
              <option value="fixed">Fijo</option>
            </select>
          </div>
        </div>
      ` : `
        <div class="config-card">
          <h3>Sala abierta</h3>
          <p style="color:var(--ink-muted);">Al crear la sala, aparecerá un código y un QR para que cada jugador se una desde su propio celular.</p>
        </div>
      `}

      <div class="config-card">
        <h3>Reglas de partida</h3>
        <div style="display:flex; flex-direction:column; gap:0.85rem;">
          <div>
            <label for="host-time">Tiempo por pregunta:</label><br/>
            <select id="host-time" style="width:100%; padding:0.5rem; margin-top:4px;">
              ${CONFIG.TIME_OPTIONS.map((t) => `<option value="${t}" ${t === CONFIG.DEFAULT_TIME ? 'selected' : ''}>${t} segundos</option>`).join('')}
            </select>
          </div>
          <div>
            <span style="display:block; margin-bottom:6px; font-weight:700;">Categorías activas:</span>
            <div class="cat-toggle-grid">
              ${CONFIG.CATEGORIES.map((c) => `
                <button type="button" class="cat-pill active" data-cat="${c.id}">
                  <span>${c.icon}</span><span>${c.name}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
    <div style="display:flex; justify-content:center; gap:1rem;">
      <button id="btn-host-back" class="btn btn-secondary" type="button">Volver</button>
      <button id="btn-host-create" class="btn btn-accent btn-lg" type="button">Crear Sala</button>
    </div>
  `;

  if (isShared) {
    const sel = document.getElementById('host-p-count');
    const list = document.getElementById('host-p-list');
    sel.addEventListener('change', () => {
      sharedCount = Number(sel.value);
      list.innerHTML = buildSharedRows(sharedCount);
    });
  }

  document.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const activeCount = document.querySelectorAll('.cat-pill.active').length;
      if (btn.classList.contains('active') && activeCount <= 1) return;
      btn.classList.toggle('active');
    });
  });

  document.getElementById('btn-host-back').addEventListener('click', onBack);
  document.getElementById('btn-host-create').addEventListener('click', () => {
    const activeCategories = Array.from(document.querySelectorAll('.cat-pill.active')).map((b) => b.dataset.cat);
    const timePerQuestion = Number(document.getElementById('host-time').value);
    const settings = { timePerQuestion, activeCategories };

    if (isShared) {
      const rows = Array.from(document.querySelectorAll('#host-p-list .player-row'));
      settings.playerNames = rows.map((r, i) => ({
        name: r.querySelector('.cfg-p-name').value,
        avatar: r.querySelector('.cfg-p-avatar').value,
        color: r.querySelector('.cfg-p-color').value,
        idx: i,
      }));
      settings.turnOrderMode = document.getElementById('host-turn-order').value;
    }

    onCreateRoom(settings);
  });
}

export async function renderHostState(state, { onStartMatch, onHostNext, onExit }) {
  // HUD superior en todas las fases activas excepto LOBBY
  if (state.phase === 'LOBBY') {
    dom.stage.classList.remove('cat-themed');
    dom.stage.style.removeProperty('--active-cat-bg');
    dom.hud.classList.add('hidden');
    dom.roundBadge.classList.add('hidden');
  } else {
    dom.roundBadge.classList.remove('hidden');
    dom.roundBadge.textContent = `Ronda ${state.roundIndex + 1}/5 · ${state.roundName} (×${state.multiplier})`;
    dom.hud.classList.remove('hidden');
    dom.hud.innerHTML = state.players.map((p) => {
      const isTurn = state.currentTurnPlayer?.id === p.id && (state.phase === 'HANDOFF' || state.phase === 'QUESTION');
      const answered = state.answeredIds?.includes(p.id);
      return `
        <div class="player-chip ${isTurn ? 'active-turn' : ''} ${p.eliminated ? 'eliminated' : ''}" style="border-color:${p.color}">
          <div class="player-avatar" style="background:${p.color}">${p.avatar}</div>
          <div class="player-info">
            <div class="player-name">${escapeHtml(p.name)} ${answered && state.phase === 'QUESTION' ? '✓' : ''} ${p.connected === false ? '⚠️' : ''}</div>
            <div class="player-score">${p.score.toLocaleString('es-AR')} pts</div>
          </div>
        </div>
      `;
    }).join('');
  }

  if (state.phase === 'LOBBY') {
    const baseUrl = await resolveJoinBaseUrl();
    const joinUrl = `${baseUrl}/?room=${state.roomCode}&role=${state.mode === 'shared' ? 'controller' : 'player'}`;
    const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(joinUrl)}`;

    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h2>Sala lista — Código: <span class="room-code-big">${state.roomCode}</span></h2>
        <p style="color:var(--ink-muted); margin-top:0.35rem;">
          ${state.mode === 'shared'
            ? 'Escaneá el QR con EL celular controlador para empezar'
            : 'Cada jugador escanea el QR o entra con el código desde su celular'}
        </p>

        <div class="lobby-qr-box">
          <img src="${qrImg}" alt="QR para unirse a la sala ${state.roomCode}" width="180" height="180" style="border:var(--border); background:#fff;" />
          <div class="lobby-url">${escapeHtml(joinUrl)}</div>
        </div>

        ${state.mode === 'shared' ? `
          <div style="margin:1rem 0; font-weight:800;">
            Celular controlador: ${state.controllerConnected ? '<span style="color:var(--olive);">Conectado ✓</span>' : '<span style="color:var(--coral);">Esperando conexión...</span>'}
          </div>
          <div style="display:flex; justify-content:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:1.25rem;">
            ${state.players.map((p) => `<span class="cat-pill active">${p.avatar} ${escapeHtml(p.name)}</span>`).join('')}
          </div>
        ` : `
          <h3 style="margin:1rem 0 0.5rem;">Jugadores conectados (${state.players.length})</h3>
          <div style="display:flex; justify-content:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:1.25rem;">
            ${state.players.length ? state.players.map((p) => `<span class="cat-pill active">${p.avatar} ${escapeHtml(p.name)}</span>`).join('') : '<span style="color:var(--ink-muted);">Todavía no se unió nadie...</span>'}
          </div>
        `}

        <div style="display:flex; justify-content:center; gap:0.85rem; flex-wrap:wrap;">
          <button id="btn-host-exit" class="btn btn-secondary" type="button">Salir</button>
          <button id="btn-host-start" class="btn btn-accent btn-lg" type="button" ${state.mode === 'phones' && state.players.length < 1 ? 'disabled' : ''}>
            ¡Iniciar Partida!
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-host-exit').addEventListener('click', onExit);
    document.getElementById('btn-host-start').addEventListener('click', onStartMatch);
    return;
  }

  if (state.phase === 'ROUND_INTRO') {
    dom.stage.innerHTML = `
      <div class="round-intro">
        <div class="intro-icon">${state.roundIcon}</div>
        <h2>Ronda ${state.roundIndex + 1}: ${state.roundName}</h2>
        <div class="intro-multiplier">Multiplicador ×${state.multiplier}</div>
        <p>${state.roundDescription}</p>
        <button id="btn-host-next" class="btn btn-accent btn-lg" type="button">Comenzar Ronda</button>
      </div>
    `;
    document.getElementById('btn-host-next').addEventListener('click', onHostNext);
    return;
  }

  if (state.phase === 'CATEGORY_PICK') {
    const chooser = state.players.find((p) => p.id === state.chooserId);
    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h2>Elige categoría: ${chooser ? `${chooser.avatar} ${escapeHtml(chooser.name)}` : ''}</h2>
        <p style="color:var(--ink-muted); margin-top:0.5rem;">Esperando elección desde el celular...</p>
      </div>
    `;
    return;
  }

  if (state.phase === 'HANDOFF' || state.phase === 'QUESTION') {
    const q = state.question;
    const cat = getCategoryMeta(q.category);
    dom.stage.classList.add('cat-themed');
    dom.stage.style.setProperty('--active-cat-bg', cat.color);
    const pct = state.totalTime > 0 ? (state.timeLeft / state.totalTime) * 100 : 100;

    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
        <span>Pregunta ${state.questionIndex + 1} / ${state.totalQuestions}</span>
      </div>
      <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill ${state.timeLeft <= 5 ? 'urgent' : ''}" style="width:${pct}%"></div></div>
      ${state.mode === 'shared' && state.currentTurnPlayer ? `
        <div class="turn-banner">
          ${state.phase === 'HANDOFF'
            ? `Esperando que ${state.currentTurnPlayer.avatar} ${escapeHtml(state.currentTurnPlayer.name)} tome el celular...`
            : `Turno de ${state.currentTurnPlayer.avatar} ${escapeHtml(state.currentTurnPlayer.name)}`}
        </div>
      ` : ''}
      ${q.sceneFrames ? `<div style="font-size:3rem; text-align:center; margin-bottom:0.75rem;">${q.sceneFrames.join(' ')}</div>` : ''}
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>

      ${q.options ? `
        <div class="options-grid">
          ${q.options.map((opt, idx) => `
            <div class="option-btn" style="cursor:default;">
              <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
              <span>${escapeHtml(opt)}</span>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="fun-fact" style="text-align:center;">
          🔒 Las opciones aparecen solo en el celular controlador (en orden anti-espionaje).
        </div>
      `}
    `;
    return;
  }

  if (state.phase === 'REVEAL') {
    const q = state.question;
    const cat = getCategoryMeta(q.category);

    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
        <span>Respuesta correcta</span>
      </div>
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>
      ${q.orderedItems ? `
        <div class="standings-list">
          ${q.orderedItems.map((item, idx) => `<div class="standing-row"><strong>#${idx + 1} ${escapeHtml(item.text)}</strong></div>`).join('')}
        </div>
      ` : `
        <div class="options-grid">
          ${(q.options || []).map((opt, idx) => `
            <div class="option-btn ${idx === q.correctIndex ? 'correct' : ''}">
              <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
              <span>${escapeHtml(opt)}</span>
            </div>
          `).join('')}
        </div>
      `}
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:1rem;">
        ${state.players.map((p) => {
          const ans = state.answersReveal?.[p.id];
          return `<span class="cat-pill" style="background:${ans?.isCorrect ? 'var(--mint)' : 'var(--bg-canvas)'}">${p.avatar} ${escapeHtml(p.name)}: ${ans ? `+${ans.points} pts` : 'Sin resp.'}</span>`;
        }).join('')}
      </div>
      ${q.funFact ? `<div class="fun-fact">💡 ${escapeHtml(q.funFact)}</div>` : ''}
      <div style="text-align:center; margin-top:1.25rem;">
        <button id="btn-host-next" class="btn btn-primary btn-lg" type="button">Continuar</button>
      </div>
    `;
    document.getElementById('btn-host-next').addEventListener('click', onHostNext);
    return;
  }

  if (state.phase === 'STANDINGS') {
    dom.stage.classList.remove('cat-themed');
    dom.stage.style.removeProperty('--active-cat-bg');
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h2>Fin de la Ronda ${state.roundIndex + 1}</h2>
        <div class="tv-stage-standings">
          ${sorted.map((p, idx) => {
            const gained = p.score - (state.scoresBefore?.[p.id] || 0);
            return `
              <div class="tv-podium-unit">
                <div class="tv-rank-tag">#${idx + 1}</div>
                <div class="tv-avatar-figure">${p.avatar}</div>
                <div class="tv-lectern" style="background:${p.color};">
                  <div class="tv-lectern-name">${escapeHtml(p.name)}</div>
                  <div class="tv-lectern-score">${p.score.toLocaleString('es-AR')} pts</div>
                  <div class="tv-lectern-gain">+${gained.toLocaleString('es-AR')}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btn-host-next" class="btn btn-primary btn-lg" type="button">
          ${state.roundIndex >= 4 ? 'Ver Podio Final' : `Ir a Ronda ${state.roundIndex + 2}`}
        </button>
      </div>
    `;
    document.getElementById('btn-host-next').addEventListener('click', onHostNext);
    return;
  }

  if (state.phase === 'VICTORY') {
    dom.stage.classList.remove('cat-themed');
    dom.stage.style.removeProperty('--active-cat-bg');
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const p1 = sorted[0];
    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h2>🏆 ¡Fin de la Partida!</h2>
        <p style="font-size:1.3rem; margin:0.75rem 0;">Ganador: <strong>${p1.avatar} ${escapeHtml(p1.name)}</strong> (${p1.score.toLocaleString('es-AR')} pts)</p>
        <div class="standings-list">
          ${sorted.map((p, i) => `
            <div class="standing-row" style="border-left-color:${p.color}">
              <strong>#${i + 1} ${p.avatar} ${escapeHtml(p.name)}</strong>
              <strong>${p.score.toLocaleString('es-AR')} pts</strong>
            </div>
          `).join('')}
        </div>
        <button id="btn-host-exit" class="btn btn-accent btn-lg" type="button">Volver al Menú</button>
      </div>
    `;
    document.getElementById('btn-host-exit').addEventListener('click', onExit);
  }
}
