// js/ui.js
// Capa de presentación y renderizado DOM para Quiz Wheel.

import { CONFIG } from './config.js';

export const dom = {
  stage: document.getElementById('stage'),
  hud: document.getElementById('players-hud'),
  roundBadge: document.getElementById('round-badge'),
  btnPause: document.getElementById('btn-pause'),
  btnSfx: document.getElementById('btn-toggle-sfx'),
  btnMusic: document.getElementById('btn-toggle-music'),
  pauseModal: document.getElementById('pause-modal'),
};

export function getCategoryMeta(catId) {
  return CONFIG.CATEGORIES.find((c) => c.id === catId) || CONFIG.CATEGORIES[0];
}

export function renderHud(gameState, activePlayerId = null) {
  if (!gameState.players.length) {
    dom.hud.classList.add('hidden');
    return;
  }
  dom.hud.classList.remove('hidden');
  dom.hud.innerHTML = gameState.players
    .map((p) => {
      const isTurn = activePlayerId === p.id;
      const wedgesHtml = CONFIG.CATEGORIES.map((c) => {
        const has = p.wedges.includes(c.id);
        return `<span class="wedge-dot ${has ? 'filled' : ''}" style="${has ? `background:${c.color};color:${c.color}` : ''}" title="${c.name}"></span>`;
      }).join('');

      return `
        <div class="player-chip ${isTurn ? 'active-turn' : ''} ${p.eliminated ? 'eliminated' : ''}" style="border-color:${isTurn ? 'var(--accent)' : p.color}">
          <div class="player-avatar" style="background:${p.color}">${p.avatar}</div>
          <div class="player-info">
            <div class="player-name">${escapeHtml(p.name)} ${p.isCpu ? '🤖' : ''}</div>
            <div class="player-score">${p.score.toLocaleString('es-AR')} pts</div>
            <div class="player-wedges" aria-label="Quesitos ganados">${wedgesHtml}</div>
          </div>
        </div>
      `;
    })
    .join('');
}

export function updateRoundBadge(roundIndex, roundName, multiplier) {
  dom.roundBadge.classList.remove('hidden');
  dom.roundBadge.textContent = `Ronda ${roundIndex + 1}/5 · ${roundName} (×${multiplier})`;
}

