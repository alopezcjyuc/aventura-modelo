import { DEFAULT_SPECS, mediaForKind } from '@aventura/asset-contracts';
import type { AssetKind, AssetRecord, AssetSpec } from '@aventura/asset-contracts';
import { questionSpeechLines } from '@aventura/game-data';

const seededAt = new Date().toISOString();

interface SeedInput {
  id: string;
  name: string;
  kind: AssetKind;
  description: string;
  gameLocation: string;
  spec?: Partial<AssetSpec>;
  references?: string[];
}

function seed(input: SeedInput): AssetRecord {
  const spec: AssetSpec = { ...DEFAULT_SPECS[input.kind], ...input.spec };
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    media: mediaForKind(input.kind),
    description: input.description,
    spec,
    state: 'pendiente',
    provider: null,
    model: null,
    prompt: '',
    references: input.references ?? ['Biblia visual v1', 'Referencias de la Escuela Modelo de Mérida'],
    generatedAt: null,
    version: 1,
    license: 'CC0-1.0',
    provenance: 'Producción interna · Escuela Modelo de Mérida',
    fileOriginal: null,
    fileProcessed: null,
    gameLocation: input.gameLocation,
    notes: '',
    versions: [],
    updatedAt: seededAt,
  };
}

export const SEED_ASSETS: AssetRecord[] = [
  seed({
    id: 'personaje-nina',
    name: 'Niña · sprite base',
    kind: 'personaje',
    description:
      'Niña curiosa y valiente de 5 años, coleta castaña, blusa blanca con falda azul y moño azul. Sprite base para reposo.',
    gameLocation: 'assets/characters/nina/idle.png',
  }),
  seed({
    id: 'animacion-nina-caminar',
    name: 'Niña · caminar',
    kind: 'animacion',
    description:
      'Hoja de animación de la niña caminando en cuatro direcciones. Conserva proporciones, ropa, moño y paleta aprobada.',
    gameLocation: 'assets/characters/nina/walk.png',
    spec: { frames: 24 },
  }),
  seed({
    id: 'personaje-nino',
    name: 'Niño · sprite base',
    kind: 'personaje',
    description:
      'Niño alegre y explorador, cabello negro, playera azul, short azul y gorra. Sprite base para reposo.',
    gameLocation: 'assets/characters/nino/idle.png',
  }),
  seed({
    id: 'animacion-nino-caminar',
    name: 'Niño · caminar',
    kind: 'animacion',
    description:
      'Hoja de animación del niño caminando en cuatro direcciones con gorra y paleta aprobada.',
    gameLocation: 'assets/characters/nino/walk.png',
    spec: { frames: 24 },
  }),
  seed({
    id: 'tileset-patio',
    name: 'Tileset del patio',
    kind: 'tileset',
    description:
      'Piezas modulares del patio de juegos: pasto, adoquín, bordes, sombras y transiciones. Sin escena completa.',
    gameLocation: 'assets/tilesets/patio.png',
    references: ['Fotografías del patio escolar', 'Biblia visual v1'],
  }),
  seed({
    id: 'edificio-escuela',
    name: 'Edificio modular de la escuela',
    kind: 'edificio',
    description:
      'Fachada modular del edificio principal con puertas y ventanas separables, inspirada en la arquitectura de la escuela.',
    gameLocation: 'assets/buildings/school/base.png',
    spec: { width: 768, height: 768 },
    references: ['Fachada de la Escuela Modelo', 'Biblia visual v1'],
  }),
  seed({
    id: 'interior-salon1',
    name: 'Interior del salón de lectura',
    kind: 'interior',
    description:
      'Tileset de piso, muros, pizarrón y rincones para el salón 2.º C de lectura.',
    gameLocation: 'assets/interiors/salon1/tileset.png',
  }),
  seed({
    id: 'mobiliario-aula',
    name: 'Mobiliario del aula',
    kind: 'mobiliario',
    description:
      'Mesas, sillas, libreros y tapete escolar con perspectiva top-down y fondo transparente.',
    gameLocation: 'assets/props/classroom/furniture.png',
    spec: { width: 512, height: 256 },
  }),
  seed({
    id: 'vegetacion-jardin',
    name: 'Vegetación del jardín',
    kind: 'vegetacion',
    description:
      'Árboles, arbustos y macetas del jardín de entrada, con sombras suaves y transparencia.',
    gameLocation: 'assets/props/garden/plants.png',
    spec: { width: 512, height: 512 },
  }),
  seed({
    id: 'decoracion-patio',
    name: 'Decoración del patio',
    kind: 'decoracion',
    description:
      'Banderines, globos y detalles decorativos para el patio de juegos.',
    gameLocation: 'assets/props/patio/decor.png',
  }),
  seed({
    id: 'icono-estrella',
    name: 'Icono de estrella',
    kind: 'icono',
    description:
      'Estrella dorada para recompensas y contadores, con contorno consistente y transparencia.',
    gameLocation: 'assets/ui/icons/star.png',
  }),
  seed({
    id: 'interfaz-hud',
    name: 'Marco del HUD',
    kind: 'interfaz',
    description:
      'Paneles, botones redondos y marcos del HUD sin texto, listos para superponer etiquetas en el juego.',
    gameLocation: 'assets/ui/hud/frame.png',
  }),
  seed({
    id: 'fondo-patio',
    name: 'Fondo del patio',
    kind: 'fondo',
    description:
      'Fondo ilustrado del patio de juegos con cielo, edificio y vegetación, sin personajes ni texto.',
    gameLocation: 'assets/backgrounds/patio.png',
    spec: { transparent: false },
  }),
  seed({
    id: 'voz-vale-saludo',
    name: 'Maestra Vale · saludo',
    kind: 'voz',
    description: '¡Hola! Soy la maestra Vale. ¡Vamos a jugar!',
    gameLocation: 'assets/audio/voices/vale/greeting.wav',
  }),
  seed({
    id: 'voz-aranza-saludo',
    name: 'Maestra Aranza · saludo',
    kind: 'voz',
    description: '¡Hola! Soy la maestra Aranza.',
    gameLocation: 'assets/audio/voices/aranza/greeting.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'dialogo-aranza-artes',
    name: 'Maestra Aranza · salón de artes',
    kind: 'dialogo',
    description:
      'En el salón de artes pintamos, recortamos y creamos con muchos colores.',
    gameLocation: 'assets/audio/voices/aranza/art-room.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-aranza-mural',
    name: 'Maestra Aranza · el mural',
    kind: 'dialogo',
    description: 'Toca el mural para descubrir lo que hacemos aquí.',
    gameLocation: 'assets/audio/voices/aranza/mural.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'voz-julia-saludo',
    name: 'Maestra Julia · saludo',
    kind: 'voz',
    description: '¡Hola! Soy la maestra Julia.',
    gameLocation: 'assets/audio/voices/julia/greeting.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'dialogo-julia-manualidades',
    name: 'Maestra Julia · manualidades',
    kind: 'dialogo',
    description: 'Me encanta pintar y hacer manualidades con ustedes.',
    gameLocation: 'assets/audio/voices/julia/crafts.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-julia-imaginar',
    name: 'Maestra Julia · imaginar',
    kind: 'dialogo',
    description: 'El arte nos ayuda a imaginar y a expresar lo que sentimos.',
    gameLocation: 'assets/audio/voices/julia/imagination.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-juanito-bienvenida',
    name: 'Juanito · bienvenida',
    kind: 'dialogo',
    description:
      '¡Bienvenido a la Escuela Modelo! Muévete con las flechas y acércate a las estrellas brillantes.',
    gameLocation: 'assets/audio/voices/juanito/welcome.wav',
    spec: { durationSeconds: 6 },
  }),
  seed({
    id: 'instruccion-contar',
    name: 'Instrucción · contar juguetes',
    kind: 'instruccion',
    description: '¿Cuántos juguetes hay? Toca una respuesta y luego confirma.',
    gameLocation: 'assets/audio/instructions/count.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'voz-missnat-colores',
    name: 'Miss Nat · colores en inglés',
    kind: 'voz',
    description: 'Hello! I am Miss Nat. Let us learn the colors in English!',
    gameLocation: 'assets/audio/voices/miss-nat/hello.wav',
    spec: { language: 'en-US' },
  }),
  seed({
    id: 'voz-wendy-saludo',
    name: 'Maestra Wendy · saludo',
    kind: 'voz',
    description:
      '¡Hola! Soy la maestra Wendy. Bienvenido al salón de segundo de kínder.',
    gameLocation: 'assets/audio/voices/wendy/greeting.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'voz-ceci-saludo',
    name: 'Directora Ceci · saludo',
    kind: 'voz',
    description: '¡Hola! Soy la directora Ceci.',
    gameLocation: 'assets/audio/voices/ceci/greeting.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'dialogo-juanito-controles',
    name: 'Juanito · controles',
    kind: 'dialogo',
    description:
      'Muévete con las flechas o con las teclas W, A, S y D. En tablet usa el joystick.',
    gameLocation: 'assets/audio/voices/juanito/controls.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-juanito-interaccion',
    name: 'Juanito · cómo interactuar',
    kind: 'dialogo',
    description:
      'Acércate a las personas y a las estrellas brillantes. Toca el botón de interacción o la tecla E.',
    gameLocation: 'assets/audio/voices/juanito/interact.wav',
    spec: { durationSeconds: 6 },
  }),
  seed({
    id: 'dialogo-vale-explorar',
    name: 'Maestra Vale · explorar la escuela',
    kind: 'dialogo',
    description:
      'Explora el patio y visita los salones. Cada rincón guarda una aventura.',
    gameLocation: 'assets/audio/voices/vale/explore.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-wendy-salon',
    name: 'Maestra Wendy · salón de lectura',
    kind: 'dialogo',
    description:
      'Aquí practicamos las letras y los sonidos con cuentos.',
    gameLocation: 'assets/audio/voices/wendy/reading.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-ceci-salon',
    name: 'Directora Ceci · bienvenida',
    kind: 'dialogo',
    description:
      'Me alegra recibirte en la Escuela Modelo. Explora, juega y aprende a tu ritmo.',
    gameLocation: 'assets/audio/voices/ceci/welcome.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-vale-pista',
    name: 'Maestra Vale · pista',
    kind: 'dialogo',
    description:
      'Si necesitas ayuda, toca el botón de pista dentro de las actividades.',
    gameLocation: 'assets/audio/voices/vale/hint.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-wendy-estrella',
    name: 'Maestra Wendy · estrella de lectura',
    kind: 'dialogo',
    description:
      'Toca la estrella del rincón de lectura cuando quieras jugar.',
    gameLocation: 'assets/audio/voices/wendy/star.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-ceci-ayuda',
    name: 'Directora Ceci · pedir ayuda',
    kind: 'dialogo',
    description:
      'Si necesitas ayuda, habla conmigo o con tus maestras.',
    gameLocation: 'assets/audio/voices/ceci/help.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-ceci-prueba',
    name: 'Directora Ceci · prueba divertida',
    kind: 'dialogo',
    description:
      'Antes de explorar, hagamos una prueba divertida para conocer lo que ya sabes.',
    gameLocation: 'assets/audio/voices/ceci/evaluation-intro.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'dialogo-ceci-sin-respuestas-malas',
    name: 'Directora Ceci · sin respuestas malas',
    kind: 'dialogo',
    description:
      'No hay respuestas malas: solo quiero saber qué te gusta y qué podemos aprender juntos.',
    gameLocation: 'assets/audio/voices/ceci/no-wrong-answers.wav',
    spec: { durationSeconds: 6 },
  }),
  seed({
    id: 'dialogo-ceci-recuerda',
    name: 'Directora Ceci · rincones de la escuela',
    kind: 'dialogo',
    description:
      'Recuerda: puedes visitar el Jardín Matemático, el rincón de lectura y el English corner.',
    gameLocation: 'assets/audio/voices/ceci/reminder.wav',
    spec: { durationSeconds: 6 },
  }),
  seed({
    id: 'dialogo-missnat-saludo',
    name: 'Miss Nat · saludo',
    kind: 'dialogo',
    description: 'Hello! I am Miss Nat.',
    gameLocation: 'assets/audio/voices/miss-nat/greeting.wav',
    spec: { durationSeconds: 2, language: 'en-US' },
  }),
  seed({
    id: 'dialogo-missnat-escuchar',
    name: 'Miss Nat · escuchar con atención',
    kind: 'dialogo',
    description:
      'Listen carefully and tap the answer you think is right.',
    gameLocation: 'assets/audio/voices/miss-nat/listen.wav',
    spec: { durationSeconds: 4, language: 'en-US' },
  }),
  seed({
    id: 'dialogo-alumno-hola',
    name: 'Alumno · saludo',
    kind: 'dialogo',
    description: '¡Hola! Estoy jugando con mis amigos.',
    gameLocation: 'assets/audio/voices/students/hello.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'dialogo-alumno-artes',
    name: 'Alumno · salón de artes',
    kind: 'dialogo',
    description: '¿Ya conoces el salón de artes? Tiene muchos colores.',
    gameLocation: 'assets/audio/voices/students/art-room.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'dialogo-alumno-explorar',
    name: 'Alumno · explorar juntos',
    kind: 'dialogo',
    description: 'Me gusta explorar la escuela contigo.',
    gameLocation: 'assets/audio/voices/students/explore.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'dialogo-missnat-ingles',
    name: 'Miss Nat · English corner',
    kind: 'dialogo',
    description:
      'Welcome to the English corner. Let us learn colors, animals and new words.',
    gameLocation: 'assets/audio/voices/miss-nat/welcome.wav',
    spec: { durationSeconds: 6, language: 'en-US' },
  }),
  seed({
    id: 'instruccion-lectura-letra',
    name: 'Instrucción · letra escondida',
    kind: 'instruccion',
    description:
      'Encuentra la letra que te pide la maestra. Toca la letra correcta.',
    gameLocation: 'assets/audio/instructions/reading-letter.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'instruccion-lectura-sonido',
    name: 'Instrucción · sonido inicial',
    kind: 'instruccion',
    description:
      'Escucha la palabra y toca la letra con la que empieza.',
    gameLocation: 'assets/audio/instructions/reading-sound.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'instruccion-lectura-imagen',
    name: 'Instrucción · libro mágico',
    kind: 'instruccion',
    description:
      'Toca la imagen que corresponde a la palabra.',
    gameLocation: 'assets/audio/instructions/reading-picture.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-mate-cantidad',
    name: 'Instrucción · grupo correcto',
    kind: 'instruccion',
    description:
      'Toca el grupo que tiene la cantidad que te pido.',
    gameLocation: 'assets/audio/instructions/math-quantity.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-mate-comparar',
    name: 'Instrucción · más y menos',
    kind: 'instruccion',
    description:
      'Compara los dos grupos y toca el que tiene más o el que tiene menos.',
    gameLocation: 'assets/audio/instructions/math-compare.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'instruccion-mate-mas',
    name: 'Instrucción · elegir el grupo con más',
    kind: 'instruccion',
    description: 'Toca el grupo que tiene más objetos.',
    gameLocation: 'assets/audio/instructions/math-more.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-mate-menos',
    name: 'Instrucción · elegir el grupo con menos',
    kind: 'instruccion',
    description: 'Toca el grupo que tiene menos objetos.',
    gameLocation: 'assets/audio/instructions/math-less.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-confirmar',
    name: 'Instrucción · confirmar respuesta',
    kind: 'instruccion',
    description:
      'Toca una respuesta y luego confirma.',
    gameLocation: 'assets/audio/instructions/confirm.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-ingles-confirmar',
    name: 'Instruction · confirm answer',
    kind: 'instruccion',
    description:
      'Choose a number, then tap confirm.',
    gameLocation: 'assets/audio/instructions/confirm-en.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'instruccion-pista',
    name: 'Instrucción · usar la pista',
    kind: 'instruccion',
    description:
      'Si necesitas ayuda, toca el botón de pista.',
    gameLocation: 'assets/audio/instructions/hint.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-siguiente',
    name: 'Instrucción · siguiente pregunta',
    kind: 'instruccion',
    description:
      '¡Muy bien! Vamos a la siguiente pregunta.',
    gameLocation: 'assets/audio/instructions/next.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-practica',
    name: 'Instrucción · modo práctica',
    kind: 'instruccion',
    description:
      'Toca una respuesta. Si necesitas ayuda, usa la pista.',
    gameLocation: 'assets/audio/instructions/practice.wav',
    spec: { durationSeconds: 4 },
  }),
  seed({
    id: 'instruccion-elegir-actividad',
    name: 'Instrucción · elegir actividad',
    kind: 'instruccion',
    description: 'Elige la actividad que quieras jugar.',
    gameLocation: 'assets/audio/instructions/choose-activity.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'instruccion-elegir-actividad-en',
    name: 'Instruction · choose activity',
    kind: 'instruccion',
    description: 'Choose the activity you want to play.',
    gameLocation: 'assets/audio/instructions/choose-activity-en.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'instruccion-ingles-colores',
    name: 'Instruction · find the color',
    kind: 'instruccion',
    description:
      'Listen and find the color.',
    gameLocation: 'assets/audio/instructions/english-colors.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'instruccion-ingles-animales',
    name: 'Instruction · count the animals',
    kind: 'instruccion',
    description:
      'How many animals do you see? Count them and choose the number.',
    gameLocation: 'assets/audio/instructions/english-animals.wav',
    spec: { durationSeconds: 5, language: 'en-US' },
  }),
  seed({
    id: 'instruccion-ingles-objetos',
    name: 'Instruction · match the word',
    kind: 'instruccion',
    description:
      'Tap the picture that matches the word.',
    gameLocation: 'assets/audio/instructions/english-objects.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'voz-missnat-animales',
    name: 'Miss Nat · animales en inglés',
    kind: 'voz',
    description:
      'Let us count the animals in English!',
    gameLocation: 'assets/audio/voices/miss-nat/animals.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'voz-missnat-objetos',
    name: 'Miss Nat · objetos en inglés',
    kind: 'voz',
    description:
      'Let us match English words with pictures!',
    gameLocation: 'assets/audio/voices/miss-nat/objects.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'reaccion-correcto',
    name: 'Reacción · respuesta correcta',
    kind: 'reaccion',
    description: '¡Muy bien!',
    gameLocation: 'assets/audio/reactions/correct.wav',
    spec: { durationSeconds: 1 },
  }),
  seed({
    id: 'reaccion-casi',
    name: 'Reacción · casi lo logras',
    kind: 'reaccion',
    description: '¡Casi! Vamos a ver la respuesta correcta.',
    gameLocation: 'assets/audio/reactions/almost.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'reaccion-english-great',
    name: 'Reaction · great job',
    kind: 'reaccion',
    description: 'Great job!',
    gameLocation: 'assets/audio/reactions/great-en.wav',
    spec: { durationSeconds: 1, language: 'en-US' },
  }),
  seed({
    id: 'reaccion-english-almost',
    name: 'Reaction · almost',
    kind: 'reaccion',
    description: 'Almost! Let us look at the correct answer.',
    gameLocation: 'assets/audio/reactions/almost-en.wav',
    spec: { durationSeconds: 3, language: 'en-US' },
  }),
  seed({
    id: 'reaccion-fin-actividad',
    name: 'Reacción · fin de actividad',
    kind: 'reaccion',
    description: 'Terminaste la actividad. ¡Lo lograste!',
    gameLocation: 'assets/audio/reactions/activity-complete.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'reaccion-evaluacion-fin',
    name: 'Reacción · fin de la evaluación',
    kind: 'reaccion',
    description:
      '¡Muy bien! Ya te conozco un poco mejor. Ahora exploremos juntos la escuela.',
    gameLocation: 'assets/audio/reactions/evaluation-complete.wav',
    spec: { durationSeconds: 5 },
  }),
  seed({
    id: 'reaccion-nueva-actividad',
    name: 'Reacción · nueva actividad',
    kind: 'reaccion',
    description: '¡Vamos a empezar una nueva actividad!',
    gameLocation: 'assets/audio/reactions/new-activity.wav',
    spec: { durationSeconds: 3 },
  }),
  seed({
    id: 'reaccion-alumno-celebracion',
    name: 'Alumno · celebración',
    kind: 'reaccion',
    description: '¡Bravo! Lo lograste.',
    gameLocation: 'assets/audio/reactions/student-bravo.wav',
    spec: { durationSeconds: 2 },
  }),
  seed({
    id: 'efecto-estrella',
    name: 'Efecto de estrella',
    kind: 'efecto',
    description: 'Sonido brillante y breve al completar una actividad.',
    gameLocation: 'assets/audio/sfx/star.wav',
    spec: { durationSeconds: 1 },
  }),
  seed({
    id: 'ambiente-jardin',
    name: 'Ambiente del jardín',
    kind: 'ambiente',
    description: 'Pájaros y brisa suave en el jardín de la escuela, en bucle.',
    gameLocation: 'assets/audio/ambience/garden.wav',
    spec: { durationSeconds: 12, loop: true },
  }),
  seed({
    id: 'musica-escuela',
    name: 'Música de la escuela',
    kind: 'musica',
    description: 'Melodía alegre y tranquila para explorar la escuela, en bucle.',
    gameLocation: 'assets/audio/music/school-theme.wav',
    spec: { durationSeconds: 12, loop: true },
  }),
  ...questionSpeechSeeds(),
];

function questionSpeechSeeds(): AssetRecord[] {
  return questionSpeechLines().map((line) => {
    const letter = /^Encuentra la letra (.+)$/.exec(line.text)?.[1];
    return seed({
      id: line.id,
      name: letter ? `Pregunta · letra ${letter}` : `Pregunta · ${line.text}`,
      kind: 'dialogo',
      description: line.text,
      gameLocation: `assets/audio/questions/${line.id}.wav`,
      spec: { durationSeconds: 4, language: line.lang },
    });
  });
}

export const CATALOG_BY_ID: Record<string, AssetRecord> = Object.fromEntries(
  SEED_ASSETS.map((asset) => [asset.id, asset]),
);
