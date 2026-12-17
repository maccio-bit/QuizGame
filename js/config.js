// js/config.js
// Configuración centralizada de Quiz Wheel para ajustar fácilmente puntajes, reglas y tiempos.

export const CONFIG = {
  GAME_TITLE: 'Quiz Wheel',
  TOTAL_ROUNDS: 5,

  // Multiplicadores por ronda (R1 a R5)
  ROUND_MULTIPLIERS: [1, 2, 3, 4, 6],

  // Tiempos por pregunta disponibles (en segundos)
  TIME_OPTIONS: [15, 30, 45],
  DEFAULT_TIME: 30,
  FINAL_ROUND_TIME: 15, // Ronda final más intensa

  // Dificultades de CPU (probabilidad de acierto)
  CPU_DIFFICULTIES: {
    easy: { id: 'easy', label: 'Fácil (~45%)', accuracy: 0.45 },
    medium: { id: 'medium', label: 'Medio (~65%)', accuracy: 0.65 },
    hard: { id: 'hard', label: 'Difícil (~85%)', accuracy: 0.85 },
  },

  // 6 Categorías oficiales del juego
  CATEGORIES: [
    { id: 'geo', name: 'Geografía', color: '#2563eb', icon: '🌍' },
    { id: 'ent', name: 'Entretenimiento', color: '#ec4899', icon: '🎬' },
    { id: 'his', name: 'Historia', color: '#eab308', icon: '🏛️' },
    { id: 'art', name: 'Arte y Literatura', color: '#8b5cf6', icon: '🎨' },
    { id: 'sci', name: 'Ciencia y Naturaleza', color: '#22c55e', icon: '🔬' },
    { id: 'spo', name: 'Deportes y Ocio', color: '#f97316', icon: '⚽' },
  ],

  // Colores y avatares disponibles para jugadores
  PLAYER_COLORS: [
    '#3b82f6', // Azul
    '#ef4444', // Rojo
    '#10b981', // Esmeralda
    '#f59e0b', // Ámbar
    '#a855f7', // Púrpura
    '#ec4899', // Rosa
  ],
  PLAYER_AVATARS: ['🦊', '🦁', '🐼', '🐸', '🦉', '🐙', '🦄', '🐯'],

  // Teclas por jugador para modos Blitz (hasta 4 opciones simultáneas)
  BLITZ_KEYS: [
    ['q', 'w', 'e', 'r'], // J1
    ['u', 'i', 'o', 'p'], // J2
    ['a', 's', 'd', 'f'], // J3
    ['j', 'k', 'l', 'ñ'], // J4
    ['z', 'x', 'c', 'v'], // J5
    ['1', '2', '3', '4'], // J6
  ],

  // Reglas y puntajes por estilo de ronda
  ROUNDS: {
    quickStart: {
      id: 'quickStart',
      name: 'Inicio rápido',
      icon: '⚡',
      description: '5 preguntas de opción múltiple. Cada pregunta vale más que la anterior. ¡Respondé rápido para sumar bonus de velocidad!',
      questionCount: 5,
      basePoints: [100, 200, 300, 400, 500],
      speedBonusMax: 50,
    },
    categorySwap: {
      id: 'categorySwap',
      name: 'Cambia categorías',
      icon: '🔄',
      description: 'Antes de cada pregunta, el jugador de turno elige la categoría entre 3 opciones. ¡Si acertás tu elección, ganás +50% extra!',
      questionCount: 5,
      basePoints: [100, 200, 300, 400, 500],
      chooserBonusMultiplier: 1.5,
      speedBonusMax: 50,
    },
    closeCall: {
      id: 'closeCall',
      name: 'Por poco',
      icon: '🎯',
      description: '5 opciones ordenadas de mejor a peor (oculto). Por turnos, elegí una sin repetir. ¡Mejor posición = más puntos!',
      questionCount: 5,
      baseValues: [40, 60, 80, 100, 120], // Multiplicado por posición (5,4,3,2,1) y multiplicador de ronda
      rankPoints: [5, 4, 3, 2, 1],
    },
    closeCallBlitz: {
      id: 'closeCallBlitz',
      name: 'Por poco Blitz',
      icon: '⚡🎯',
      description: 'Igual que Por poco, ¡pero todos eligen al mismo tiempo antes de que se acabe el reloj! Si dos eligen la misma, ambos suman puntos.',
      questionCount: 5,
      baseValues: [40, 60, 80, 100, 120],
      rankPoints: [5, 4, 3, 2, 1],
      allowDuplicatePicks: true, // Configurable: true = ambos suman; false = solo el más rápido
    },
    grabBag: {
      id: 'grabBag',
      name: 'Agarra la bolsa',
      icon: '💰',
      description: 'Tablero 4×4 con 16 opciones: 8 son correctas. Por turnos, sumá aciertos. ¡Un error te elimina hasta la próxima pregunta!',
      questionCount: 4,
      basePointsPerPick: [100, 150, 200, 300],
      lastCorrectBonus: 150,
    },
    grabBagBlitz: {
      id: 'grabBagBlitz',
      name: 'Agarra la bolsa Blitz',
      icon: '⚡💰',
      description: 'Tablero 4×4 en tiempo real. ¡El primero en tocar una correcta se la queda! Un error te bloquea 3 segundos.',
      questionCount: 4,
      basePointsPerPick: [100, 150, 200, 300],
      lastCorrectBonus: 150,
      wrongPenaltyPoints: 50,
      wrongLockoutSeconds: 3,
    },
    finalRound: {
      id: 'finalRound',
      name: 'Ronda final',
      icon: '👑',
      description: '¡Todo se define acá! Las 6 categorías, una por una. Un error te elimina de la categoría. El último en pie gana el quesito y 1000 pts (×6).',
      wedgeBonus: 1000,
      correctPoints: 200,
      soloMaxLives: 3, // En modo 1 jugador, vidas totales en la ronda final
    },
    guessMovie: {
      id: 'guessMovie',
      name: 'Adivina la peli (Emojis)',
      icon: '🎬',
      description: 'Mirá 5 segundos de escena con emojis y elegí la película correcta entre 4 opciones.',
      questionCount: 5,
      sceneSeconds: 5,
      basePoints: [100, 200, 300, 400, 500],
      speedBonusMax: 50,
    },
    guessMovieReal: {
      id: 'guessMovieReal',
      name: 'Adivina la peli (Escenas)',
      icon: '🎥',
      description: 'Mirá 5 segundos de una escena/tráiler real y elegí la película correcta.',
      questionCount: 5,
      sceneSeconds: 5,
      basePoints: [100, 200, 300, 400, 500],
      speedBonusMax: 50,
    },
    guessSong: {
      id: 'guessSong',
      name: 'Adivina la canción',
      icon: '🎵',
      description: 'Escuchá 3 segundos de melodía y adiviná la canción correcta. ¡Podés volver a escucharla una vez!',
      questionCount: 5,
      audioSeconds: 3,
      basePoints: [100, 200, 300, 400, 500],
      speedBonusMax: 50,
    },
    speedKahoot: {
      id: 'speedKahoot',
      name: 'Contrarreloj',
      icon: '⏱️',
      description: '¡Estilo Kahoot! Cuanto más rápido respondás, muchos más puntos ganás (curva no lineal). Sobre el final sumás el mínimo.',
      questionCount: 5,
      maxBasePoints: [400, 500, 600, 800, 1000],
      minPoints: 50,
    },
  },
};
