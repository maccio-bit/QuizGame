// js/main.js
// Orquestador principal de Quiz Wheel: máquina de estados, timers, CPU, Blitz y eventos.

import { CONFIG } from './config.js';
import { audio } from './audio.js';
import { questionManager } from './questions.js';
import { gameState, STATES } from './state.js';
import {
  cpuPickMultipleChoice,
  cpuPickRanking,
  cpuPickGrabBag,
  cpuReactionDelayMs,
} from './cpu.js';
import { QuickStartRound } from './rounds/quickStart.js';
import { CategorySwapRound } from './rounds/categorySwap.js';
import { CloseCallRound } from './rounds/closeCall.js';
import { GrabBagRound } from './rounds/grabBag.js';
import { FinalRound } from './rounds/finalRound.js';
import { MediaRound } from './rounds/mediaRound.js';
import { SpeedKahootRound } from './rounds/speedKahoot.js';
import {
  dom,
  getCategoryMeta,
  renderHud,
  renderMenu,
  renderConfig,
  renderRoundIntro,
  renderRoundStandings,
  renderVictory,
  escapeHtml,
} from './ui.js';
import { netClient } from './net/client.js';
import { renderHostSetup, renderHostState } from './uiHost.js';
import { renderJoinScreen, renderPhoneState, renderControllerNeutralAck } from './uiController.js';

let currentRound = null;
let timerInterval = null;
let cpuTimeouts = [];
let timeLeft = 0;
let totalTime = 30;
let lastStartConfig = null;
let blitzActivePlayerId = null; // Para selección táctil/mouse en Blitz

function applyStageCategoryTheme(catId = null) {
  if (!catId) {
    dom.stage.classList.remove('cat-themed');
    dom.stage.style.removeProperty('--active-cat-bg');
    return;
  }
  const cat = getCategoryMeta(catId);
  dom.stage.classList.add('cat-themed');
  dom.stage.style.setProperty('--active-cat-bg', cat.color);
}

function clearTimers() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  cpuTimeouts.forEach((t) => clearTimeout(t));
  cpuTimeouts = [];
}

function scheduleCpu(fn, delayMs) {
  const id = setTimeout(() => {
    if (!gameState.isPaused) fn();
  }, delayMs);
  cpuTimeouts.push(id);
}

function createRoundInstance(roundId) {
  switch (roundId) {
    case 'quickStart': return new QuickStartRound();
    case 'categorySwap': return new CategorySwapRound();
    case 'closeCall': return new CloseCallRound(false);
    case 'closeCallBlitz': return new CloseCallRound(true);
    case 'grabBag': return new GrabBagRound(false);
    case 'grabBagBlitz': return new GrabBagRound(true);
    case 'finalRound': return new FinalRound();
    case 'guessMovie': return new MediaRound('guessMovie');
    case 'guessSong': return new MediaRound('guessSong');
    case 'speedKahoot': return new SpeedKahootRound();
    default: return new QuickStartRound();
  }
}

function showMenu() {
  clearTimers();
  applyStageCategoryTheme(null);
  gameState.screen = STATES.MENU;
  renderMenu({
    hasSavedGame: gameState.hasSavedGame(),
    onNewGame: () => {
      audio.playClick();
      showConfig();
    },
    onContinue: () => {
      audio.playClick();
      const usedIds = gameState.loadFromLocalStorage();
      if (usedIds) {
        questionManager.setActiveCategories(gameState.activeCategories);
        questionManager.resetUsed(usedIds);
        startCurrentRoundIntro();
      } else {
        showConfig();
      }
    },
    onHostPhones: () => {
      audio.playClick();
      startHostSetup('phones');
    },
    onJoinPhones: () => {
      audio.playClick();
      startJoinFlow({ isController: false });
    },
    onHostShared: () => {
      audio.playClick();
      startHostSetup('shared');
    },
    onJoinController: () => {
      audio.playClick();
      startJoinFlow({ isController: true });
    },
  });
}

function showConfig() {
  gameState.screen = STATES.CONFIG;
  const prefs = gameState.loadPrefs();
  renderConfig({
    prefs,
    onBack: () => {
      audio.playClick();
      showMenu();
    },
    onStart: (cfg) => {
      audio.playClick();
      lastStartConfig = cfg;
      gameState.savePrefs({
        playerCount: cfg.playersConfig.length,
        timePerQuestion: cfg.timePerQuestion,
        cpuDifficulty: cfg.cpuDifficulty,
        activeCategories: cfg.activeCategories,
      });
      questionManager.setActiveCategories(cfg.activeCategories);
      questionManager.resetUsed([]);
      gameState.initNewGame(cfg);
      startCurrentRoundIntro();
    },
  });
}

