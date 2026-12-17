// js/state.js
// Máquina de estados explícita, gestión de jugadores, puntajes, estadísticas y localStorage.

import { CONFIG } from './config.js';
import { shuffleArray } from './questions.js';

export const STATES = {
  MENU: 'MENU',
  CONFIG: 'CONFIG',
  ROUND_INTRO: 'ROUND_INTRO',
  QUESTION: 'QUESTION',
  REVEAL: 'REVEAL',
  ROUND_STANDINGS: 'ROUND_STANDINGS',
  SUDDEN_DEATH: 'SUDDEN_DEATH',
  VICTORY: 'VICTORY',
};

const STORAGE_KEY_SAVE = 'quizwheel_autosave_v1';
const STORAGE_KEY_PREFS = 'quizwheel_prefs_v1';

export class GameState {
  constructor() {
    this.screen = STATES.MENU;
    this.players = [];
    this.roundIndex = 0; // 0 a 4 (5 rondas)
    this.roundSchedule = []; // 5 IDs de estilos
    this.timePerQuestion = CONFIG.DEFAULT_TIME;
    this.cpuDifficulty = 'medium';
    this.activeCategories = CONFIG.CATEGORIES.map((c) => c.id);
    this.roundScoresBefore = {}; // Para mostrar delta en tabla de posiciones
    this.isPaused = false;
  }

  initNewGame({ playersConfig, timePerQuestion, cpuDifficulty, activeCategories }) {
    this.timePerQuestion = timePerQuestion || CONFIG.DEFAULT_TIME;
    this.cpuDifficulty = cpuDifficulty || 'medium';
    this.activeCategories = activeCategories?.length ? activeCategories : CONFIG.CATEGORIES.map((c) => c.id);

    // Construir jugadores
    this.players = playersConfig.map((p, idx) => ({
      id: `p_${idx}`,
      name: p.name.trim() || `Jugador ${idx + 1}`,
      color: p.color || CONFIG.PLAYER_COLORS[idx % CONFIG.PLAYER_COLORS.length],
      avatar: p.avatar || CONFIG.PLAYER_AVATARS[idx % CONFIG.PLAYER_AVATARS.length],
      isCpu: Boolean(p.isCpu),
      score: 0,
      wedges: [], // IDs de categorías ganadas en Ronda Final
      eliminated: false,
      stats: {
        correct: 0,
        wrong: 0,
        streak: 0,
        bestStreak: 0,
        byCategory: {}, // { geo: { correct: 0, total: 0 } }
        roundPoints: [0, 0, 0, 0, 0],
      },
    }));

    // Si hay 1 solo jugador humano y ningún CPU, agregar 2 rivales CPU automáticamente
    if (this.players.length === 1 && !this.players[0].isCpu) {
      const usedColors = new Set(this.players.map((p) => p.color));
      const availColors = CONFIG.PLAYER_COLORS.filter((c) => !usedColors.has(c));
      for (let i = 0; i < 2; i++) {
        this.players.push({
          id: `cpu_${i + 1}`,
          name: `CPU ${i + 1}`,
          color: availColors[i] || CONFIG.PLAYER_COLORS[(i + 1) % CONFIG.PLAYER_COLORS.length],
          avatar: CONFIG.PLAYER_AVATARS[(i + 4) % CONFIG.PLAYER_AVATARS.length],
          isCpu: true,
          score: 0,
          wedges: [],
          eliminated: false,
          stats: {
            correct: 0,
            wrong: 0,
            streak: 0,
            bestStreak: 0,
            byCategory: {},
            roundPoints: [0, 0, 0, 0, 0],
          },
        });
      }
    }

    // Sortear rondas 2, 3 y 4 sin repetir
    const middlePool = shuffleArray([
      'categorySwap',
      'closeCall',
      'closeCallBlitz',
      'grabBag',
      'grabBagBlitz',
      'guessMovie',
      'guessSong',
      'speedKahoot',
    ]);
    this.roundSchedule = [
      'quickStart',
      middlePool[0],
      middlePool[1],
      middlePool[2],
      'finalRound',
    ];

    this.roundIndex = 0;
    this.snapshotRoundScores();
  }