export function renderMenu({
  hasSavedGame,
  onNewGame,
  onContinue,
  onHostPhones,
  onJoinPhones,
  onHostShared,
  onJoinController,
}) {
  dom.hud.classList.add('hidden');
  dom.roundBadge.classList.add('hidden');
  dom.btnPause.classList.add('hidden');

  dom.stage.innerHTML = `
    <div class="menu-hero" style="max-width:860px; width:100%;">
      <div class="hero-logo" aria-hidden="true">🎡</div>
      <h1 class="hero-title">QUIZ WHEEL</h1>
      <p class="hero-subtitle">Elegí cómo querés jugar hoy:</p>

      <div class="mode-grid">
        <div class="config-card">
          <h3>Modo 0 · Local</h3>
          <p style="font-size:0.92rem; color:var(--ink-muted); margin-bottom:0.9rem;">
            Todos en el mismo dispositivo (pass-and-play) o contra la CPU.
          </p>
          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <button id="btn-new-game" class="btn btn-accent" type="button">Nueva partida local</button>
            ${hasSavedGame ? `<button id="btn-continue-game" class="btn btn-primary" type="button">Seguir partida</button>` : ''}
          </div>
        </div>

        <div class="config-card">
          <h3>Modo 1 · Sala con celulares</h3>
          <p style="font-size:0.92rem; color:var(--ink-muted); margin-bottom:0.9rem;">
            Una pantalla principal (Host) y cada jugador responde desde su propio celular.
          </p>
          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <button id="btn-host-phones" class="btn btn-primary" type="button">Crear sala (Host)</button>
            <button id="btn-join-phones" class="btn btn-secondary" type="button">Unirse con código</button>
          </div>
        </div>

        <div class="config-card">
          <h3>Modo 2 · Un celular compartido</h3>
          <p style="font-size:0.92rem; color:var(--ink-muted); margin-bottom:0.9rem;">
            Pantalla principal + UN celular controlador que se pasa de mano en mano (anti-espionaje).
          </p>
          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <button id="btn-host-shared" class="btn btn-primary" type="button">Crear partida (Host)</button>
            <button id="btn-join-controller" class="btn btn-secondary" type="button">Soy el celular controlador</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-new-game').addEventListener('click', onNewGame);
  if (hasSavedGame) {
    document.getElementById('btn-continue-game').addEventListener('click', onContinue);
  }
  document.getElementById('btn-host-phones').addEventListener('click', onHostPhones);
  document.getElementById('btn-join-phones').addEventListener('click', onJoinPhones);
  document.getElementById('btn-host-shared').addEventListener('click', onHostShared);
  document.getElementById('btn-join-controller').addEventListener('click', onJoinController);
}

export function renderConfig({ prefs, onStart, onBack }) {
  const defaultCount = prefs?.playerCount || 2;
  const defaultTime = prefs?.timePerQuestion || CONFIG.DEFAULT_TIME;
  const defaultCpu = prefs?.cpuDifficulty || 'medium';
  const defaultCats = prefs?.activeCategories || CONFIG.CATEGORIES.map((c) => c.id);

  let playerCount = defaultCount;

  const buildPlayersRows = (count) => {
    let html = '';
    for (let i = 0; i < count; i++) {
      const color = CONFIG.PLAYER_COLORS[i % CONFIG.PLAYER_COLORS.length];
      const avatar = CONFIG.PLAYER_AVATARS[i % CONFIG.PLAYER_AVATARS.length];
      html += `
        <div class="player-row" data-idx="${i}">
          <select class="cfg-p-avatar" aria-label="Avatar del jugador ${i + 1}">
            ${CONFIG.PLAYER_AVATARS.map((av, aIdx) => `<option value="${av}" ${aIdx === i % CONFIG.PLAYER_AVATARS.length ? 'selected' : ''}>${av}</option>`).join('')}
          </select>
          <input type="text" class="cfg-p-name" value="Jugador ${i + 1}" maxlength="16" aria-label="Nombre del jugador ${i + 1}" />
          <select class="cfg-p-type" aria-label="Tipo de jugador ${i + 1}">
            <option value="human" ${i === 0 ? 'selected' : ''}>Humano</option>
            <option value="cpu">CPU</option>
          </select>
          <input type="color" class="cfg-p-color" value="${color}" aria-label="Color del jugador ${i + 1}" />
        </div>
      `;
    }
    return html;
  };

  dom.stage.innerHTML = `
    <h2 class="stage-center" style="margin-bottom:1rem;">Armá la partida</h2>
    <div class="config-grid">
      <div class="config-card">
        <h3>Jugadores (1 a 6)</h3>
        <div style="margin-bottom:0.8rem;">
          <label class="field-label" for="cfg-count">Cantidad</label>
          <select id="cfg-count" class="field">
            ${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === playerCount ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
          <small class="field-hint">Si jugás solo, se suman 2 rivales CPU.</small>
        </div>
        <div id="cfg-players-list">${buildPlayersRows(playerCount)}</div>
      </div>

      <div class="config-card">
        <h3>Reglas y dificultad</h3>
        <div class="field-group">
          <div>
            <label class="field-label" for="cfg-time">Tiempo por pregunta</label>
            <select id="cfg-time" class="field">
              ${CONFIG.TIME_OPTIONS.map((t) => `<option value="${t}" ${t === defaultTime ? 'selected' : ''}>${t} segundos</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="cfg-cpu">Dificultad de la CPU</label>
            <select id="cfg-cpu" class="field">
              ${Object.values(CONFIG.CPU_DIFFICULTIES).map((d) => `<option value="${d.id}" ${d.id === defaultCpu ? 'selected' : ''}>${d.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <span class="field-label">Categorías activas</span>
            <div class="cat-toggle-grid">
              ${CONFIG.CATEGORIES.map((c) => `
                <button type="button" class="cat-pill ${defaultCats.includes(c.id) ? 'active' : ''}" data-cat="${c.id}" aria-pressed="${defaultCats.includes(c.id)}" style="color:${c.color}">
                  <span>${c.icon}</span><span style="color:var(--text-main)">${c.name}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="config-actions">
      <button id="btn-cfg-back" class="btn btn-secondary" type="button">Volver</button>
      <button id="btn-cfg-start" class="btn btn-accent btn-lg" type="button">¡Dale, arrancá!</button>
    </div>
  `;

  const countSel = document.getElementById('cfg-count');
  const listEl = document.getElementById('cfg-players-list');
  countSel.addEventListener('change', () => {
    playerCount = Number(countSel.value);
    listEl.innerHTML = buildPlayersRows(playerCount);
  });

  document.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const activeCount = document.querySelectorAll('.cat-pill.active').length;
      if (btn.classList.contains('active') && activeCount <= 1) return; // Al menos 1 categoría
      btn.classList.toggle('active');
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));
    });
  });

  document.getElementById('btn-cfg-back').addEventListener('click', onBack);
  document.getElementById('btn-cfg-start').addEventListener('click', () => {
    const rows = Array.from(document.querySelectorAll('.player-row'));
    const playersConfig = rows.map((row, idx) => ({
      name: row.querySelector('.cfg-p-name').value,
      isCpu: row.querySelector('.cfg-p-type').value === 'cpu',
      color: row.querySelector('.cfg-p-color').value,
      avatar: row.querySelector('.cfg-p-avatar')?.value || CONFIG.PLAYER_AVATARS[idx % CONFIG.PLAYER_AVATARS.length],
    }));
    const activeCategories = Array.from(document.querySelectorAll('.cat-pill.active')).map((b) => b.dataset.cat);
    onStart({
      playersConfig,
      timePerQuestion: Number(document.getElementById('cfg-time').value),
      cpuDifficulty: document.getElementById('cfg-cpu').value,
      activeCategories,
    });
  });
}