function startCurrentRoundIntro() {
  clearTimers();
  applyStageCategoryTheme(null);
  gameState.screen = STATES.ROUND_INTRO;
  gameState.snapshotRoundScores();
  gameState.players.forEach((p) => (p.eliminated = false));
  gameState.saveToLocalStorage(questionManager.getUsedIds());

  const roundId = gameState.getCurrentRoundId();
  const roundConfig = CONFIG.ROUNDS[roundId];
  audio.setMusicIntensity(gameState.roundIndex + 1);
  audio.playRoundFanfare();

  renderHud(gameState);
  renderRoundIntro({
    roundIndex: gameState.roundIndex,
    roundConfig,
    multiplier: gameState.getCurrentMultiplier(),
    onStartRound: () => {
      audio.playClick();
      currentRound = createRoundInstance(roundId);
      currentRound.init(gameState);
      runNextStepInRound();
    },
  });
}

function runNextStepInRound() {
  clearTimers();
  const roundId = currentRound.id;

  if (roundId === 'quickStart') {
    const q = currentRound.siguientePregunta();
    if (!q) return finishRound();
    runMultipleChoiceTurn(q, currentRound.config.questionCount, currentRound.questionIndex);
  } else if (roundId === 'categorySwap') {
    const prep = currentRound.prepareCategorySelection();
    if (!prep) return finishRound();
    runCategorySwapSelection(prep);
  } else if (roundId === 'closeCall' || roundId === 'closeCallBlitz') {
    const q = currentRound.siguientePregunta();
    if (!q) return finishRound();
    runCloseCallQuestion(q);
  } else if (roundId === 'grabBag' || roundId === 'grabBagBlitz') {
    const q = currentRound.siguientePregunta();
    if (!q) return finishRound();
    runGrabBagQuestion(q);
  } else if (roundId === 'finalRound') {
    const cat = currentRound.startNextCategory();
    if (!cat) return finishRound();
    runFinalRoundCategory();
  } else if (roundId === 'guessMovie' || roundId === 'guessSong') {
    const q = currentRound.siguientePregunta();
    if (!q) return finishRound();
    runMediaPreviewAndTurns(q);
  } else if (roundId === 'speedKahoot') {
    const q = currentRound.siguientePregunta();
    if (!q) return finishRound();
    runSpeedKahootQuestion(q);
  }
}

