// js/rounds/quickStart.js
// Ronda 1: Inicio rápido (opción múltiple por turnos, 5 preguntas, valor creciente + bonus de velocidad).

import { CONFIG } from '../config.js';
import { questionManager } from '../questions.js';

export class QuickStartRound {
  constructor() {
    this.id = 'quickStart';
    this.config = CONFIG.ROUNDS.quickStart;
  }

  init(gameState) {
    this.gameState = gameState;
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.answers = {}; // { playerId: { choiceIndex, timeLeft, isCorrect, points } }
    this.turnPlayerIndex = 0;
  }

  siguientePregunta() {
    this.questionIndex++;
    if (this.terminada()) return null;

    this.currentQuestion = questionManager.getMultipleChoice({
      roundNumber: this.gameState.roundIndex + 1,
    });
    this.answers = {};
    this.turnPlayerIndex = 0;
    return this.currentQuestion;
  }

  getCurrentPlayer() {
    return this.gameState.players[this.turnPlayerIndex] || null;
  }

  procesarRespuesta(playerId, choiceIndex, timeLeft = 0, totalTime = 30) {
    if (!this.currentQuestion || this.answers[playerId]) return null;
    const isCorrect = choiceIndex === this.currentQuestion.correctIndex;
    const points = this.calcularPuntos({ isCorrect, timeLeft, totalTime });

    this.answers[playerId] = { choiceIndex, timeLeft, isCorrect, points };
    this.gameState.recordAnswer(playerId, isCorrect, this.currentQuestion.category);
    if (points > 0) {
      this.gameState.addPoints(playerId, points, this.currentQuestion.category);
    }

    this.turnPlayerIndex++;
    return {
      isCorrect,
      points,
      allAnswered: this.turnPlayerIndex >= this.gameState.players.length,
    };
  }

  calcularPuntos({ isCorrect, timeLeft = 0, totalTime = 30 }) {
    if (!isCorrect) return 0;
    const base = this.config.basePoints[this.questionIndex] || 100;
    const mult = this.gameState.getCurrentMultiplier();
    const speedRatio = totalTime > 0 ? Math.max(0, timeLeft / totalTime) : 0;
    const speedBonus = Math.round(this.config.speedBonusMax * speedRatio);
    return (base + speedBonus) * mult;
  }

  terminada() {
    return this.questionIndex >= this.config.questionCount - 1 &&
      this.turnPlayerIndex >= this.gameState.players.length;
  }

  isRoundOver() {
    return this.questionIndex >= this.config.questionCount;
  }
}
