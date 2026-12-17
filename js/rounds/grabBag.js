// js/rounds/grabBag.js
// Estilos: "Agarra la bolsa" (turnos, tablero 4x4, 8 correctas) y "Agarra la bolsa Blitz" (tiempo real).

import { CONFIG } from '../config.js';
import { questionManager } from '../questions.js';

export class GrabBagRound {
  constructor(isBlitz = false) {
    this.isBlitz = isBlitz;
    this.id = isBlitz ? 'grabBagBlitz' : 'grabBag';
    this.config = isBlitz ? CONFIG.ROUNDS.grabBagBlitz : CONFIG.ROUNDS.grabBag;
  }

  init(gameState) {
    this.gameState = gameState;
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.claimedBy = {}; // { itemId: { playerId, isCorrect } }
    this.eliminatedIds = new Set();
    this.lockouts = {}; // { playerId: timestampUntil } para Blitz
    this.turnOrder = [];
    this.turnCursor = 0;
    this.correctFoundCount = 0;
  }

  siguientePregunta() {
    this.questionIndex++;
    if (this.questionIndex >= this.config.questionCount) return null;

    this.currentQuestion = questionManager.getList({
      roundNumber: this.gameState.roundIndex + 1,
    });
    this.claimedBy = {};
    this.eliminatedIds = new Set();
    this.lockouts = {};
    this.correctFoundCount = 0;

    // Resetear estado eliminado visual en jugadores
    this.gameState.players.forEach((p) => {
      p.eliminated = false;
    });

    const n = this.gameState.players.length;
    const offset = this.questionIndex % n;
    this.turnOrder = [];
    for (let i = 0; i < n; i++) {
      this.turnOrder.push(this.gameState.players[(offset + i) % n]);
    }
    this.turnCursor = 0;
    return this.currentQuestion;
  }

  getCurrentPlayer() {
    if (this.isBlitz) return null;
    const activePlayers = this.turnOrder.filter((p) => !this.eliminatedIds.has(p.id));
    if (activePlayers.length === 0) return null;
    // Avanzar cursor hasta encontrar un jugador no eliminado
    for (let i = 0; i < this.turnOrder.length; i++) {
      const candidate = this.turnOrder[(this.turnCursor + i) % this.turnOrder.length];
      if (!this.eliminatedIds.has(candidate.id)) {
        this.turnCursor = (this.turnCursor + i) % this.turnOrder.length;
        return candidate;
      }
    }
    return null;
  }

  isPlayerLockedOut(playerId) {
    if (!this.isBlitz) return false;
    const until = this.lockouts[playerId] || 0;
    return Date.now() < until;
  }

  getAvailableItems() {
    if (!this.currentQuestion) return [];
    return this.currentQuestion.boardItems.filter((item) => !this.claimedBy[item.id]);
  }

  procesarRespuesta(playerId, itemId) {
    if (!this.currentQuestion || this.claimedBy[itemId]) return null;
    if (!this.isBlitz && this.eliminatedIds.has(playerId)) return null;
    if (this.isBlitz && this.isPlayerLockedOut(playerId)) return null;

    const item = this.currentQuestion.boardItems.find((i) => i.id === itemId);
    if (!item) return null;

    this.claimedBy[itemId] = { playerId, isCorrect: item.isCorrect };

    let points = 0;
    if (item.isCorrect) {
      this.correctFoundCount++;
      const isLast = this.correctFoundCount === 8;
      points = this.calcularPuntos(true, isLast);
      this.gameState.recordAnswer(playerId, true, this.currentQuestion.category);
      this.gameState.addPoints(playerId, points, this.currentQuestion.category);
    } else {
      this.gameState.recordAnswer(playerId, false, this.currentQuestion.category);
      if (this.isBlitz) {
        points = -(this.config.wrongPenaltyPoints * this.gameState.getCurrentMultiplier());
        this.gameState.addPoints(playerId, points, this.currentQuestion.category);
        this.lockouts[playerId] = Date.now() + this.config.wrongLockoutSeconds * 1000;
      } else {
        this.eliminatedIds.add(playerId);
        const p = this.gameState.players.find((pl) => pl.id === playerId);
        if (p) p.eliminated = true;
      }
    }

    if (!this.isBlitz) {
      this.turnCursor = (this.turnCursor + 1) % this.turnOrder.length;
    }

    const activeCount = this.gameState.players.length - this.eliminatedIds.size;
    const questionEnded =
      this.correctFoundCount >= 8 ||
      (!this.isBlitz && activeCount === 0);

    return {
      item,
      isCorrect: item.isCorrect,
      points,
      questionEnded,
    };
  }

  calcularPuntos(isCorrect, isLast = false) {
    if (!isCorrect) return 0;
    const base = this.config.basePointsPerPick[this.questionIndex] || 100;
    const mult = this.gameState.getCurrentMultiplier();
    const bonus = isLast ? this.config.lastCorrectBonus : 0;
    return (base + bonus) * mult;
  }

  terminada() {
    return this.questionIndex >= this.config.questionCount;
  }
}
