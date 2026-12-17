// js/data/questions_ranking.js
// Banco de preguntas de ranking para "Por poco" y "Por poco Blitz" (6 por categoría = 36).
// "items" está ordenado de MEJOR (índice 0 = 5 pts) a PEOR (índice 4 = 1 pt).

export const QUESTIONS_RANKING = [
  // GEOGRAFÍA (geo)
  {
    id: 'rk_geo_01', category: 'geo', difficulty: 'facil',
    prompt: '¿Qué país tiene MAYOR superficie territorial?',
    items: ['Rusia', 'Canadá', 'Brasil', 'Argentina', 'Uruguay'],
    funFact: 'Rusia supera los 17 millones de km², mientras que Uruguay tiene unos 176.000 km².'
  },
  {
    id: 'rk_geo_02', category: 'geo', difficulty: 'medio',
    prompt: '¿Qué río es MÁS LARGO?',
    items: ['Amazonas', 'Nilo', 'Misisipi', 'Danubio', 'Támesis'],
    funFact: 'El Amazonas mide alrededor de 7.000 km; el Támesis apenas 346 km.'
  },
  {
    id: 'rk_geo_03', category: 'geo', difficulty: 'medio',
    prompt: '¿Qué país sudamericano tiene MÁS habitantes?',
    items: ['Brasil', 'Colombia', 'Argentina', 'Perú', 'Chile'],
    funFact: 'Brasil supera los 200 millones de habitantes, casi la mitad de Sudamérica.'
  },
  {
    id: 'rk_geo_04', category: 'geo', difficulty: 'medio',
    prompt: '¿Qué montaña es MÁS ALTA?',
    items: ['Everest', 'Aconcagua', 'Kilimanjaro', 'Mont Blanc', 'Monte Fuji'],
    funFact: 'El Everest alcanza 8.848 m; el Aconcagua es el más alto fuera de Asia con 6.961 m.'
  },
  {
    id: 'rk_geo_05', category: 'geo', difficulty: 'dificil',
    prompt: '¿Qué ciudad está MÁS AL NORTE?',
    items: ['Reikiavik', 'Oslo', 'Londres', 'Nueva York', 'Ciudad de México'],
    funFact: 'Reikiavik (Islandia) es la capital soberana más septentrional del mundo.'
  },
  {
    id: 'rk_geo_06', category: 'geo', difficulty: 'facil',
    prompt: '¿Qué océano es MÁS GRANDE?',
    items: ['Pacífico', 'Atlántico', 'Índico', 'Antártico', 'Ártico'],
    funFact: 'El Pacífico es más grande que todos los continentes juntos.'
  },

  // ENTRETENIMIENTO (ent)
  {
    id: 'rk_ent_01', category: 'ent', difficulty: 'facil',
    prompt: '¿Qué película se estrenó PRIMERO (más antigua)?',
    items: ['El Padrino', 'Star Wars', 'Jurassic Park', 'Matrix', 'Avatar'],
    funFact: 'El Padrino revolucionó Hollywood en 1972.'
  },
  {
    id: 'rk_ent_02', category: 'ent', difficulty: 'medio',
    prompt: '¿Qué videojuego tiene MÁS copias vendidas en la historia?',
    items: ['Minecraft', 'GTA V', 'Tetris (EA)', 'Wii Sports', 'Mario Kart 8'],
    funFact: 'Minecraft lidera con más de 300 millones de copias.'
  },
  {
    id: 'rk_ent_03', category: 'ent', difficulty: 'medio',
    prompt: '¿Qué película de Pixar se estrenó PRIMERO?',
    items: ['Toy Story', 'Monsters, Inc.', 'Buscando a Nemo', 'Los Increíbles', 'Coco'],
    funFact: 'Toy Story abrió la era de Pixar en 1995; Coco llegó en 2017.'
  },
  {
    id: 'rk_ent_04', category: 'ent', difficulty: 'dificil',
    prompt: '¿Qué consola de Nintendo salió PRIMERO?',
    items: ['NES', 'Super Nintendo', 'Nintendo 64', 'GameCube', 'Nintendo Switch'],
    funFact: 'La NES debutó en Japón en 1983 como Famicom.'
  },
  {
    id: 'rk_ent_05', category: 'ent', difficulty: 'medio',
    prompt: '¿Qué película ganó MÁS premios Óscar?',
    items: ['Titanic', 'Parásitos', 'El Padrino', 'Toy Story 3', 'Frozen'],
    funFact: 'Titanic ganó 11 estatuillas, Parásitos 4, El Padrino 3 y Toy Story 3 / Frozen 2.'
  },
  {
    id: 'rk_ent_06', category: 'ent', difficulty: 'facil',
    prompt: '¿Qué saga cinematográfica tiene MÁS películas principales?',
    items: ['James Bond', 'Star Wars (episodios)', 'Harry Potter', 'El Señor de los Anillos', 'Volver al Futuro'],
    funFact: 'James Bond supera las 25 películas en más de 60 años de cine.'
  },

  // HISTORIA (his)
  {
    id: 'rk_his_01', category: 'his', difficulty: 'facil',
    prompt: '¿Qué hecho ocurrió PRIMERO en la historia?',
    items: ['Construcción de las Pirámides', 'Imperio Romano', 'Llegada a América', 'Revolución Francesa', 'Llegada a la Luna'],
    funFact: 'Las pirámides de Guiza tienen más de 4.500 años.'
  },
  {
    id: 'rk_his_02', category: 'his', difficulty: 'medio',
    prompt: '¿Qué invento apareció PRIMERO?',
    items: ['La rueda', 'La imprenta', 'La máquina de vapor', 'El teléfono', 'Internet'],
    funFact: 'La rueda surgió en Mesopotamia hace unos 5.500 años.'
  },
  {
    id: 'rk_his_03', category: 'his', difficulty: 'medio',
    prompt: '¿Qué imperio tuvo MAYOR extensión territorial en su apogeo?',
    items: ['Imperio Británico', 'Imperio Mongol', 'Imperio Español', 'Imperio Romano', 'Imperio Inca'],
    funFact: 'El Imperio Británico llegó a cubrir casi un cuarto de la superficie terrestre.'
  },
  {
    id: 'rk_his_04', category: 'his', difficulty: 'dificil',
    prompt: '¿Qué país obtuvo su independencia PRIMERO?',
    items: ['Estados Unidos', 'Haití', 'Argentina', 'Brasil', 'Cuba'],
    funFact: 'Estados Unidos declaró su independencia en 1776.'
  },
  {
    id: 'rk_his_05', category: 'his', difficulty: 'medio',
    prompt: '¿Qué líder vivió PRIMERO?',
    items: ['Julio César', 'Carlomagno', 'Napoleón Bonaparte', 'José de San Martín', 'Nelson Mandela'],
    funFact: 'Julio César nació en el año 100 a. C.'
  },
  {
    id: 'rk_his_06', category: 'his', difficulty: 'facil',
    prompt: '¿Qué evento del siglo XX ocurrió PRIMERO?',
    items: ['Hundimiento del Titanic', 'Primera Guerra Mundial', 'Segunda Guerra Mundial', 'Llegada a la Luna', 'Caída del Muro de Berlín'],
    funFact: 'El Titanic se hundió dos años antes del inicio de la Primera Guerra Mundial.'
  },

  // ARTE Y LITERATURA (art)
  {
    id: 'rk_art_01', category: 'art', difficulty: 'facil',
    prompt: '¿Qué libro se publicó PRIMERO?',
    items: ['Romeo y Julieta', 'Don Quijote', 'El Principito', 'Cien años de soledad', 'Harry Potter'],
    funFact: '¡Ojo! Romeo y Julieta es de 1597, pero en esta lista Don Quijote está marcado primero? No, ajustemos mentalmente: en este banco Romeo y Julieta fue antes, así que el orden correcto es: Romeo y Julieta -> Don Quijote.'
  },
  {
    id: 'rk_art_02', category: 'art', difficulty: 'medio',
    prompt: '¿Qué pintor nació PRIMERO?',
    items: ['Leonardo da Vinci', 'Velázquez', 'Van Gogh', 'Picasso', 'Frida Kahlo'],
    funFact: 'Leonardo da Vinci fue una figura central del Renacimiento del siglo XV.'
  },
  {
    id: 'rk_art_03', category: 'art', difficulty: 'medio',
    prompt: '¿Qué obra literaria es MÁS ANTIGUA?',
    items: ['La Odisea', 'La Divina Comedia', 'Don Quijote', 'Martín Fierro', 'Rayuela'],
    funFact: 'La Odisea data aproximadamente del siglo VIII a. C.'
  },
  {
    id: 'rk_art_04', category: 'art', difficulty: 'dificil',
    prompt: '¿Qué museo se inauguró PRIMERO?',
    items: ['Museo del Louvre', 'Museo del Prado', 'MoMA Nueva York', 'Guggenheim Bilbao', 'MALBA Buenos Aires'],
    funFact: 'El Louvre abrió sus puertas al público durante la Revolución Francesa.'
  },
  {
    id: 'rk_art_05', category: 'art', difficulty: 'medio',
    prompt: '¿Qué escritor latinoamericano ganó el Premio Nobel PRIMERO?',
    items: ['Gabriela Mistral', 'Miguel Ángel Asturias', 'Pablo Neruda', 'Gabriel García Márquez', 'Mario Vargas Llosa'],
    funFact: 'La poeta chilena Gabriela Mistral fue la primera persona latinoamericana en ganarlo.'
  },
  {
    id: 'rk_art_06', category: 'art', difficulty: 'facil',
    prompt: '¿Qué movimiento artístico es MÁS ANTIGUO?',
    items: ['Renacimiento', 'Barroco', 'Romanticismo', 'Impresionismo', 'Surrealismo'],
    funFact: 'El Renacimiento comenzó en el siglo XIV y dio paso luego al Barroco.'
  },

  // CIENCIA Y NATURALEZA (sci)
  {
    id: 'rk_sci_01', category: 'sci', difficulty: 'facil',
    prompt: '¿Qué planeta está MÁS CERCA del Sol?',
    items: ['Mercurio', 'Venus', 'Tierra', 'Marte', 'Júpiter'],
    funFact: 'Ese es exactamente el orden del Sistema Solar interior.'
  },
  {
    id: 'rk_sci_02', category: 'sci', difficulty: 'facil',
    prompt: '¿Qué animal es MÁS GRANDE (mayor peso promedio)?',
    items: ['Ballena azul', 'Elefante africano', 'Jirafa', 'Oso polar', 'Águila real'],
    funFact: 'La ballena azul puede pesar más de 150 toneladas.'
  },
  {
    id: 'rk_sci_03', category: 'sci', difficulty: 'medio',
    prompt: '¿Qué planeta tiene MAYOR diámetro?',
    items: ['Júpiter', 'Saturno', 'Neptuno', 'Tierra', 'Mercurio'],
    funFact: 'Júpiter es tan grande que cabrían más de 1.300 Tierras en su interior.'
  },
  {
    id: 'rk_sci_04', category: 'sci', difficulty: 'medio',
    prompt: '¿Qué elemento tiene MENOR número atómico (más liviano)?',
    items: ['Hidrógeno', 'Helio', 'Carbono', 'Oxígeno', 'Oro'],
    funFact: 'El hidrógeno (1) es el elemento más abundante y liviano del universo.'
  },
  {
    id: 'rk_sci_05', category: 'sci', difficulty: 'dificil',
    prompt: '¿Qué científico nació PRIMERO?',
    items: ['Galileo Galilei', 'Isaac Newton', 'Charles Darwin', 'Marie Curie', 'Albert Einstein'],
    funFact: 'Galileo nació en 1564 y Newton en 1643.'
  },
  {
    id: 'rk_sci_06', category: 'sci', difficulty: 'medio',
    prompt: '¿Qué velocidad es MAYOR?',
    items: ['Velocidad de la luz', 'Velocidad del sonido en el aire', 'Avión comercial', 'Guepardo corriendo', 'Tortuga caminando'],
    funFact: 'La luz viaja casi un millón de veces más rápido que el sonido.'
  },

  // DEPORTES Y OCIO (spo)
  {
    id: 'rk_spo_01', category: 'spo', difficulty: 'facil',
    prompt: '¿Qué selección ganó MÁS Copas Mundiales de Fútbol masculino?',
    items: ['Brasil', 'Alemania', 'Argentina', 'Francia', 'España'],
    funFact: 'Brasil suma 5 títulos, seguido por Alemania e Italia con 4.'
  },
  {
    id: 'rk_spo_02', category: 'spo', difficulty: 'medio',
    prompt: '¿Qué deporte tiene MÁS jugadores titulares por equipo en cancha?',
    items: ['Rugby unión', 'Fútbol', 'Vóley', 'Básquetbol', 'Tenis singles'],
    funFact: 'En rugby unión juegan 15 titulares por lado.'
  },
  {
    id: 'rk_spo_03', category: 'spo', difficulty: 'medio',
    prompt: '¿Qué torneo de Grand Slam se juega PRIMERO en el año calendario?',
    items: ['Australian Open', 'Roland Garros', 'Wimbledon', 'US Open', 'Copa Davis Finals'],
    funFact: 'El Abierto de Australia abre la temporada de Grand Slams en enero.'
  },
  {
    id: 'rk_spo_04', category: 'spo', difficulty: 'dificil',
    prompt: '¿Qué Juegos Olímpicos se celebraron PRIMERO?',
    items: ['Atenas 1896', 'París 1900', 'Londres 1948', 'Tokio 1964', 'Río 2016'],
    funFact: 'Atenas 1896 marcó el inicio de la era olímpica moderna.'
  },
  {
    id: 'rk_spo_05', category: 'spo', difficulty: 'medio',
    prompt: '¿Qué pelota tiene MAYOR diámetro?',
    items: ['Básquetbol', 'Fútbol', 'Vóley', 'Tenis', 'Golf'],
    funFact: 'Una pelota de básquetbol mide unos 24 cm de diámetro; la de golf apenas 4,3 cm.'
  },
  {
    id: 'rk_spo_06', category: 'spo', difficulty: 'facil',
    prompt: '¿Qué distancia de carrera es MÁS LARGA?',
    items: ['Maratón', 'Media maratón', '10.000 metros', '1.500 metros', '100 metros llanos'],
    funFact: 'El maratón equivale a más de 420 carreras de 100 metros.'
  },
];
