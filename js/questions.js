// js/questions.js
// Gestor del banco de preguntas: evita repeticiones, mezcla opciones y soporta progresión de dificultad.

import { QUESTIONS_MC } from './data/questions_mc.js';
import { QUESTIONS_RANKING } from './data/questions_ranking.js';
import { QUESTIONS_LISTS } from './data/questions_lists.js';
import { QUESTIONS_MOVIES, QUESTIONS_SONGS } from './data/questions_media.js';

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class QuestionManager {
  constructor() {
    this.usedIds = new Set();
    this.activeCategories = ['geo', 'ent', 'his', 'art', 'sci', 'spo'];
  }

  setActiveCategories(categories) {
    this.activeCategories = categories && categories.length > 0
      ? [...categories]
      : ['geo', 'ent', 'his', 'art', 'sci', 'spo'];
  }

  resetUsed(ids = []) {
    this.usedIds = new Set(ids);
  }

  getUsedIds() {
    return Array.from(this.usedIds);
  }

  _pickFromPool(pool, { category = null, roundNumber = 1 } = {}) {
    let candidates = pool.filter((q) => {
      if (category && q.category !== category) return false;
      if (!category && !this.activeCategories.includes(q.category)) return false;
      return !this.usedIds.has(q.id);
    });

    // Si se agotó el banco para ese filtro, reciclar preguntas de esa categoría
    if (candidates.length === 0) {
      candidates = pool.filter((q) => {
        if (category) return q.category === category;
        return this.activeCategories.includes(q.category);
      });
    }

    // Progresión de dificultad según la ronda
    const preferredDiffs =
      roundNumber <= 1 ? ['facil', 'medio'] :
      roundNumber <= 3 ? ['medio', 'facil', 'dificil'] :
      ['dificil', 'medio'];

    const preferred = candidates.filter((q) => q.difficulty === preferredDiffs[0]);
    const finalPool = preferred.length > 0 ? preferred : candidates;

    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
    if (chosen) {
      this.usedIds.add(chosen.id);
    }
    return chosen;
  }

  getMultipleChoice({ category = null, roundNumber = 1 } = {}) {
    const raw = this._pickFromPool(QUESTIONS_MC, { category, roundNumber });
    if (!raw) return null;

    // Mezclar opciones manteniendo el índice correcto
    const indexed = raw.options.map((text, idx) => ({
      text,
      isCorrect: idx === raw.correctIndex,
    }));
    const shuffled = shuffleArray(indexed);
    const newCorrectIndex = shuffled.findIndex((o) => o.isCorrect);

    return {
      ...raw,
      type: 'mc',
      options: shuffled.map((o) => o.text),
      correctIndex: newCorrectIndex,
    };
  }

  getRanking({ category = null, roundNumber = 1 } = {}) {
    const raw = this._pickFromPool(QUESTIONS_RANKING, { category, roundNumber });
    if (!raw) return null;

    // items[0] es el mejor (rank 0 = 5 pts), items[4] es el peor (rank 4 = 1 pt)
    const indexed = raw.items.map((text, rankIndex) => ({
      id: `item_${rankIndex}`,
      text,
      rankIndex, // 0 = mejor, 4 = peor
    }));

    return {
      ...raw,
      type: 'ranking',
      displayItems: shuffleArray(indexed),
      orderedItems: indexed,
    };
  }

  getList({ category = null, roundNumber = 1 } = {}) {
    const raw = this._pickFromPool(QUESTIONS_LISTS, { category, roundNumber });
    if (!raw) return null;

    const all = [
      ...raw.correct.map((text, i) => ({ id: `c_${i}`, text, isCorrect: true })),
      ...raw.incorrect.map((text, i) => ({ id: `w_${i}`, text, isCorrect: false })),
    ];

    return {
      ...raw,
      type: 'list',
      boardItems: shuffleArray(all),
    };
  }

  getMovieQuestion({ roundNumber = 2 } = {}) {
    const raw = this._pickFromPool(QUESTIONS_MOVIES, { category: 'ent', roundNumber });
    if (!raw) return null;
    const indexed = raw.options.map((text, idx) => ({
      text,
      isCorrect: idx === raw.correctIndex,
    }));
    const shuffled = shuffleArray(indexed);
    return {
      ...raw,
      type: 'movie',
      options: shuffled.map((o) => o.text),
      correctIndex: shuffled.findIndex((o) => o.isCorrect),
    };
  }

  getSongQuestion({ roundNumber = 2 } = {}) {
    const raw = this._pickFromPool(QUESTIONS_SONGS, { category: 'ent', roundNumber });
    if (!raw) return null;
    const indexed = raw.options.map((text, idx) => ({
      text,
      isCorrect: idx === raw.correctIndex,
    }));
    const shuffled = shuffleArray(indexed);
    return {
      ...raw,
      type: 'song',
      options: shuffled.map((o) => o.text),
      correctIndex: shuffled.findIndex((o) => o.isCorrect),
    };
  }
}

export const questionManager = new QuestionManager();