/* ==================== CONTRARRELOJ (ESTILO KAHOOT) ==================== */
function runSpeedKahootQuestion(q) {
  const cat = getCategoryMeta(q.category);
  const humanPlayers = gameState.players.filter((p) => !p.isCpu);
  blitzActivePlayerId = humanPlayers[0]?.id || null;

  const renderKahoot = () => {
    renderHud(gameState);
    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
        <span>⏱️ Contrarreloj ${currentRound.questionIndex + 1} / ${currentRound.config.questionCount}</span>
      </div>
      <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:${(timeLeft / totalTime) * 100}%"></div></div>
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>
      <div class="options-grid">
        ${q.options.map((opt, idx) => `
          <button class="option-btn kh-opt" data-idx="${idx}" type="button">
            <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>
      ${humanPlayers.length > 1 ? `
        <div class="blitz-zones">
          ${humanPlayers.map((p) => {
            const answered = Boolean(currentRound.answers[p.id]);
            return `
              <button type="button" class="blitz-zone-card" data-pid="${p.id}" style="border-color:${p.color}; opacity:${answered ? 0.5 : 1}; background:${blitzActivePlayerId === p.id ? 'var(--bg-card-hover)' : 'var(--bg-dark)'}">
                ${p.avatar} ${escapeHtml(p.name)} ${answered ? '✅' : '(Activo)'}
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}
    `;

    document.querySelectorAll('.blitz-zone-card').forEach((z) => {
      z.addEventListener('click', () => {
        blitzActivePlayerId = z.dataset.pid;
        renderKahoot();
      });
    });

    document.querySelectorAll('.kh-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!blitzActivePlayerId || currentRound.answers[blitzActivePlayerId]) return;
        const res = currentRound.procesarRespuesta(blitzActivePlayerId, Number(btn.dataset.idx), timeLeft, totalTime);
        if (res) {
          audio.playClick();
          const nextHuman = humanPlayers.find((p) => !currentRound.answers[p.id]);
          blitzActivePlayerId = nextHuman?.id || null;
          if (res.allAnswered) revealMultipleChoice(q);
          else renderKahoot();
        }
      });
    });
  };

  startTimer(gameState.timePerQuestion, () => revealMultipleChoice(q));
  renderKahoot();

  gameState.players.filter((p) => p.isCpu).forEach((cpu) => {
    scheduleCpu(() => {
      const choice = cpuPickMultipleChoice(q, gameState.cpuDifficulty);
      const res = currentRound.procesarRespuesta(cpu.id, choice, timeLeft, totalTime);
      if (res?.allAnswered) revealMultipleChoice(q);
    }, cpuReactionDelayMs(gameState.cpuDifficulty, true));
  });
}

/* ==================== ADIVINA LA PELI (5s) & ADIVINA LA CANCIÓN (3s) ==================== */
function runMediaPreviewAndTurns(q) {
  const isMovie = currentRound.id === 'guessMovie';
  const durationSec = isMovie ? currentRound.config.sceneSeconds : currentRound.config.audioSeconds;
  const cat = getCategoryMeta(q.category);
  renderHud(gameState);

  if (isMovie) {
    let frameIdx = 0;
    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} Adivina la peli</span>
        <span>Escena: <strong id="media-countdown">${durationSec}</strong>s</span>
      </div>
      <div style="text-align:center; background:var(--bg-card); border-radius:20px; padding:2rem; border:2px solid var(--border-glow); max-width:640px; margin:0 auto; width:100%;">
        <div id="movie-frame" style="font-size:4.5rem; margin-bottom:0.8rem;">${q.sceneFrames[0]}</div>
        <p style="font-size:1.15rem; color:var(--text-muted);">${escapeHtml(q.sceneCaption)}</p>
      </div>
    `;
    const frameInterval = setInterval(() => {
      frameIdx = (frameIdx + 1) % q.sceneFrames.length;
      const el = document.getElementById('movie-frame');
      if (el) el.textContent = q.sceneFrames[frameIdx];
    }, 1250);

    let rem = durationSec;
    const cdInterval = setInterval(() => {
      rem--;
      const cd = document.getElementById('media-countdown');
      if (cd) cd.textContent = Math.max(0, rem);
      if (rem <= 0) {
        clearInterval(frameInterval);
        clearInterval(cdInterval);
        runMultipleChoiceTurn(q, currentRound.config.questionCount, currentRound.questionIndex);
      }
    }, 1000);
  } else {
    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">🎵 Adivina la canción</span>
        <span>Escuchá: <strong id="media-countdown">${durationSec}</strong>s</span>
      </div>
      <div style="text-align:center; background:var(--bg-card); border-radius:20px; padding:2rem; border:2px solid var(--border-glow); max-width:640px; margin:0 auto; width:100%;">
        <div style="font-size:4.5rem; margin-bottom:0.8rem;">🎧🎶</div>
        <p style="font-size:1.2rem; color:var(--accent); font-weight:700;">¡Prestá atención a la melodía!</p>
      </div>
    `;
    audio.playMelodySnippet(q.notes);
    let rem = durationSec;
    const cdInterval = setInterval(() => {
      rem--;
      const cd = document.getElementById('media-countdown');
      if (cd) cd.textContent = Math.max(0, rem);
      if (rem <= 0) {
        clearInterval(cdInterval);
        runMultipleChoiceTurn(q, currentRound.config.questionCount, currentRound.questionIndex);
      }
    }, 1000);
  }
}

/* ==================== INICIO RÁPIDO & CAMBIA CATEGORÍAS ==================== */
function runCategorySwapSelection({ chooser, choices }) {
  renderHud(gameState, chooser.id);
  dom.stage.innerHTML = `
    <div style="text-align:center;">
      <div class="turn-banner">${chooser.avatar} ${escapeHtml(chooser.name)} elige la categoría (+50% si acierta)</div>
      <h2 style="margin-bottom:1.2rem;">Elegí una categoría</h2>
      <div class="options-grid" style="max-width:650px; margin:0 auto;">
        ${choices.map((c) => `
          <button class="option-btn cat-choice-btn" data-cat="${c.id}" style="border-color:${c.color}; text-align:center;" type="button">
            <div style="font-size:2rem;">${c.icon}</div>
            <div>${c.name}</div>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  const pickCat = (catId) => {
    audio.playClick();
    const q = currentRound.siguientePregunta(catId);
    runMultipleChoiceTurn(q, currentRound.config.questionCount, currentRound.questionIndex);
  };

  if (chooser.isCpu) {
    scheduleCpu(() => {
      const rand = choices[Math.floor(Math.random() * choices.length)];
      pickCat(rand.id);
    }, 1000);
  } else {
    document.querySelectorAll('.cat-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => pickCat(btn.dataset.cat));
    });
  }
}

function runMultipleChoiceTurn(q, totalQ, qIdx) {
  const player = currentRound.getCurrentPlayer();
  if (!player) {
    revealMultipleChoice(q);
    return;
  }

  const cat = getCategoryMeta(q.category);
  applyStageCategoryTheme(q.category);
  renderHud(gameState, player.id);

  dom.stage.innerHTML = `
    <div class="question-header">
      <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
      <span>Pregunta ${qIdx + 1} / ${totalQ}</span>
    </div>
    <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:100%"></div></div>
    <div class="turn-banner">Turno de ${player.avatar} ${escapeHtml(player.name)}</div>
    <div class="question-prompt">${escapeHtml(q.prompt)}</div>
    <div class="options-grid">
      ${q.options.map((opt, idx) => `
        <button class="option-btn mc-opt" data-idx="${idx}" type="button">
          <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
          <span>${escapeHtml(opt)}</span>
        </button>
      `).join('')}
    </div>
  `;

  const submitAnswer = (choiceIdx) => {
    clearTimers();
    const res = currentRound.procesarRespuesta(player.id, choiceIdx, timeLeft, totalTime);
    audio.playClick();
    renderHud(gameState, player.id);

    if (res?.allAnswered) {
      revealMultipleChoice(q);
    } else {
      runMultipleChoiceTurn(q, totalQ, qIdx);
    }
  };

  startTimer(gameState.timePerQuestion, () => submitAnswer(-1));

  if (player.isCpu) {
    scheduleCpu(() => {
      const choice = cpuPickMultipleChoice(q, gameState.cpuDifficulty);
      submitAnswer(choice);
    }, cpuReactionDelayMs(gameState.cpuDifficulty));
  } else {
    document.querySelectorAll('.mc-opt').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(Number(btn.dataset.idx)));
    });
  }
}