  getCurrentRoundId() {
    return this.roundSchedule[this.roundIndex] || 'quickStart';
  }

  getCurrentMultiplier() {
    return CONFIG.ROUND_MULTIPLIERS[this.roundIndex] || 1;
  }

  snapshotRoundScores() {
    this.roundScoresBefore = {};
    this.players.forEach((p) => {
      this.roundScoresBefore[p.id] = p.score;
    });
  }

  addPoints(playerId, points, categoryId = null) {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p) return;
    const delta = Math.round(points);
    p.score = Math.max(0, p.score + delta);
    if (this.roundIndex >= 0 && this.roundIndex < 5) {
      p.stats.roundPoints[this.roundIndex] += delta;
    }
    if (categoryId) {
      if (!p.stats.byCategory[categoryId]) {
        p.stats.byCategory[categoryId] = { correct: 0, total: 0 };
      }
    }
  }

  recordAnswer(playerId, isCorrect, categoryId = null) {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p) return;
    if (isCorrect) {
      p.stats.correct++;
      p.stats.streak++;
      if (p.stats.streak > p.stats.bestStreak) {
        p.stats.bestStreak = p.stats.streak;
      }
    } else {
      p.stats.wrong++;
      p.stats.streak = 0;
    }
    if (categoryId) {
      if (!p.stats.byCategory[categoryId]) {
        p.stats.byCategory[categoryId] = { correct: 0, total: 0 };
      }
      p.stats.byCategory[categoryId].total++;
      if (isCorrect) p.stats.byCategory[categoryId].correct++;
    }
  }

  awardWedge(playerId, categoryId) {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p) return false;
    if (!p.wedges.includes(categoryId)) {
      p.wedges.push(categoryId);
      return true;
    }
    return false;
  }

  getSortedStandings() {
    return [...this.players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.wedges.length - a.wedges.length;
    });
  }

  hasTieForFirst() {
    const sorted = this.getSortedStandings();
    if (sorted.length < 2) return false;
    return sorted[0].score === sorted[1].score && sorted[0].wedges.length === sorted[1].wedges.length;
  }

  getTiedLeaders() {
    const sorted = this.getSortedStandings();
    if (sorted.length === 0) return [];
    const top = sorted[0];
    return sorted.filter((p) => p.score === top.score && p.wedges.length === top.wedges.length);
  }

  saveToLocalStorage(usedQuestionIds = []) {
    if (typeof localStorage === 'undefined') return;
    try {
      const payload = {
        screen: this.screen,
        players: this.players,
        roundIndex: this.roundIndex,
        roundSchedule: this.roundSchedule,
        timePerQuestion: this.timePerQuestion,
        cpuDifficulty: this.cpuDifficulty,
        activeCategories: this.activeCategories,
        roundScoresBefore: this.roundScoresBefore,
        usedQuestionIds,
        savedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY_SAVE, JSON.stringify(payload));
    } catch {
      // Ignorar errores de cuota
    }
  }

  loadFromLocalStorage() {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAVE);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.players || data.players.length === 0) return null;
      this.players = data.players;
      this.roundIndex = data.roundIndex || 0;
      this.roundSchedule = data.roundSchedule || [];
      this.timePerQuestion = data.timePerQuestion || CONFIG.DEFAULT_TIME;
      this.cpuDifficulty = data.cpuDifficulty || 'medium';
      this.activeCategories = data.activeCategories || CONFIG.CATEGORIES.map((c) => c.id);
      this.roundScoresBefore = data.roundScoresBefore || {};
      this.screen = STATES.ROUND_INTRO; // Reanudar de forma segura al inicio de la ronda actual
      return data.usedQuestionIds || [];
    } catch {
      return null;
    }
  }

  clearSave() {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY_SAVE);
  }

  hasSavedGame() {
    if (typeof localStorage === 'undefined') return false;
    return Boolean(localStorage.getItem(STORAGE_KEY_SAVE));
  }

  savePrefs(prefs) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(prefs));
    } catch {
      // Ignorar
    }
  }

  loadPrefs() {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFS);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

export const gameState = new GameState();
