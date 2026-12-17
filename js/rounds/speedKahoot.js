// js/rounds/speedKahoot.js
// Estilo: Contrarreloj (estilo Kahoot). Puntaje no lineal según velocidad de respuesta.

import { CONFIG } from '../config.js';
import { questionManager } from '../questions.js';

export class SpeedKahootRound {
  constructor() {
    this.id = 'speedKahoot';
    this.config = CONFIG.ROUNDS.speedKahoot;
  }

  init(gameState) {
    this.gameState = gameState;
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.answers = {}; // { playerId: { choiceIndex, timeLeft, isCorrect, points } }
  }

  siguientePregunta() {
    this.questionIndex++;
    if (this.questionIndex >= this.config.questionCount) return null;

    this.currentQuestion = questionManager.getMultipleChoice({
      roundNumber: this.gameState.roundIndex + 1,
    });
    this.answers = {};
    return this.currentQuestion;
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

    const allAnswered = Object.keys(this.answers).length >= this.gameState.players.length;
    return { isCorrect, points, allAnswered };
  }

  /**
   * Curva cuadrática no lineal estilo Kahoot:
   * Responder muy rápido da casi el máximo; responder sobre el final da el mínimo.
   */
  calcularPuntos({ isCorrect, timeLeft = 0, totalTime = 30 }) {
    if (!isCorrect) return 0;
    const maxBase = this.config.maxBasePoints[this.questionIndex] || 400;
    const minBase = this.config.minPoints || 50;
    const ratio = totalTime > 0 ? Math.max(0, Math.min(1, timeLeft / totalTime)) : 0;
    const curved = minBase + (maxBase - minBase) * Math.pow(ratio, 2);
    return Math.round(curved) * this.gameState.getCurrentMultiplier();
  }

  terminada() {
    return this.questionIndex >= this.config.questionCount;
  }
}