function revealMultipleChoice(q) {
  clearTimers();
  audio.playCorrect();
  const cat = getCategoryMeta(q.category);
  applyStageCategoryTheme(q.category);
  dom.stage.innerHTML = `
    <div class="question-header">
      <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
      <span>Respuesta correcta</span>
    </div>
    <div class="question-prompt">${escapeHtml(q.prompt)}</div>
    <div class="options-grid">
      ${q.options.map((opt, idx) => `
        <button class="option-btn ${idx === q.correctIndex ? 'correct' : ''}" disabled type="button">
          <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
          <span>${escapeHtml(opt)}</span>
        </button>
      `).join('')}
    </div>
    <div class="fun-fact">💡 <strong>Dato curioso:</strong> ${escapeHtml(q.funFact)}</div>
    <div style="text-align:center; margin-top:1.2rem;">
      <button id="btn-mc-next" class="btn btn-primary" type="button">Continuar</button>
    </div>
  `;
  document.getElementById('btn-mc-next').addEventListener('click', () => {
    audio.playClick();
    runNextStepInRound();
  });
}

/* ==================== POR POCO & POR POCO BLITZ ==================== */
function runCloseCallQuestion(q) {
  const cat = getCategoryMeta(q.category);
  applyStageCategoryTheme(q.category);
  const isBlitz = currentRound.isBlitz;

  if (isBlitz) {
    const humanPlayers = gameState.players.filter((p) => !p.isCpu);
    blitzActivePlayerId = humanPlayers[0]?.id || null;

    const renderBlitz = () => {
      renderHud(gameState);
      dom.stage.innerHTML = `
        <div class="question-header">
          <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
          <span>Pregunta ${currentRound.questionIndex + 1} / ${currentRound.config.questionCount} (BLITZ)</span>
        </div>
        <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:100%"></div></div>
        <div class="question-prompt">${escapeHtml(q.prompt)}</div>
        <p style="text-align:center; color:var(--text-muted); margin-bottom:0.8rem;">
          ${currentRound.config.allowDuplicatePicks ? 'Si dos eligen la misma, ambos suman.' : 'Solo el más rápido se queda la opción.'}
        </p>
        <div class="options-grid">
          ${q.displayItems.map((item) => `
            <button class="option-btn cc-opt" data-id="${item.id}" type="button">${escapeHtml(item.text)}</button>
          `).join('')}
        </div>
        <div class="blitz-zones">
          ${humanPlayers.map((p) => {
        const picked = Boolean(currentRound.picks[p.id]);
        return `
              <button type="button" class="blitz-zone-card" data-pid="${p.id}" style="border-color:${p.color}; opacity:${picked ? 0.5 : 1}; background:${blitzActivePlayerId === p.id ? 'var(--bg-card-hover)' : 'var(--bg-dark)'}">
                ${p.avatar} ${escapeHtml(p.name)} ${picked ? '✅' : '(Activo)'}
              </button>
            `;
      }).join('')}
        </div>
      `;

      document.querySelectorAll('.blitz-zone-card').forEach((z) => {
        z.addEventListener('click', () => {
          blitzActivePlayerId = z.dataset.pid;
          renderBlitz();
        });
      });

      document.querySelectorAll('.cc-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!blitzActivePlayerId || currentRound.picks[blitzActivePlayerId]) return;
          const res = currentRound.procesarRespuesta(blitzActivePlayerId, btn.dataset.id);
          if (res) {
            audio.playClick();
            const nextHuman = humanPlayers.find((p) => !currentRound.picks[p.id]);
            blitzActivePlayerId = nextHuman?.id || null;
            if (res.allPicked) revealCloseCall(q);
            else renderBlitz();
          }
        });
      });
    };

    renderBlitz();
    startTimer(gameState.timePerQuestion, () => revealCloseCall(q));

    // CPUs eligen en paralelo
    gameState.players.filter((p) => p.isCpu).forEach((cpu) => {
      scheduleCpu(() => {
        const avail = currentRound.getAvailableItems();
        const itemId = cpuPickRanking(avail, gameState.cpuDifficulty);
        const res = currentRound.procesarRespuesta(cpu.id, itemId);
        if (res?.allPicked) revealCloseCall(q);
      }, cpuReactionDelayMs(gameState.cpuDifficulty, true));
    });
    return;
  }

  // Modo por turnos
  const player = currentRound.getCurrentPlayer();
  if (!player) {
    revealCloseCall(q);
    return;
  }
  renderHud(gameState, player.id);
  const availIds = new Set(currentRound.getAvailableItems().map((i) => i.id));

  dom.stage.innerHTML = `
    <div class="question-header">
      <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
      <span>Pregunta ${currentRound.questionIndex + 1} / ${currentRound.config.questionCount}</span>
    </div>
    <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:100%"></div></div>
    <div class="turn-banner">Turno de ${player.avatar} ${escapeHtml(player.name)}</div>
    <div class="question-prompt">${escapeHtml(q.prompt)}</div>
    <div class="options-grid">
      ${q.displayItems.map((item) => {
    const taken = !availIds.has(item.id);
    return `<button class="option-btn cc-opt ${taken ? 'taken' : ''}" data-id="${item.id}" ${taken ? 'disabled' : ''} type="button">${escapeHtml(item.text)}</button>`;
  }).join('')}
    </div>
  `;

  const pickItem = (itemId) => {
    clearTimers();
    const res = currentRound.procesarRespuesta(player.id, itemId);
    audio.playClick();
    if (res?.allPicked) revealCloseCall(q);
    else runCloseCallQuestion(q);
  };

  startTimer(gameState.timePerQuestion, () => revealCloseCall(q));

  if (player.isCpu) {
    scheduleCpu(() => {
      const avail = currentRound.getAvailableItems();
      pickItem(cpuPickRanking(avail, gameState.cpuDifficulty));
    }, cpuReactionDelayMs(gameState.cpuDifficulty));
  } else {
    document.querySelectorAll('.cc-opt:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => pickItem(btn.dataset.id));
    });
  }
}