export function renderRoundIntro({ roundIndex, roundConfig, multiplier, onStartRound }) {
  dom.btnPause.classList.remove('hidden');
  updateRoundBadge(roundIndex, roundConfig.name, multiplier);

  dom.stage.innerHTML = '';

  const popup = document.createElement('div');
  popup.className = 'modal-backdrop';
  popup.setAttribute('role', 'dialog');
  popup.setAttribute('aria-modal', 'true');
  popup.style.cursor = 'pointer';
  popup.innerHTML = `
    <div class="modal-card round-intro" style="max-width:560px; width:92%;">
      <div class="intro-icon" aria-hidden="true">${roundConfig.icon}</div>
      <h2>Ronda ${roundIndex + 1}: ${roundConfig.name}</h2>
      <div class="intro-multiplier">Multiplicador ×${multiplier}</div>
      <p class="intro-desc">${roundConfig.description}</p>
      <small style="color:var(--accent); font-weight:700; margin-top:0.5rem;">Tocá cualquier parte de la pantalla para empezar</small>
    </div>
  `;

  popup.addEventListener('click', () => {
    popup.remove();
    onStartRound();
  });

  document.body.appendChild(popup);
}

export function renderRoundStandings({ roundIndex, standings, scoresBefore, isFinal, onNext }) {
  dom.stage.innerHTML = `
    <div style="text-align:center;">
      <h2>Fin de la Ronda ${roundIndex + 1}</h2>
      <p style="color:var(--ink-muted); font-weight:700;">Marcador en el estudio</p>

      <div class="tv-stage-standings">
        ${standings.map((p, idx) => {
          const gained = p.score - (scoresBefore[p.id] || 0);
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

      <button id="btn-next-round" class="btn btn-primary btn-lg" type="button">
        ${isFinal ? 'Ver el podio final' : `Ir a la ronda ${roundIndex + 2}`}
      </button>
    </div>
  `;

  document.getElementById('btn-next-round').addEventListener('click', onNext);
}

export function renderVictory({ standings, onRematch, onMenu }) {
  dom.btnPause.classList.add('hidden');
  const p1 = standings[0];
  const p2 = standings[1];
  const p3 = standings[2];

  dom.stage.innerHTML = `
    <div class="stage-center">
      <h2 class="victory-title">🏆 ¡Se terminó!</h2>
      <p style="font-size:1.15rem; margin-top:0.3rem;">Ganó <strong>${p1.avatar} ${escapeHtml(p1.name)}</strong> con <strong>${p1.score.toLocaleString('es-AR')} pts</strong></p>

      <div class="podium-wrap">
        ${p2 ? `<div class="podium-col podium-2"><div style="font-size:1.8rem">🥈</div><div>${p2.avatar} ${escapeHtml(p2.name)}</div><strong>${p2.score.toLocaleString('es-AR')}</strong></div>` : ''}
        <div class="podium-col podium-1"><div style="font-size:2.2rem">🥇</div><div>${p1.avatar} ${escapeHtml(p1.name)}</div><strong>${p1.score.toLocaleString('es-AR')}</strong></div>
        ${p3 ? `<div class="podium-col podium-3"><div style="font-size:1.6rem">🥉</div><div>${p3.avatar} ${escapeHtml(p3.name)}</div><strong>${p3.score.toLocaleString('es-AR')}</strong></div>` : ''}
      </div>

      <div class="standings-list" style="text-align:left;">
        ${standings.map((p) => {
          const total = p.stats.correct + p.stats.wrong;
          const acc = total > 0 ? Math.round((p.stats.correct / total) * 100) : 0;
          return `
            <div class="standing-row" style="border-left-color:${p.color}">
              <div>
                <strong>${p.avatar} ${escapeHtml(p.name)}</strong>
                <div class="standing-stats">
                  Aciertos: ${p.stats.correct}/${total} (${acc}%) · Mejor racha: ${p.stats.bestStreak} · Quesitos: ${p.wedges.length}/6
                </div>
              </div>
              <strong class="standing-score">${p.score.toLocaleString('es-AR')} pts</strong>
            </div>
          `;
        }).join('')}
      </div>

      <div class="victory-actions">
        <button id="btn-rematch" class="btn btn-accent btn-lg" type="button">🔄 Revancha</button>
        <button id="btn-victory-menu" class="btn btn-secondary" type="button">Menú principal</button>
      </div>
    </div>
  `;

  document.getElementById('btn-rematch').addEventListener('click', onRematch);
  document.getElementById('btn-victory-menu').addEventListener('click', onMenu);
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
