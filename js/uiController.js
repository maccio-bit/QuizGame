// js/uiController.js
// Vistas móviles para Jugador (Modo 1) y Controlador compartido anti-espionaje (Modo 2).

import { CONFIG } from './config.js';
import { dom, escapeHtml } from './ui.js';

export function renderJoinScreen({ defaultRoom = '', isController = false, onJoin, onBack }) {
  dom.hud.classList.add('hidden');
  dom.roundBadge.classList.add('hidden');
  dom.btnPause.classList.add('hidden');

  dom.stage.innerHTML = `
    <div style="max-width:440px; margin:0 auto; width:100%;">
      <h2 style="text-align:center; margin-bottom:1rem;">
        ${isController ? 'Conectar Celular Controlador' : 'Unirse a una Sala'}
      </h2>
      <div class="config-card" style="display:flex; flex-direction:column; gap:0.9rem;">
        <div>
          <label for="join-code" style="font-weight:800; display:block; margin-bottom:4px;">Código de sala</label>
          <input id="join-code" type="text" value="${escapeHtml(defaultRoom)}" maxlength="5" placeholder="Ej: K7M9"
            style="width:100%; padding:0.75rem; font-size:1.35rem; font-weight:900; text-transform:uppercase; text-align:center; border:var(--border);" />
        </div>

        ${!isController ? `
          <div>
            <label for="join-name" style="font-weight:800; display:block; margin-bottom:4px;">Tu nombre</label>
            <input id="join-name" type="text" maxlength="16" placeholder="Tu apodo"
              style="width:100%; padding:0.7rem; font-size:1.05rem; font-weight:700; border:var(--border);" />
          </div>
          <div>
            <label for="join-avatar" style="font-weight:800; display:block; margin-bottom:4px;">Avatar</label>
            <select id="join-avatar" style="width:100%; padding:0.65rem; font-size:1.2rem; border:var(--border);">
              ${CONFIG.PLAYER_AVATARS.map((av) => `<option value="${av}">${av}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div id="join-error" style="color:var(--coral); font-weight:800; text-align:center;"></div>

        <button id="btn-join-submit" class="btn btn-accent btn-lg" type="button">
          ${isController ? 'Conectar Controlador' : 'Entrar a la Sala'}
        </button>
        <button id="btn-join-back" class="btn btn-secondary" type="button">Volver</button>
      </div>
    </div>
  `;

  document.getElementById('btn-join-back').addEventListener('click', onBack);
  document.getElementById('btn-join-submit').addEventListener('click', () => {
    const code = document.getElementById('join-code').value.trim().toUpperCase();
    if (!code) {
      document.getElementById('join-error').textContent = 'Ingresá el código de sala.';
      return;
    }
    if (isController) {
      onJoin({ roomCode: code, isController: true });
    } else {
      const name = document.getElementById('join-name').value.trim() || 'Jugador';
      const avatar = document.getElementById('join-avatar').value;
      onJoin({ roomCode: code, name, avatar, isController: false });
    }
  });
}

export function renderPhoneState(state, { onSelectCategory, onSubmitAnswer, onControllerReady }) {
  dom.hud.classList.add('hidden');
  dom.roundBadge.classList.remove('hidden');
  dom.roundBadge.textContent = `Sala ${state.roomCode}`;

  const isShared = state.mode === 'shared';

  if (state.phase === 'LOBBY') {
    dom.stage.innerHTML = `
      <div style="text-align:center; padding:1rem;">
        <div style="font-size:3rem; margin-bottom:0.5rem;">${state.player?.avatar || '📱'}</div>
        <h2>${isShared ? 'Controlador conectado' : `¡Hola, ${escapeHtml(state.player?.name || '')}!`}</h2>
        <p style="color:var(--ink-muted); margin-top:0.5rem;">Esperando que el anfitrión inicie la partida...</p>
      </div>
    `;
    return;
  }

  if (state.phase === 'ROUND_INTRO' || state.phase === 'STANDINGS') {
    dom.stage.innerHTML = `
      <div style="text-align:center; padding:1rem;">
        <h2>${state.roundName}</h2>
        <p style="color:var(--ink-muted); margin-top:0.5rem;">Mirá la pantalla principal del anfitrión.</p>
        ${!isShared && state.player ? `<div style="margin-top:1rem; font-size:1.3rem; font-weight:900;">Tu puntaje: ${state.player.score} pts</div>` : ''}
      </div>
    `;
    return;
  }

  if (state.phase === 'CATEGORY_PICK') {
    if (!state.isChooser) {
      dom.stage.innerHTML = `
        <div style="text-align:center;">
          <h3>Esperando elección de categoría...</h3>
        </div>
      `;
      return;
    }
    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h3 style="margin-bottom:1rem;">Elegí una categoría</h3>
        <div style="display:flex; flex-direction:column; gap:0.8rem;">
          ${state.categoryChoices.map((c) => `
            <button class="btn btn-lg phone-cat-btn" data-cat="${c.id}" style="background:${c.color}; color:#fff;" type="button">
              ${c.icon} ${c.name}
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.querySelectorAll('.phone-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => onSelectCategory(btn.dataset.cat));
    });
    return;
  }

  // Modo 2: Pantalla de traspaso anti-espionaje
  if (isShared && state.phase === 'HANDOFF' && state.currentTurnPlayer) {
    const p = state.currentTurnPlayer;
    dom.stage.innerHTML = `
      <div class="handoff-screen">
        <div class="handoff-avatar" style="background:${p.color}">${p.avatar}</div>
        <p class="handoff-label">Pasale el celular a</p>
        <h2 class="handoff-name">${escapeHtml(p.name)}</h2>
        <button id="btn-controller-ready" class="btn btn-accent btn-lg" style="width:100%; margin-top:1rem;" type="button">
          Soy ${escapeHtml(p.name)}, estoy listo
        </button>
      </div>
    `;
    document.getElementById('btn-controller-ready').addEventListener('click', onControllerReady);
    return;
  }

  // Pregunta activa en Modo 1 o Modo 2
  if (state.phase === 'QUESTION') {
    if (!isShared && state.player?.eliminated) {
      dom.stage.innerHTML = `
        <div style="text-align:center;">
          <h2>Eliminado en esta categoría</h2>
          <p style="color:var(--ink-muted); margin-top:0.5rem;">Esperá a la próxima categoría.</p>
        </div>
      `;
      return;
    }

    if (!isShared && state.hasAnswered) {
      dom.stage.innerHTML = `
        <div style="text-align:center;">
          <h2>Respuesta enviada ✓</h2>
          <p style="color:var(--ink-muted); margin-top:0.5rem;">Esperando a los demás jugadores...</p>
        </div>
      `;
      return;
    }

    const pct = state.totalTime > 0 ? (state.timeLeft / state.totalTime) * 100 : 100;
    dom.stage.innerHTML = `
      <div>
        ${isShared && state.currentTurnPlayer ? `<div class="turn-banner">Turno de ${state.currentTurnPlayer.avatar} ${escapeHtml(state.currentTurnPlayer.name)}</div>` : ''}
        <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill ${state.timeLeft <= 5 ? 'urgent' : ''}" style="width:${pct}%"></div></div>
        ${state.prompt ? `<p style="font-weight:800; font-size:1.1rem; margin-bottom:1rem;">${escapeHtml(state.prompt)}</p>` : ''}
        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          ${(state.options || []).map((opt, idx) => `
            <button class="option-btn phone-opt-btn" data-idx="${idx}" type="button" style="min-height:60px;">
              <span class="option-letter">${idx + 1}</span>
              <span>${escapeHtml(opt)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.querySelectorAll('.phone-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.phone-opt-btn').forEach((b) => (b.disabled = true));
        onSubmitAnswer(Number(btn.dataset.idx));
      });
    });
    return;
  }

  // Revelación
  if (state.phase === 'REVEAL') {
    if (isShared) {
      dom.stage.innerHTML = `
        <div style="text-align:center; padding:1.5rem;">
          <h2>Mirá la pantalla principal</h2>
          <p style="color:var(--ink-muted); margin-top:0.5rem;">Se está revelando la respuesta correcta.</p>
        </div>
      `;
    } else {
      const res = state.myResult;
      dom.stage.innerHTML = `
        <div style="text-align:center; padding:1rem;">
          <h2>${res?.isCorrect ? '✓ ¡Correcto!' : '✕ Incorrecto'}</h2>
          <p style="font-size:1.4rem; font-weight:900; margin:0.6rem 0;">
            ${res ? `+${res.points} pts` : 'Sin respuesta'}
          </p>
          <p style="color:var(--ink-muted);">Total: ${state.player?.score || 0} pts</p>
        </div>
      `;
    }
    return;
  }

  if (state.phase === 'VICTORY') {
    dom.stage.innerHTML = `
      <div style="text-align:center;">
        <h2>🏆 Partida finalizada</h2>
        <p style="color:var(--ink-muted); margin-top:0.5rem;">Mirá el podio en la pantalla del anfitrión.</p>
      </div>
    `;
  }
}

export function renderControllerNeutralAck(message = 'Respuesta registrada') {
  dom.stage.innerHTML = `
    <div style="text-align:center; padding:2.5rem 1rem;">
      <div style="font-size:3rem; margin-bottom:0.5rem;">🔒</div>
      <h2>${escapeHtml(message)}</h2>
      <p style="color:var(--ink-muted); margin-top:0.5rem;">Preparando el siguiente turno...</p>
    </div>
  `;
}
