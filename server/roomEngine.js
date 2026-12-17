// server/roomEngine.js
// Motor autoritativo del servidor para Modo 1 (celulares individuales) y Modo 2 (celular compartido).
// Reutiliza CONFIG, GameState y QuestionManager del proyecto.

import { CONFIG } from '../js/config.js';
import { GameState, STATES } from '../js/state.js';
import { QuestionManager, shuffleArray } from '../js/questions.js';

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

/**
 * Genera una permutación aleatoria de [0..n-1] distinta a prevPerm (cuando n > 1).
 */
function generateUniquePermutation(n, prevPerm = null) {
  const base = Array.from({ length: n }, (_, i) => i);
  if (n <= 1) return base;
  let perm = shuffleArray(base);
  let tries = 0;
  while (prevPerm && perm.every((v, i) => v === prevPerm[i]) && tries < 10) {
    perm = shuffleArray(base);
    tries++;
  }
  return perm;
}

export class RoomEngine {
  constructor(room) {
    this.room = room;
    this.gameState = new GameState();
    this.qm = new QuestionManager();

    this.phase = 'LOBBY'; // LOBBY | ROUND_INTRO | CATEGORY_PICK | QUESTION | HANDOFF | REVEAL | STANDINGS | VICTORY
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.questionAnswers = {}; // playerId -> { choiceIndex, isCorrect, points, timeLeft }
    this.turnOrder = [];
    this.turnCursor = 0;
    this.lastPermutation = null;
    this.activePermutation = null; // Modo 2: permutación del turno actual
    this.turnReady = false; // Modo 2: true cuando tocó "Soy [nombre], estoy listo"

    this.timerHandle = null;
    this.timeLeft = 0;
    this.totalTime = 30;
    this.categoryChoices = [];
    this.chooserId = null;

    // Para Ronda Final
    this.finalCatIndex = -1;
    this.finalStandingIds = new Set();
  }

