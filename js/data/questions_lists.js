// js/data/questions_lists.js
// Banco de preguntas de listas para "Agarra la bolsa" y "Agarra la bolsa Blitz" (3 por categoría = 18).
// Cada pregunta tiene 8 opciones correctas y 8 incorrectas.

export const QUESTIONS_LISTS = [
  // GEOGRAFÍA (geo)
  {
    id: 'ls_geo_01', category: 'geo', difficulty: 'facil',
    prompt: 'Elegí los 8 países de América del Sur',
    correct: ['Argentina', 'Brasil', 'Uruguay', 'Chile', 'Perú', 'Colombia', 'Ecuador', 'Bolivia'],
    incorrect: ['México', 'Costa Rica', 'Panamá', 'Cuba', 'España', 'Portugal', 'Guatemala', 'Honduras'],
    funFact: 'América del Sur tiene 12 países soberanos en total.'
  },
  {
    id: 'ls_geo_02', category: 'geo', difficulty: 'medio',
    prompt: 'Elegí las 8 capitales europeas',
    correct: ['Madrid', 'París', 'Roma', 'Berlín', 'Lisboa', 'Atenas', 'Viena', 'Praga'],
    incorrect: ['Barcelona', 'Milán', 'Múnich', 'Oporto', 'Estambul', 'Zúrich', 'Venecia', 'Manchester'],
    funFact: 'Muchas ciudades europeas muy famosas (como Barcelona o Milán) no son capitales nacionales.'
  },
  {
    id: 'ls_geo_03', category: 'geo', difficulty: 'medio',
    prompt: 'Elegí los 8 países que limitan con Brasil o Argentina',
    correct: ['Uruguay', 'Paraguay', 'Bolivia', 'Chile', 'Perú', 'Colombia', 'Venezuela', 'Guyana'],
    incorrect: ['Ecuador', 'México', 'Nicaragua', 'Cuba', 'Costa Rica', 'El Salvador', 'Belice', 'Jamaica'],
    funFact: 'Ecuador y Chile son los únicos países sudamericanos que no limitan con Brasil.'
  },

  // ENTRETENIMIENTO (ent)
  {
    id: 'ls_ent_01', category: 'ent', difficulty: 'facil',
    prompt: 'Elegí las 8 películas animadas de Pixar',
    correct: ['Toy Story', 'Coco', 'Intensa-Mente', 'Up', 'WALL·E', 'Ratatouille', 'Buscando a Nemo', 'Los Increíbles'],
    incorrect: ['Shrek', 'Frozen', 'Mi Villano Favorito', 'Kung Fu Panda', 'Madagascar', 'La Era de Hielo', 'Moana', 'Encanto'],
    funFact: 'Shrek y Kung Fu Panda son de DreamWorks; Frozen y Moana son de Walt Disney Animation.'
  },
  {
    id: 'ls_ent_02', category: 'ent', difficulty: 'medio',
    prompt: 'Elegí los 8 personajes de Marvel (MCU)',
    correct: ['Iron Man', 'Thor', 'Hulk', 'Capitán América', 'Viuda Negra', 'Spider-Man', 'Doctor Strange', 'Black Panther'],
    incorrect: ['Batman', 'Superman', 'Wonder Woman', 'Flash', 'Aquaman', 'Linterna Verde', 'Joker', 'Harley Quinn'],
    funFact: 'Batman, Superman y Wonder Woman pertenecen al universo DC.'
  },
  {
    id: 'ls_ent_03', category: 'ent', difficulty: 'medio',
    prompt: 'Elegí las 8 bandas o solistas de rock/pop en español',
    correct: ['Soda Stereo', 'Charly García', 'Fito Páez', 'Los Fabulosos Cadillacs', 'Maná', 'Café Tacvba', 'Babasónicos', 'Cuarteto de Nos'],
    incorrect: ['Queen', 'Coldplay', 'Nirvana', 'The Beatles', 'U2', 'Oasis', 'Radiohead', 'Metallica'],
    funFact: 'El rock en español tuvo un auge enorme en los años 80 y 90 en toda Latinoamérica.'
  },

  // HISTORIA (his)
  {
    id: 'ls_his_01', category: 'his', difficulty: 'facil',
    prompt: 'Elegí los 8 inventos anteriores al siglo XX (antes de 1901)',
    correct: ['Imprenta', 'Brújula', 'Máquina de vapor', 'Telégrafo', 'Teléfono', 'Bombilla eléctrica', 'Ferrocarril', 'Fotografía'],
    incorrect: ['Internet', 'Televisión', 'Avión comercial a reacción', 'Smartphone', 'Satélite artificial', 'Computadora personal', 'Microondas', 'GPS'],
    funFact: 'El teléfono fue patentado en 1876 y la bombilla práctica en 1879.'
  },
  {
    id: 'ls_his_02', category: 'his', difficulty: 'medio',
    prompt: 'Elegí las 8 civilizaciones de la Antigüedad',
    correct: ['Egipto', 'Grecia', 'Roma', 'Mesopotamia', 'Fenicia', 'Persia', 'China antigua', 'Maya'],
    incorrect: ['Unión Soviética', 'Estados Unidos', 'Imperio Británico', 'Alemania nazi', 'Brasil colonial', 'Australia moderna', 'Canadá', 'Singapur'],
    funFact: 'La Edad Antigua abarca desde la invención de la escritura hasta la caída de Roma en 476 d. C.'
  },
  {
    id: 'ls_his_03', category: 'his', difficulty: 'medio',
    prompt: 'Elegí los 8 próceres o líderes históricos latinoamericanos',
    correct: ['José de San Martín', 'Simón Bolívar', 'Manuel Belgrano', 'José Artigas', 'Bernardo O\'Higgins', 'Miguel Hidalgo', 'Benito Juárez', 'José Martí'],
    incorrect: ['George Washington', 'Napoleón Bonaparte', 'Julio César', 'Winston Churchill', 'Abraham Lincoln', 'Nelson Mandela', 'Mahatma Gandhi', 'Charles de Gaulle'],
    funFact: 'Todos ellos fueron figuras clave en las independencias y repúblicas de América Latina.'
  },

  // ARTE Y LITERATURA (art)
  {
    id: 'ls_art_01', category: 'art', difficulty: 'facil',
    prompt: 'Elegí los 8 escritores en lengua española',
    correct: ['Miguel de Cervantes', 'Gabriel García Márquez', 'Jorge Luis Borges', 'Julio Cortázar', 'Pablo Neruda', 'Isabel Allende', 'Mario Vargas Llosa', 'Federico García Lorca'],
    incorrect: ['William Shakespeare', 'Charles Dickens', 'J. K. Rowling', 'Victor Hugo', 'Fiódor Dostoyevski', 'Stephen King', 'George Orwell', 'Edgar Allan Poe'],
    funFact: 'El español cuenta con más de 10 ganadores del Premio Nobel de Literatura.'
  },
  {
    id: 'ls_art_02', category: 'art', difficulty: 'medio',
    prompt: 'Elegí los 8 pintores famosos',
    correct: ['Leonardo da Vinci', 'Vincent van Gogh', 'Pablo Picasso', 'Salvador Dalí', 'Frida Kahlo', 'Claude Monet', 'Diego Velázquez', 'Rembrandt'],
    incorrect: ['Ludwig van Beethoven', 'Wolfgang Mozart', 'Gabriel García Márquez', 'Albert Einstein', 'Charles Chaplin', 'Pelé', 'Marie Curie', 'Neil Armstrong'],
    funFact: 'Cada uno de estos pintores marcó un movimiento artístico fundamental.'
  },
  {
    id: 'ls_art_03', category: 'art', difficulty: 'medio',
    prompt: 'Elegí las 8 obras literarias famosas',
    correct: ['Don Quijote', 'Cien años de soledad', 'El Principito', '1984', 'Romeo y Julieta', 'Rayuela', 'La Odisea', 'Martín Fierro'],
    incorrect: ['La Gioconda', 'El grito', 'Guernica', 'Las Meninas', 'La noche estrellada', 'El David', 'La Sagrada Familia', 'El pensador'],
    funFact: 'Las opciones incorrectas son todas famosas obras de pintura, escultura o arquitectura.'
  },

  // CIENCIA Y NATURALEZA (sci)
  {
    id: 'ls_sci_01', category: 'sci', difficulty: 'facil',
    prompt: 'Elegí los 8 planetas del Sistema Solar',
    correct: ['Mercurio', 'Venus', 'Tierra', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno'],
    incorrect: ['Plutón', 'Luna', 'Sol', 'Titán', 'Europa', 'Ceres', 'Andrómeda', 'Halley'],
    funFact: 'Plutón fue reclasificado como planeta enano en 2006.'
  },
  {
    id: 'ls_sci_02', category: 'sci', difficulty: 'facil',
    prompt: 'Elegí los 8 animales mamíferos',
    correct: ['Ballena azul', 'Murciélago', 'Delfín', 'Elefante', 'León', 'Ornitorrinco', 'Canguro', 'Perro'],
    incorrect: ['Pingüino', 'Cocodrilo', 'Tiburón', 'Águila', 'Rana', 'Serpiente', 'Pulpo', 'Tortuga'],
    funFact: 'Tanto el delfín como el murciélago son mamíferos, aunque vivan en el agua o vuelen.'
  },
  {
    id: 'ls_sci_03', category: 'sci', difficulty: 'medio',
    prompt: 'Elegí los 8 elementos químicos de la tabla periódica',
    correct: ['Oxígeno', 'Hidrógeno', 'Carbono', 'Hierro', 'Oro', 'Plata', 'Sodio', 'Helio'],
    incorrect: ['Agua', 'Sal', 'Aire', 'Bronce', 'Acero', 'Latón', 'Dióxido de carbono', 'Amoníaco'],
    funFact: 'El agua, la sal, el acero y el bronce son compuestos o aleaciones, no elementos puros.'
  },

  // DEPORTES Y OCIO (spo)
  {
    id: 'ls_spo_01', category: 'spo', difficulty: 'facil',
    prompt: 'Elegí los 8 países que ganaron alguna Copa Mundial de Fútbol masculino',
    correct: ['Brasil', 'Alemania', 'Italia', 'Argentina', 'Francia', 'Uruguay', 'Inglaterra', 'España'],
    incorrect: ['Países Bajos', 'Portugal', 'Bélgica', 'Croacia', 'México', 'Colombia', 'Chile', 'Estados Unidos'],
    funFact: 'Solo 8 selecciones han ganado el Mundial masculino desde 1930.'
  },
  {
    id: 'ls_spo_02', category: 'spo', difficulty: 'medio',
    prompt: 'Elegí los 8 deportes olímpicos de verano',
    correct: ['Natación', 'Atletismo', 'Tenis', 'Básquetbol', 'Gimnasia artística', 'Esgrima', 'Remo', 'Judo'],
    incorrect: ['Ajedrez', 'Póker', 'Fórmula 1', 'MotoGP', 'Truco', 'Pádel', 'Bowling', 'Billar'],
    funFact: 'El atletismo y la natación son los deportes que más medallas reparten en los Juegos.'
  },
  {
    id: 'ls_spo_03', category: 'spo', difficulty: 'facil',
    prompt: 'Elegí las 8 piezas o términos propios del ajedrez',
    correct: ['Rey', 'Dama', 'Torre', 'Alfil', 'Caballo', 'Peón', 'Enroque', 'Jaque mate'],
    incorrect: ['Touchdown', 'Home run', 'Offside', 'Triple-doble', 'Tie-break', 'Penal', 'Strike', 'Birdie'],
    funFact: 'El enroque es el único movimiento donde se mueven dos piezas en un mismo turno.'
  },
];
