// js/cpu.js
// Inteligencia artificial para jugadores CPU en todos los estilos de ronda.

import { CONFIG } from './config.js';

export function getCpuAccuracy(difficultyId) {
  return CONFIG.CPU_DIFFICULTIES[difficultyId]?.accuracy ?? 0.65;
}

/**
 * Decide respuesta de opción múltiple (0..3)
 */
export function cpuPickMultipleChoice(question, difficultyId) {
  const acc = getCpuAccuracy(difficultyId);
  if (Math.random() < acc) {
    return question.correctIndex;
  }
  const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
  return wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
}

/**
 * Decide una opción en "Por poco" / "Por poco Blitz"
 * availableItems: array de { id, text, rankIndex } (rankIndex 0 = mejor, 4 = peor)
 */
export function cpuPickRanking(availableItems, difficultyId) {
  if (!availableItems || availableItems.length === 0) return null;
  const acc = getCpuAccuracy(difficultyId);

  // Ordenar por mejor rankIndex
  const sorted = [...availableItems].sort((a, b) => a.rankIndex - b.rankIndex);

  if (Math.random() < acc) {
    // Elige la mejor o segunda mejor disponible
    const topIdx = Math.random() < 0.75 ? 0 : Math.min(1, sorted.length - 1);
    return sorted[topIdx].id;
  }
  // Elección aleatoria
  return sorted[Math.floor(Math.random() * sorted.length)].id;
}

/**
 * Decide una casilla en "Agarra la bolsa" / "Agarra la bolsa Blitz"
 * availableItems: array de { id, text, isCorrect }
 */
export function cpuPickGrabBag(availableItems, difficultyId) {
  if (!availableItems || availableItems.length === 0) return null;
  const acc = getCpuAccuracy(difficultyId);
  const corrects = availableItems.filter((i) => i.isCorrect);
  const wrongs = availableItems.filter((i) => !i.isCorrect);

  if (corrects.length > 0 && Math.random() < acc) {
    return corrects[Math.floor(Math.random() * corrects.length)].id;
  }
  if (wrongs.length > 0) {
    return wrongs[Math.floor(Math.random() * wrongs.length)].id;
  }
  return availableItems[Math.floor(Math.random() * availableItems.length)].id;
}

/**
 * Tiempo de reacción simulado en milisegundos para CPU
 */
export function cpuReactionDelayMs(difficultyId, isBlitz = false) {
  const base = isBlitz ? 1400 : 900;
  const spread = difficultyId === 'hard' ? 1400 : difficultyId === 'medium' ? 2200 : 3000;
  return base + Math.floor(Math.random() * spread);
}