  initFromSettings() {
    const s = this.room.settings || {};
    const time = Number(s.timePerQuestion) || CONFIG.DEFAULT_TIME;
    const activeCats = s.activeCategories?.length ? s.activeCategories : CONFIG.CATEGORIES.map((c) => c.id);
    this.turnOrderMode = s.turnOrderMode === 'fixed' ? 'fixed' : 'rotating';

    this.qm.setActiveCategories(activeCats);
    this.qm.resetUsed([]);

    // En Modo 1 usamos los jugadores conectados en room.players.
    // En Modo 2 usamos la lista de nombres cargada en settings.playerNames.
    const playersCfg = this.room.players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      color: p.color || CONFIG.PLAYER_COLORS[idx % CONFIG.PLAYER_COLORS.length],
      avatar: p.avatar || CONFIG.PLAYER_AVATARS[idx % CONFIG.PLAYER_AVATARS.length],
      isCpu: false,
    }));

    this.gameState.timePerQuestion = time;
    this.gameState.activeCategories = activeCats;
    this.gameState.players = playersCfg.map((p) => ({
      ...p,
      score: 0,
      wedges: [],
      eliminated: false,
      stats: { correct: 0, wrong: 0, streak: 0, bestStreak: 0, byCategory: {}, roundPoints: [0, 0, 0, 0, 0] },
    }));

    // Rondas 2, 3, 4 sorteadas entre los estilos compatibles con sala remota
    const middlePool = shuffleArray([
      'categorySwap',
      'speedKahoot',
      'guessMovie',
      'closeCall',
    ]);
    this.gameState.roundSchedule = [
      'quickStart',
      middlePool[0],
      middlePool[1],
      middlePool[2],
      'finalRound',
    ];
    this.gameState.roundIndex = 0;
    this.gameState.snapshotRoundScores();
  }

  startMatch() {
    this.initFromSettings();
    this.enterRoundIntro();
  }

  clearTimer() {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }

  startTimer(seconds, onExpire) {
    this.clearTimer();
    this.totalTime = seconds;
    this.timeLeft = seconds;
    this.timerHandle = setInterval(() => {
      this.timeLeft = Math.max(0, this.timeLeft - 0.5);
      this.broadcastTick();
      if (this.timeLeft <= 0) {
        this.clearTimer();
        onExpire();
      }
    }, 500);
  }

  getCurrentRoundId() {
    return this.gameState.getCurrentRoundId();
  }

  getCurrentRoundConfig() {
    return CONFIG.ROUNDS[this.getCurrentRoundId()];
  }

  enterRoundIntro() {
    this.clearTimer();
    this.phase = 'ROUND_INTRO';
    this.questionIndex = -1;
    this.finalCatIndex = -1;
    this.gameState.snapshotRoundScores();
    this.gameState.players.forEach((p) => (p.eliminated = false));
    this.broadcastState();
  }

  nextStepFromHost() {
    if (this.phase === 'ROUND_INTRO') {
      this.advanceQuestion();
    } else if (this.phase === 'REVEAL') {
      this.advanceAfterReveal();
    } else if (this.phase === 'STANDINGS') {
      if (this.gameState.roundIndex >= CONFIG.TOTAL_ROUNDS - 1) {
        this.phase = 'VICTORY';
        this.room.finishedAt = Date.now();
        this.broadcastState();
      } else {
        this.gameState.roundIndex++;
        this.enterRoundIntro();
      }
    }
  }

  advanceAfterReveal() {
    const rId = this.getCurrentRoundId();
    if (rId === 'finalRound') {
      const cat = CONFIG.CATEGORIES[this.finalCatIndex];
      const standing = this.gameState.players.filter((p) => this.finalStandingIds.has(p.id));
      const wrong = standing.filter((p) => !this.questionAnswers[p.id]?.isCorrect);
      const correct = standing.filter((p) => this.questionAnswers[p.id]?.isCorrect);

      if (correct.length > 0) {
        wrong.forEach((p) => {
          this.finalStandingIds.delete(p.id);
          p.eliminated = true;
        });
      }
      const remaining = this.gameState.players.filter((p) => this.finalStandingIds.has(p.id));
      if (remaining.length === 1) {
        const winner = remaining[0];
        this.gameState.addPoints(winner.id, CONFIG.ROUNDS.finalRound.wedgeBonus * this.gameState.getCurrentMultiplier(), cat.id);
        this.gameState.awardWedge(winner.id, cat.id);
        this.startNextFinalCategory();
      } else if (remaining.length === 0 || correct.length === 0) {
        // Repreguntar misma categoría
        this.loadFinalQuestion(cat);
      } else {
        this.loadFinalQuestion(cat);
      }
      return;
    }

    const totalQ = this.getCurrentRoundConfig().questionCount || 5;
    if (this.questionIndex + 1 >= totalQ) {
      this.phase = 'STANDINGS';
      this.broadcastState();
    } else {
      this.advanceQuestion();
    }
  }

  advanceQuestion() {
    const rId = this.getCurrentRoundId();
    if (rId === 'finalRound') {
      this.startNextFinalCategory();
      return;
    }

    this.questionIndex++;
    const roundNum = this.gameState.roundIndex + 1;

    if (rId === 'categorySwap') {
      // Elige categoría el jugador con menor puntaje
      let minScore = Infinity;
      let lowest = this.gameState.players[0];
      this.gameState.players.forEach((p) => {
        if (p.score < minScore) {
          minScore = p.score;
          lowest = p;
        }
      });
      this.chooserId = lowest.id;
      const pool = CONFIG.CATEGORIES.filter((c) => this.gameState.activeCategories.includes(c.id));
      this.categoryChoices = shuffleArray(pool).slice(0, Math.min(3, pool.length));
      this.phase = 'CATEGORY_PICK';
      this.broadcastState();
      return;
    }

    if (rId === 'closeCall') {
      const rk = this.qm.getRanking({ roundNumber: roundNum });
      this.currentQuestion = {
        ...rk,
        options: rk.displayItems.map((i) => i.text),
        // En ranking el mejor tiene rankIndex 0
        rankMap: rk.displayItems.map((i) => i.rankIndex),
      };
    } else if (rId === 'guessMovie') {
      this.currentQuestion = this.qm.getMovieQuestion({ roundNumber: roundNum });
    } else {
      this.currentQuestion = this.qm.getMultipleChoice({ roundNumber: roundNum });
    }

    this.beginQuestionPhase();
  }

  selectCategory(playerId, categoryId) {
    if (this.phase !== 'CATEGORY_PICK') return;
    if (this.room.mode === 'phones' && playerId !== this.chooserId) return;
    this.currentQuestion = this.qm.getMultipleChoice({
      category: categoryId,
      roundNumber: this.gameState.roundIndex + 1,
    });
    this.beginQuestionPhase();
  }

  startNextFinalCategory() {
    this.finalCatIndex++;
    if (this.finalCatIndex >= CONFIG.CATEGORIES.length) {
      this.phase = 'STANDINGS';
      this.broadcastState();
      return;
    }
    this.finalStandingIds = new Set(this.gameState.players.map((p) => p.id));
    this.gameState.players.forEach((p) => (p.eliminated = false));
    this.loadFinalQuestion(CONFIG.CATEGORIES[this.finalCatIndex]);
  }

  loadFinalQuestion(cat) {
    this.currentQuestion = this.qm.getMultipleChoice({
      category: cat.id,
      roundNumber: 5,
    });
    this.beginQuestionPhase();
  }

  beginQuestionPhase() {
    this.questionAnswers = {};
    this.lastPermutation = null;

    // Armar orden de turnos (para Modo 2)
    const activePlayers =
      this.getCurrentRoundId() === 'finalRound'
        ? this.gameState.players.filter((p) => this.finalStandingIds.has(p.id))
        : [...this.gameState.players];

    const n = activePlayers.length;
    const offset = this.turnOrderMode === 'rotating' && n > 0 ? Math.max(0, this.questionIndex) % n : 0;
    this.turnOrder = [];
    for (let i = 0; i < n; i++) {
      this.turnOrder.push(activePlayers[(offset + i) % n]);
    }
    this.turnCursor = 0;

    if (this.room.mode === 'shared') {
      this.prepareSharedTurn();
    } else {
      this.phase = 'QUESTION';
      const secs = this.getCurrentRoundId() === 'finalRound' ? CONFIG.FINAL_ROUND_TIME : this.gameState.timePerQuestion;
      this.startTimer(secs, () => this.revealQuestion());
      this.broadcastState();
    }
  }

  prepareSharedTurn() {
    this.clearTimer();
    if (this.turnCursor >= this.turnOrder.length) {
      this.revealQuestion();
      return;
    }
    const optCount = this.currentQuestion.options.length;
    this.activePermutation = generateUniquePermutation(optCount, this.lastPermutation);
    this.lastPermutation = this.activePermutation;
    this.turnReady = false;
    this.phase = 'HANDOFF';
    this.broadcastState();
  }

  confirmSharedReady() {
    if (this.room.mode !== 'shared' || this.phase !== 'HANDOFF') return;
    this.turnReady = true;
    this.phase = 'QUESTION';
    const secs = this.getCurrentRoundId() === 'finalRound' ? CONFIG.FINAL_ROUND_TIME : this.gameState.timePerQuestion;
    this.startTimer(secs, () => {
      // Si se acaba el tiempo en el turno de alguien, pasa al siguiente turno
      const currentP = this.turnOrder[this.turnCursor];
      if (currentP && !this.questionAnswers[currentP.id]) {
        this.questionAnswers[currentP.id] = { choiceIndex: -1, isCorrect: false, points: 0 };
        this.gameState.recordAnswer(currentP.id, false, this.currentQuestion.category);
      }
      this.turnCursor++;
      this.prepareSharedTurn();
    });
    this.broadcastState();
  }

  submitAnswer(playerId, rawIndex) {
    if (this.phase !== 'QUESTION' || !this.currentQuestion) return;

    if (this.room.mode === 'shared') {
      const currentP = this.turnOrder[this.turnCursor];
      if (!currentP) return;
      const originalIndex = this.activePermutation ? this.activePermutation[rawIndex] : rawIndex;
      this.recordPlayerChoice(currentP.id, originalIndex);

      // Pantalla neutra inmediata en el celular, luego traspaso al siguiente
      this.clearTimer();
      sendJson(this.room.controllerWs, {
        type: 'controller_ack',
        message: 'Respuesta registrada',
      });

      this.turnCursor++;
      setTimeout(() => {
        if (this.phase === 'QUESTION') {
          this.prepareSharedTurn();
        }
      }, 650);
      return;
    }

    // Modo 1: teléfonos individuales
    if (this.questionAnswers[playerId]) return;
    if (this.getCurrentRoundId() === 'finalRound' && !this.finalStandingIds.has(playerId)) return;

    this.recordPlayerChoice(playerId, rawIndex);
    this.broadcastState();

    const expectedCount =
      this.getCurrentRoundId() === 'finalRound'
        ? this.finalStandingIds.size
        : this.gameState.players.filter((p) => {
            const rp = this.room.players.find((r) => r.id === p.id);
            return rp && rp.connected;
          }).length;

    if (Object.keys(this.questionAnswers).length >= Math.max(1, expectedCount)) {
      this.revealQuestion();
    }
  }

  recordPlayerChoice(playerId, choiceIndex) {
    const rId = this.getCurrentRoundId();
    const mult = this.gameState.getCurrentMultiplier();
    let isCorrect = false;
    let points = 0;

    if (rId === 'closeCall') {
      const rankIdx = this.currentQuestion.rankMap?.[choiceIndex] ?? 4;
      const baseVal = CONFIG.ROUNDS.closeCall.baseValues[this.questionIndex] || 50;
      const rankPts = CONFIG.ROUNDS.closeCall.rankPoints[rankIdx] || 1;
      points = baseVal * rankPts * mult;
      isCorrect = rankIdx <= 1;
    } else {
      isCorrect = choiceIndex === this.currentQuestion.correctIndex;
      if (isCorrect) {
        if (rId === 'speedKahoot') {
          const maxBase = CONFIG.ROUNDS.speedKahoot.maxBasePoints[this.questionIndex] || 400;
          const minBase = CONFIG.ROUNDS.speedKahoot.minPoints || 50;
          const ratio = this.totalTime > 0 ? Math.max(0, Math.min(1, this.timeLeft / this.totalTime)) : 0;
          points = Math.round(minBase + (maxBase - minBase) * Math.pow(ratio, 2)) * mult;
        } else if (rId === 'finalRound') {
          points = CONFIG.ROUNDS.finalRound.correctPoints * mult;
        } else {
          const base = (this.getCurrentRoundConfig().basePoints?.[this.questionIndex]) || 100;
          const speedRatio = this.totalTime > 0 ? Math.max(0, this.timeLeft / this.totalTime) : 0;
          let pts = (base + Math.round(50 * speedRatio)) * mult;
          if (rId === 'categorySwap' && playerId === this.chooserId) {
            pts = Math.round(pts * CONFIG.ROUNDS.categorySwap.chooserBonusMultiplier);
          }
          points = pts;
        }
      }
    }

    this.questionAnswers[playerId] = { choiceIndex, isCorrect, points };
    this.gameState.recordAnswer(playerId, isCorrect, this.currentQuestion.category);
    if (points > 0) {
      this.gameState.addPoints(playerId, points, this.currentQuestion.category);
    }
  }

  revealQuestion() {
    this.clearTimer();
    this.phase = 'REVEAL';
    this.broadcastState();
  }

  // ==================== SERIALIZACIÓN SEGURA (ANTI-TRAMPA) ====================
  buildHostPayload() {
    const rId = this.getCurrentRoundId();
    const rCfg = this.getCurrentRoundConfig();
    const currentTurnPlayer = this.turnOrder[this.turnCursor] || null;

    let safeQuestion = null;
    if (this.currentQuestion) {
      safeQuestion = {
        id: this.currentQuestion.id,
        category: this.currentQuestion.category,
        prompt: this.currentQuestion.prompt,
        sceneFrames: this.currentQuestion.sceneFrames || null,
        sceneCaption: this.currentQuestion.sceneCaption || null,
        // En Modo 2 durante la pregunta NO mostramos el orden de las opciones en el host
        options:
          this.room.mode === 'shared' && this.phase !== 'REVEAL'
            ? null
            : this.currentQuestion.options,
        // Solo enviamos respuesta correcta y funFact en REVEAL
        correctIndex: this.phase === 'REVEAL' ? this.currentQuestion.correctIndex : null,
        orderedItems: this.phase === 'REVEAL' && this.currentQuestion.orderedItems ? this.currentQuestion.orderedItems : null,
        funFact: this.phase === 'REVEAL' ? this.currentQuestion.funFact : null,
      };
    }

    return {
      type: 'state_update',
      role: 'host',
      roomCode: this.room.code,
      mode: this.room.mode,
      phase: this.phase,
      roundIndex: this.gameState.roundIndex,
      roundId: rId,
      roundName: rCfg.name,
      roundIcon: rCfg.icon,
      roundDescription: rCfg.description,
      multiplier: this.gameState.getCurrentMultiplier(),
      questionIndex: this.questionIndex,
      totalQuestions: rCfg.questionCount || 6,
      timeLeft: this.timeLeft,
      totalTime: this.totalTime,
      players: this.phase === 'LOBBY'
        ? this.room.players.map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, connected: p.connected, score: 0, wedges: [] }))
        : this.gameState.players.map((p) => ({
            ...p,
            connected: this.room.players.find((rp) => rp.id === p.id)?.connected ?? true,
          })),
      controllerConnected: Boolean(this.room.controllerWs && this.room.controllerWs.readyState === 1),
      chooserId: this.chooserId,
      categoryChoices: this.categoryChoices,
      currentTurnPlayer: currentTurnPlayer ? { id: currentTurnPlayer.id, name: currentTurnPlayer.name, avatar: currentTurnPlayer.avatar, color: currentTurnPlayer.color } : null,
      answeredIds: Object.keys(this.questionAnswers),
      answersReveal: this.phase === 'REVEAL' ? this.questionAnswers : null,
      scoresBefore: this.gameState.roundScoresBefore,
      question: safeQuestion,
    };
  }

  buildPhonePayload(player) {
    const rId = this.getCurrentRoundId();
    const myAnswer = this.questionAnswers[player.id] || null;
    const gsPlayer = this.gameState.players.find((p) => p.id === player.id) || player;

    return {
      type: 'state_update',
      role: 'player',
      roomCode: this.room.code,
      mode: 'phones',
      phase: this.phase,
      player: { id: gsPlayer.id, name: gsPlayer.name, color: gsPlayer.color, avatar: gsPlayer.avatar, score: gsPlayer.score, eliminated: gsPlayer.eliminated },
      roundId: rId,
      roundName: this.getCurrentRoundConfig().name,
      timeLeft: this.timeLeft,
      totalTime: this.totalTime,
      isChooser: this.chooserId === player.id,
      categoryChoices: this.chooserId === player.id ? this.categoryChoices : [],
      hasAnswered: Boolean(myAnswer),
      myResult: this.phase === 'REVEAL' ? myAnswer : null,
      options: this.currentQuestion && this.phase === 'QUESTION' ? this.currentQuestion.options : null,
      prompt: this.currentQuestion && this.phase === 'QUESTION' ? this.currentQuestion.prompt : null,
    };
  }

  buildControllerPayload() {
    const currentTurnPlayer = this.turnOrder[this.turnCursor] || null;
    let permutedOptions = null;
    if (this.phase === 'QUESTION' && this.currentQuestion && this.activePermutation) {
      permutedOptions = this.activePermutation.map((origIdx) => this.currentQuestion.options[origIdx]);
    }

    return {
      type: 'state_update',
      role: 'controller',
      roomCode: this.room.code,
      mode: 'shared',
      phase: this.phase,
      roundId: this.getCurrentRoundId(),
      roundName: this.getCurrentRoundConfig().name,
      timeLeft: this.timeLeft,
      totalTime: this.totalTime,
      currentTurnPlayer: currentTurnPlayer ? { id: currentTurnPlayer.id, name: currentTurnPlayer.name, avatar: currentTurnPlayer.avatar, color: currentTurnPlayer.color } : null,
      isChooser: this.phase === 'CATEGORY_PICK',
      categoryChoices: this.phase === 'CATEGORY_PICK' ? this.categoryChoices : [],
      prompt: this.phase === 'QUESTION' && this.currentQuestion ? this.currentQuestion.prompt : null,
      options: permutedOptions,
    };
  }

  broadcastTick() {
    const tick = { type: 'timer_tick', timeLeft: this.timeLeft, totalTime: this.totalTime };
    sendJson(this.room.hostWs, tick);
    if (this.room.mode === 'phones') {
      this.room.players.forEach((p) => sendJson(p.ws, tick));
    } else if (this.room.mode === 'shared') {
      sendJson(this.room.controllerWs, tick);
    }
  }

  broadcastState() {
    sendJson(this.room.hostWs, this.buildHostPayload());
    if (this.room.mode === 'phones') {
      this.room.players.forEach((p) => sendJson(p.ws, this.buildPhonePayload(p)));
    } else if (this.room.mode === 'shared') {
      sendJson(this.room.controllerWs, this.buildControllerPayload());
    }
  }
}
