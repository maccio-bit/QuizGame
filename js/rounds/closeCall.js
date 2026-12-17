// js/rounds/closeCall.js
// Estilos: "Por poco" (por turnos, sin repetir) y "Por poco Blitz" (simultáneo).

import { CONFIG } from '../config.js';
import { questionManager } from '../questions.js';

export class CloseCallRound {
  constructor(isBlitz = false) {
    this.isBlitz = isBlitz;
    this.id = isBlitz ? 'closeCallBlitz' : 'closeCall';
    this.config = isBlitz ? CONFIG.ROUNDS.closeCallBlitz : CONFIG.ROUNDS.closeCall;
  }

  init(gameState) {
    this.gameState = gameState;
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.picks = {}; // { playerId: { itemId, rankIndex, points } }
    this.turnOrder = [];
    this.turnCursor = 0;
  }

  siguientePregunta() {
    this.questionIndex++;
    if (this.questionIndex >= this.config.questionCount) return null;

    this.currentQuestion = questionManager.getRanking({
      roundNumber: this.gameState.roundIndex + 1,
    });
    this.picks = {};

    // Rotar el orden de inicio en cada pregunta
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
    return this.turnOrder[this.turnCursor] || null;
  }

  getAvailableItems() {
    if (!this.currentQuestion) return [];
    if (this.isBlitz) {
      return this.currentQuestion.displayItems;
    }
    const takenIds = new Set(Object.values(this.picks).map((p) => p.itemId));
    return this.currentQuestion.displayItems.filter((item) => !takenIds.has(item.id));
  }

  procesarRespuesta(playerId, itemId) {
    if (!this.currentQuestion || this.picks[playerId]) return null;

    // En modo por turnos, no se puede repetir
    if (!this.isBlitz) {
      const alreadyTaken = Object.values(this.picks).some((p) => p.itemId === itemId);
      if (alreadyTaken) return null;
    } else if (!this.config.allowDuplicatePicks) {
      const alreadyTaken = Object.values(this.picks).some((p) => p.itemId === itemId);
      if (alreadyTaken) return null;
    }

    const item = this.currentQuestion.displayItems.find((i) => i.id === itemId);
    if (!item) return null;

    const points = this.calcularPuntos(item.rankIndex);
    this.picks[playerId] = {
      itemId,
      rankIndex: item.rankIndex,
      points,
    };

    // Consideramos acierto si eligió top 2 (rankIndex 0 o 1) para estadísticas
    this.gameState.recordAnswer(playerId, item.rankIndex <= 1, this.currentQuestion.category);
    this.gameState.addPoints(playerId, points, this.currentQuestion.category);

    if (!this.isBlitz) {
      this.turnCursor++;
    }

    const allPicked = Object.keys(this.picks).length >= this.gameState.players.length;
    return {
      item,
      points,
      allPicked,
    };
  }

  calcularPuntos(rankIndex) {
    const baseVal = this.config.baseValues[this.questionIndex] || 50;
    const rankPts = this.config.rankPoints[rankIndex] || 1;
    const mult = this.gameState.getCurrentMultiplier();
    return baseVal * rankPts * mult;
  }

  terminada() {
    return this.questionIndex >= this.config.questionCount;
  }
}
