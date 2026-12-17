// js/rounds/finalRound.js
// Ronda 5: Ronda final. Las 6 categorías una por una.
// Un error elimina al jugador de esa categoría hasta la siguiente.
// El último en pie gana el quesito y un gran bloque de puntos (1000 × multiplicador).
// Si todos fallan en la misma pregunta, nadie se elimina y se repregunta.

import { CONFIG } from '../config.js';
import { questionManager } from '../questions.js';

export class FinalRound {
  constructor() {
    this.id = 'finalRound';
    this.config = CONFIG.ROUNDS.finalRound;
  }

  init(gameState) {
    this.gameState = gameState;
    this.categories = [...CONFIG.CATEGORIES];
    this.categoryIndex = -1;
    this.currentQuestion = null;
    this.standingIds = new Set(gameState.players.map((p) => p.id));
    this.answersThisQuestion = {}; // { playerId: { choiceIndex, isCorrect } }
    this.turnPlayerIndex = 0;
    this.isSoloMode = gameState.players.length === 1;
    this.soloLives = this.config.soloMaxLives;
    this.categoryWinnerId = null;
  }

  startNextCategory() {
    this.categoryIndex++;
    if (this.categoryIndex >= this.categories.length) return null;

    this.standingIds = new Set(this.gameState.players.map((p) => p.id));
    this.gameState.players.forEach((p) => {
      p.eliminated = false;
    });
    this.categoryWinnerId = null;
    return this.categories[this.categoryIndex];
  }

  getCurrentCategory() {
    return this.categories[this.categoryIndex] || null;
  }

  siguientePregunta() {
    const cat = this.getCurrentCategory();
    if (!cat) return null;

    this.currentQuestion = questionManager.getMultipleChoice({
      category: cat.id,
      roundNumber: 5,
    });
    this.answersThisQuestion = {};
    this.turnPlayerIndex = 0;
    return this.currentQuestion;
  }

  getStandingPlayers() {
    return this.gameState.players.filter((p) => this.standingIds.has(p.id));
  }

  getCurrentPlayer() {
    const standing = this.getStandingPlayers();
    return standing[this.turnPlayerIndex] || null;
  }

  procesarRespuesta(playerId, choiceIndex) {
    if (!this.currentQuestion || this.answersThisQuestion[playerId]) return null;
    const isCorrect = choiceIndex === this.currentQuestion.correctIndex;

    this.answersThisQuestion[playerId] = { choiceIndex, isCorrect };
    this.gameState.recordAnswer(playerId, isCorrect, this.currentQuestion.category);

    if (isCorrect) {
      const pts = this.config.correctPoints * this.gameState.getCurrentMultiplier();
      this.gameState.addPoints(playerId, pts, this.currentQuestion.category);
    }

    this.turnPlayerIndex++;
    const standing = this.getStandingPlayers();
    const allAnswered = this.turnPlayerIndex >= standing.length;

    return {
      isCorrect,
      allAnswered,
    };
  }

  /**
   * Evalúa eliminaciones al final de cada pregunta de la categoría.
   * Devuelve { categoryFinished, winnerId, everyoneFailed, soloGameOver }
   */
  evaluateQuestionOutcome() {
    const standing = this.getStandingPlayers();
    const wrongPlayers = standing.filter((p) => !this.answersThisQuestion[p.id]?.isCorrect);
    const correctPlayers = standing.filter((p) => this.answersThisQuestion[p.id]?.isCorrect);

    if (this.isSoloMode) {
      const player = standing[0];
      if (!this.answersThisQuestion[player.id]?.isCorrect) {
        this.soloLives--;
        if (this.soloLives <= 0) {
          return { categoryFinished: true, winnerId: null, everyoneFailed: false, soloGameOver: true };
        }
        return { categoryFinished: false, winnerId: null, everyoneFailed: false, soloGameOver: false };
      } else {
        // En modo solo, 1 acierto completa la categoría
        const bonus = this.calcularPuntos();
        this.gameState.addPoints(player.id, bonus, this.getCurrentCategory().id);
        this.gameState.awardWedge(player.id, this.getCurrentCategory().id);
        this.categoryWinnerId = player.id;
        return { categoryFinished: true, winnerId: player.id, everyoneFailed: false, soloGameOver: false };
      }
    }

    // Si todos fallaron en la misma pregunta, nadie se elimina y se repregunta
    if (correctPlayers.length === 0) {
      return { categoryFinished: false, winnerId: null, everyoneFailed: true, soloGameOver: false };
    }

    // Eliminar a los que fallaron
    wrongPlayers.forEach((p) => {
      this.standingIds.delete(p.id);
      p.eliminated = true;
    });

    const remaining = this.getStandingPlayers();
    if (remaining.length === 1) {
      const winner = remaining[0];
      const bonus = this.calcularPuntos();
      this.gameState.addPoints(winner.id, bonus, this.getCurrentCategory().id);
      this.gameState.awardWedge(winner.id, this.getCurrentCategory().id);
      this.categoryWinnerId = winner.id;
      return { categoryFinished: true, winnerId: winner.id, everyoneFailed: false, soloGameOver: false };
    }

    return { categoryFinished: false, winnerId: null, everyoneFailed: false, soloGameOver: false };
  }

  calcularPuntos() {
    return this.config.wedgeBonus * this.gameState.getCurrentMultiplier();
  }

  terminada() {
    return this.categoryIndex >= this.categories.length;
  }
}