function revealCloseCall(q) {
  clearTimers();
  renderHud(gameState);
  audio.playCorrect();
  dom.stage.innerHTML = `
    <h2 style="text-align:center; margin-bottom:1rem;">Ranking Real</h2>
    <div class="standings-list">
      ${q.orderedItems.map((item, idx) => {
    const choosers = gameState.players.filter((p) => currentRound.picks[p.id]?.itemId === item.id);
    return `
          <div class="standing-row" style="border-left-color:${idx === 0 ? 'var(--success)' : 'var(--accent)'}">
            <div><strong>#${idx + 1}</strong> ${escapeHtml(item.text)}</div>
            <div>${choosers.map((c) => `${c.avatar} (+${currentRound.picks[c.id].points})`).join(' ')}</div>
          </div>
        `;
  }).join('')}
    </div>
    <div class="fun-fact">💡 <strong>Dato curioso:</strong> ${escapeHtml(q.funFact)}</div>
    <div style="text-align:center; margin-top:1.2rem;">
      <button id="btn-cc-next" class="btn btn-primary" type="button">Continuar</button>
    </div>
  `;
  document.getElementById('btn-cc-next').addEventListener('click', () => {
    audio.playClick();
    runNextStepInRound();
  });
}

/* ==================== AGARRA LA BOLSA & BLITZ ==================== */
function runGrabBagQuestion(q) {
  const cat = getCategoryMeta(q.category);
  applyStageCategoryTheme(q.category);
  const isBlitz = currentRound.isBlitz;
  const humanPlayers = gameState.players.filter((p) => !p.isCpu);
  if (isBlitz && !blitzActivePlayerId) {
    blitzActivePlayerId = humanPlayers[0]?.id || null;
  }

  const renderBoard = () => {
    const activePlayer = isBlitz ? null : currentRound.getCurrentPlayer();
    renderHud(gameState, activePlayer?.id || null);

    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name}</span>
        <span>Encontradas: ${currentRound.correctFoundCount} / 8</span>
      </div>
      <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:100%"></div></div>
      ${!isBlitz && activePlayer ? `<div class="turn-banner">Turno de ${activePlayer.avatar} ${escapeHtml(activePlayer.name)}</div>` : '<div class="turn-banner">⚡ ¡Modo Blitz! Tocá las 8 correctas</div>'}
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>
      <div class="grab-grid">
        ${q.boardItems.map((item) => {
      const claim = currentRound.claimedBy[item.id];
      const cls = claim ? (claim.isCorrect ? 'claimed-correct' : 'claimed-wrong') : '';
      return `<button class="grab-cell ${cls}" data-id="${item.id}" ${claim ? 'disabled' : ''} type="button">${escapeHtml(item.text)}</button>`;
    }).join('')}
      </div>
      ${isBlitz && humanPlayers.length > 1 ? `
        <div class="blitz-zones">
          ${humanPlayers.map((p) => `
            <button type="button" class="blitz-zone-card" data-pid="${p.id}" style="border-color:${p.color}; background:${blitzActivePlayerId === p.id ? 'var(--bg-card-hover)' : 'var(--bg-dark)'}">
              ${p.avatar} ${escapeHtml(p.name)}
            </button>
          `).join('')}
        </div>
      ` : ''}
    `;

    if (isBlitz) {
      document.querySelectorAll('.blitz-zone-card').forEach((z) => {
        z.addEventListener('click', () => {
          blitzActivePlayerId = z.dataset.pid;
          renderBoard();
        });
      });
    }

    document.querySelectorAll('.grab-cell:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = isBlitz ? blitzActivePlayerId : activePlayer?.id;
        if (!pid) return;
        const res = currentRound.procesarRespuesta(pid, btn.dataset.id);
        if (!res) return;
        if (res.isCorrect) audio.playCorrect();
        else audio.playEliminate();

        if (res.questionEnded) revealGrabBag(q);
        else if (!isBlitz) nextTurnOrCpu();
        else renderBoard();
      });
    });
  };

  const nextTurnOrCpu = () => {
    renderBoard();
    const activePlayer = currentRound.getCurrentPlayer();
    if (activePlayer && activePlayer.isCpu) {
      scheduleCpu(() => {
        const avail = currentRound.getAvailableItems();
        const pick = cpuPickGrabBag(avail, gameState.cpuDifficulty);
        const res = currentRound.procesarRespuesta(activePlayer.id, pick);
        if (res?.isCorrect) audio.playCorrect();
        else audio.playEliminate();
        if (res?.questionEnded) revealGrabBag(q);
        else nextTurnOrCpu();
      }, cpuReactionDelayMs(gameState.cpuDifficulty));
    }
  };

  if (isBlitz) {
    renderBoard();
    startTimer(gameState.timePerQuestion, () => revealGrabBag(q));
    gameState.players.filter((p) => p.isCpu).forEach((cpu) => {
      const cpuLoop = () => {
        if (currentRound.correctFoundCount >= 8 || timeLeft <= 0) return;
        scheduleCpu(() => {
          if (currentRound.correctFoundCount >= 8 || timeLeft <= 0) return;
          const avail = currentRound.getAvailableItems();
          if (avail.length === 0) return;
          const pick = cpuPickGrabBag(avail, gameState.cpuDifficulty);
          const res = currentRound.procesarRespuesta(cpu.id, pick);
          if (res?.questionEnded) revealGrabBag(q);
          else {
            renderBoard();
            cpuLoop();
          }
        }, cpuReactionDelayMs(gameState.cpuDifficulty, true));
      };
      cpuLoop();
    });
  } else {
    startTimer(gameState.timePerQuestion * 2, () => revealGrabBag(q));
    nextTurnOrCpu();
  }
}

function revealGrabBag(q) {
  clearTimers();
  renderHud(gameState);
  dom.stage.innerHTML = `
    <h2 style="text-align:center; margin-bottom:1rem;">Respuestas del Tablero</h2>
    <div class="grab-grid">
      ${q.boardItems.map((item) => `
        <div class="grab-cell ${item.isCorrect ? 'claimed-correct' : 'claimed-wrong'}">${escapeHtml(item.text)}</div>
      `).join('')}
    </div>
    <div class="fun-fact">💡 <strong>Dato curioso:</strong> ${escapeHtml(q.funFact)}</div>
    <div style="text-align:center; margin-top:1.2rem;">
      <button id="btn-gb-next" class="btn btn-primary" type="button">Continuar</button>
    </div>
  `;
  document.getElementById('btn-gb-next').addEventListener('click', () => {
    audio.playClick();
    runNextStepInRound();
  });
}

/* ==================== RONDA FINAL ==================== */
function runFinalRoundCategory() {
  const cat = currentRound.getCurrentCategory();
  const q = currentRound.siguientePregunta();
  if (!q) return finishRound();

  const runTurn = () => {
    const player = currentRound.getCurrentPlayer();
    if (!player) {
      const outcome = currentRound.evaluateQuestionOutcome();
      if (outcome.soloGameOver) {
        finishRound();
      } else if (outcome.categoryFinished) {
        if (outcome.winnerId) audio.playWedge();
        renderHud(gameState);
        runNextStepInRound();
      } else {
        // Repreguntar en la misma categoría
        runFinalRoundCategory();
      }
      return;
    }

    renderHud(gameState, player.id);
    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} ${cat.name} (RONDA FINAL)</span>
        <span>${currentRound.isSoloMode ? `Vidas: ${'❤️'.repeat(currentRound.soloLives)}` : `En pie: ${currentRound.getStandingPlayers().length}`}</span>
      </div>
      <div class="timer-bar-wrap"><div id="timer-fill" class="timer-bar-fill" style="width:100%"></div></div>
      <div class="turn-banner">Turno de ${player.avatar} ${escapeHtml(player.name)}</div>
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>
      <div class="options-grid">
        ${q.options.map((opt, idx) => `
          <button class="option-btn fr-opt" data-idx="${idx}" type="button">
            <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>
    `;

    const submit = (choiceIdx) => {
      clearTimers();
      const res = currentRound.procesarRespuesta(player.id, choiceIdx);
      if (res?.isCorrect) audio.playCorrect();
      else audio.playEliminate();
      runTurn();
    };

    startTimer(CONFIG.FINAL_ROUND_TIME, () => submit(-1));

    if (player.isCpu) {
      scheduleCpu(() => {
        submit(cpuPickMultipleChoice(q, gameState.cpuDifficulty));
      }, cpuReactionDelayMs(gameState.cpuDifficulty));
    } else {
      document.querySelectorAll('.fr-opt').forEach((btn) => {
        btn.addEventListener('click', () => submit(Number(btn.dataset.idx)));
      });
    }
  };

  runTurn();
}

/* ==================== FIN DE RONDA, MUERTE SÚBITA Y VICTORIA ==================== */
function finishRound() {
  clearTimers();
  applyStageCategoryTheme(null);
  gameState.screen = STATES.ROUND_STANDINGS;
  const isFinal = gameState.roundIndex >= CONFIG.TOTAL_ROUNDS - 1;
  renderHud(gameState);

  renderRoundStandings({
    roundIndex: gameState.roundIndex,
    standings: gameState.getSortedStandings(),
    scoresBefore: gameState.roundScoresBefore,
    isFinal,
    onNext: () => {
      audio.playClick();
      if (isFinal) {
        if (gameState.hasTieForFirst()) {
          runSuddenDeath();
        } else {
          showVictory();
        }
      } else {
        gameState.roundIndex++;
        startCurrentRoundIntro();
      }
    },
  });
}

function runSuddenDeath() {
  gameState.screen = STATES.SUDDEN_DEATH;
  const tied = gameState.getTiedLeaders();
  const q = questionManager.getMultipleChoice({ roundNumber: 5 });
  const cat = getCategoryMeta(q.category);

  let idx = 0;
  const askNext = () => {
    if (idx >= tied.length) {
      showVictory();
      return;
    }
    const p = tied[idx];
    renderHud(gameState, p.id);
    dom.stage.innerHTML = `
      <div class="question-header">
        <span class="category-tag" style="background:${cat.color}">${cat.icon} MUERTE SÚBITA</span>
      </div>
      <div class="turn-banner">Desempate: ${p.avatar} ${escapeHtml(p.name)}</div>
      <div class="question-prompt">${escapeHtml(q.prompt)}</div>
      <div class="options-grid">
        ${q.options.map((opt, i) => `<button class="option-btn sd-opt" data-idx="${i}" type="button">${escapeHtml(opt)}</button>`).join('')}
      </div>
    `;

    const submit = (c) => {
      if (c === q.correctIndex) {
        audio.playCorrect();
        gameState.addPoints(p.id, 500);
        showVictory();
      } else {
        audio.playWrong();
        idx++;
        askNext();
      }
    };

    if (p.isCpu) {
      scheduleCpu(() => submit(cpuPickMultipleChoice(q, gameState.cpuDifficulty)), 1000);
    } else {
      document.querySelectorAll('.sd-opt').forEach((b) => b.addEventListener('click', () => submit(Number(b.dataset.idx))));
    }
  };
  askNext();
}

function showVictory() {
  clearTimers();
  applyStageCategoryTheme(null);
  gameState.screen = STATES.VICTORY;
  gameState.clearSave();
  audio.stopMusic();
  audio.playVictory();
  renderHud(gameState);

  renderVictory({
    standings: gameState.getSortedStandings(),
    onRematch: () => {
      audio.playClick();
      if (lastStartConfig) {
        questionManager.resetUsed([]);
        gameState.initNewGame(lastStartConfig);
        startCurrentRoundIntro();
      } else {
        showConfig();
      }
    },
    onMenu: () => {
      audio.playClick();
      showMenu();
    },
  });
}

/* ==================== TIMER ==================== */
function startTimer(seconds, onExpire) {
  clearInterval(timerInterval);
  totalTime = seconds;
  timeLeft = seconds;

  const updateTimerUi = () => {
    const fill = document.getElementById('timer-fill');
    if (fill) {
      fill.style.width = `${(timeLeft / totalTime) * 100}%`;
      fill.classList.toggle('urgent', timeLeft <= 5);
    }
  };

  updateTimerUi();

  timerInterval = setInterval(() => {
    if (gameState.isPaused) return;
    timeLeft = Math.max(0, timeLeft - 0.2);
    updateTimerUi();

    if (timeLeft <= 5 && timeLeft > 0 && Math.abs(timeLeft % 1) < 0.2) {
      audio.playTick(true);
    }
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      // Cortar inmediatamente cualquier interacción pendiente
      document.querySelectorAll('.option-btn, .grab-cell').forEach((b) => {
        b.disabled = true;
      });
      onExpire();
    }
  }, 200);
}

/* ==================== CONTROLES GLOBALES ==================== */
dom.btnSfx.addEventListener('click', () => {
  audio.setSfxEnabled(!audio.sfxEnabled);
  dom.btnSfx.classList.toggle('muted', !audio.sfxEnabled);
});

dom.btnMusic.addEventListener('click', () => {
  audio.setMusicEnabled(!audio.musicEnabled);
  dom.btnMusic.classList.toggle('muted', !audio.musicEnabled);
});

dom.btnPause.addEventListener('click', () => {
  gameState.isPaused = true;
  dom.pauseModal.classList.remove('hidden');
});

document.getElementById('btn-resume').addEventListener('click', () => {
  gameState.isPaused = false;
  dom.pauseModal.classList.add('hidden');
});

document.getElementById('btn-restart-match').addEventListener('click', () => {
  gameState.isPaused = false;
  dom.pauseModal.classList.add('hidden');
  if (lastStartConfig) {
    questionManager.resetUsed([]);
    gameState.initNewGame(lastStartConfig);
    startCurrentRoundIntro();
  } else {
    showMenu();
  }
});

document.getElementById('btn-exit-menu').addEventListener('click', () => {
  gameState.isPaused = false;
  dom.pauseModal.classList.add('hidden');
  audio.stopMusic();
  showMenu();
});

/* ==================== MODOS EN RED (MODO 1 Y MODO 2) ==================== */
let unsubNet = null;

function setupNetListener() {
  if (unsubNet) unsubNet();
  unsubNet = netClient.onMessage((msg) => {
    if (msg.type === 'error') {
      const errEl = document.getElementById('join-error');
      if (errEl) errEl.textContent = msg.message;
      else alert(msg.message);
      return;
    }

    if (msg.type === 'timer_tick') {
      const fill = document.getElementById('timer-fill');
      if (fill && msg.totalTime > 0) {
        fill.style.width = `${(msg.timeLeft / msg.totalTime) * 100}%`;
        fill.classList.toggle('urgent', msg.timeLeft <= 5);
      }
      return;
    }

    if (msg.type === 'controller_ack') {
      renderControllerNeutralAck(msg.message);
      return;
    }

    if (msg.type === 'state_update') {
      if (msg.role === 'host') {
        renderHostState(msg, {
          onStartMatch: () => netClient.send({ type: 'start_match' }),
          onHostNext: () => netClient.send({ type: 'host_next' }),
          onExit: () => {
            netClient.disconnect();
            showMenu();
          },
        });
      } else {
        renderPhoneState(msg, {
          onSelectCategory: (categoryId) => netClient.send({ type: 'select_category', categoryId }),
          onSubmitAnswer: (choiceIndex) => {
            audio.playClick();
            netClient.send({ type: 'submit_answer', choiceIndex });
          },
          onControllerReady: () => {
            audio.playClick();
            netClient.send({ type: 'controller_ready' });
          },
        });
      }
    }
  });
}

function startHostSetup(mode) {
  renderHostSetup({
    mode,
    onBack: () => showMenu(),
    onCreateRoom: async (settings) => {
      try {
        await netClient.connect();
        setupNetListener();
        netClient.send({ type: 'create_room', mode, settings });
      } catch {
        alert('No se pudo conectar con el servidor WebSocket. Ejecutá "npm start" y abrí el juego desde http://localhost:3000.');
      }
    },
  });
}

function startJoinFlow({ defaultRoom = '', isController = false }) {
  renderJoinScreen({
    defaultRoom,
    isController,
    onBack: () => showMenu(),
    onJoin: async ({ roomCode, name, avatar, isController: ctrl }) => {
      try {
        await netClient.connect();
        setupNetListener();
        netClient.send({
          type: 'join_room',
          roomCode,
          name,
          avatar,
          role: ctrl ? 'controller' : 'player',
        });
      } catch {
        const errEl = document.getElementById('join-error');
        if (errEl) errEl.textContent = 'No se pudo conectar con el servidor.';
      }
    },
  });
}

// Iniciar aplicación (detectar QR ?room=XXXX o sesión guardada)
const urlParams = new URLSearchParams(location.search);
const qrRoom = urlParams.get('room');
const qrRole = urlParams.get('role');

if (qrRoom) {
  startJoinFlow({ defaultRoom: qrRoom, isController: qrRole === 'controller' });
} else if (netClient.session) {
  netClient
    .connect()
    .then(() => {
      setupNetListener();
      netClient.send({
        type: 'reconnect',
        roomCode: netClient.session.roomCode,
        role: netClient.session.role,
        token: netClient.session.token,
      });
    })
    .catch(() => {
      netClient.saveSession(null);
      showMenu();
    });
} else {
  showMenu();
}
