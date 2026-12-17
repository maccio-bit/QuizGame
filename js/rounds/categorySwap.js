// js/rounds/categorySwap.js
// Estilo: Cambia categorías. Antes de cada pregunta, el jugador de turno elige entre 3 categorías.
// Si acierta la pregunta de su categoría elegida, gana +50% extra.

import { CONFIG } from '../config.js';
import { questionManager, shuffleArray } from '../questions.js';

export class CategorySwapRound {
  constructor() {
    this.id = 'categorySwap';
    this.config = CONFIG.ROUNDS.categorySwap;
  }

  init(gameState) {
    this.gameState = gameState;
    this.questionIndex = -1;
    this.currentQuestion = null;
    this.answers = {};
    this.turnPlayerIndex = 0;
    this.chooserIndex = 0; // Jugador que elige categoría en esta pregunta (rota)
    this.chosenCategory = null;
    this.categoryChoices = [];
  }

  prepareCategorySelection() {
    this.questionIndex++;
    if (this.questionIndex >= this.config.questionCount) return null;

    // Elige siempre el jugador con menor puntaje actual (calculado al finalizar cada pregunta)
    let minScore = Infinity;
    let lowestIdx = 0;
    this.gameState.players.forEach((p, idx) => {
      if (p.score < minScore) {
        minScore = p.score;
        lowestIdx = idx;
      }
    });
    this.chooserIndex = lowestIdx;
    this.chosenCategory = null;
    this.answers = {};
    this.turnPlayerIndex = 0;

    const active = this.gameState.activeCategories;
    const pool = CONFIG.CATEGORIES.filter((c) => active.includes(c.id));
    this.categoryChoices = shuffleArray(pool).slice(0, Math.min(3, pool.length));
    return {
      chooser: this.gameState.players[this.chooserIndex],
      choices: this.categoryChoices,
    };
  }

  siguientePregunta(categoryId) {
    this.chosenCategory = categoryId;
    this.currentQuestion = questionManager.getMultipleChoice({
      category: categoryId,
      roundNumber: this.gameState.roundIndex + 1,
    });
    return this.currentQuestion;
  }

  getCurrentPlayer() {
    return this.gameState.players[this.turnPlayerIndex] || null;
  }

  procesarRespuesta(playerId, choiceIndex, timeLeft = 0, totalTime = 30) {
    if (!this.currentQuestion || this.answers[playerId]) return null;
    const isCorrect = choiceIndex === this.currentQuestion.correctIndex;
    const isChooser = this.gameState.players[this.chooserIndex]?.id === playerId;
    const points = this.calcularPuntos({ isCorrect, isChooser, timeLeft, totalTime });

    this.answers[playerId] = { choiceIndex, timeLeft, isCorrect, points, isChooser };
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

  calcularPuntos({ isCorrect, isChooser = false, timeLeft = 0, totalTime = 30 }) {
    if (!isCorrect) return 0;
    const base = this.config.basePoints[this.questionIndex] || 100;
    const mult = this.gameState.getCurrentMultiplier();
    const speedRatio = totalTime > 0 ? Math.max(0, timeLeft / totalTime) : 0;
    const speedBonus = Math.round(this.config.speedBonusMax * speedRatio);
    let total = (base + speedBonus) * mult;
    if (isChooser) {
      total = Math.round(total * this.config.chooserBonusMultiplier);
    }
    return total;
  }

  terminada() {
    return this.questionIndex >= this.config.questionCount;
  }
}
