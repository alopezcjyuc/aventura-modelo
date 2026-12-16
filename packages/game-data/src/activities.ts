import type { ActivityDefinition, ActivityKind, Question } from '@aventura/shared-types';

export const ACTIVITIES: ActivityDefinition[] = [
  {
    id: 'lectura-vocales',
    name: 'La letra escondida',
    area: 'lectura',
    icon: 'letters',
    description: 'Encuentra la letra que te pide la maestra.',
    kind: 'find-letter',
    skills: ['lec-letras', 'lec-vocales'],
  },
  {
    id: 'lectura-sonidos',
    name: '¿Con qué sonido empieza?',
    area: 'lectura',
    icon: 'ear',
    description: 'Escucha una palabra y descubre su primera letra.',
    kind: 'initial-sound',
    skills: ['lec-sonidos', 'lec-letras'],
  },
  {
    id: 'lectura-imagenes',
    name: 'El libro mágico',
    area: 'lectura',
    icon: 'book',
    description: 'Une palabras con sus imágenes.',
    kind: 'image-word',
    skills: ['lec-imagenes', 'lec-palabras'],
  },
  {
    // PRD 3.0 LM-06: banco ampliado de palabras con categorías del aula.
    id: 'lectura-biblioteca',
    name: 'Biblioteca de palabras',
    area: 'lectura',
    icon: 'book',
    description: 'Encuentra imágenes de animales, comida y útiles de la escuela.',
    kind: 'image-word',
    skills: ['lec-palabras', 'lec-imagenes'],
  },
  {
    // Fase 7: plantilla de minijuego nuevo sobre el pipeline (primer juego de Lenguaje II).
    id: 'lectura-rimas',
    name: 'Rimas divertidas',
    area: 'lectura',
    icon: 'chat',
    description: 'Escucha una palabra y encuentra la que rima con ella.',
    kind: 'rhyme-pair',
    skills: ['lec-sonidos', 'lec-palabras'],
  },
  {
    // Fase 8 LM-02: fábrica de sílabas en modo tocar (hueco por completar).
    id: 'lectura-silabas',
    name: 'Fábrica de sílabas',
    area: 'lectura',
    icon: 'letters',
    description: 'Descubre la sílaba que completa la palabra.',
    kind: 'syllable-next',
    skills: ['lec-sonidos', 'lec-letras'],
  },
  {
    // Fase 8 LM-03: construye la palabra completando la letra que falta.
    id: 'lectura-construye',
    name: 'Construye la palabra',
    area: 'lectura',
    icon: 'book',
    description: 'Completa la palabra y descubre la letra que falta.',
    kind: 'letter-next',
    skills: ['lec-letras', 'lec-palabras'],
  },
  {
    // Fase 8 LM-04: ordena escenas de los cuentos del taller.
    id: 'lectura-historia',
    name: 'Ordena la historia',
    area: 'lectura',
    icon: 'image',
    description: 'Mira las escenas y elige la que falta en el cuento.',
    kind: 'story-order',
    skills: ['lec-palabras', 'lec-imagenes'],
  },
  {
    // Fase 8 LM-05: mensaje de un personaje y elección de la acción adecuada.
    id: 'lectura-mensaje',
    name: 'Mensaje misterioso',
    area: 'lectura',
    icon: 'chat',
    description: 'Escucha el mensaje de un personaje y elige qué hacer.',
    kind: 'message-choice',
    skills: ['lec-palabras', 'lec-imagenes'],
  },
  {
    // Fase 8 LM-07: mensajes cortos con sellos-palabra y un hueco por completar.
    id: 'lectura-escribir',
    name: 'Escritor de mensajes',
    area: 'lectura',
    icon: 'edit',
    description: 'Completa mensajes con el sello que falta.',
    kind: 'message-compose',
    skills: ['lec-letras', 'lec-palabras'],
  },
  {
    // Fase 8 LM-08: pistas de lugar en el mensaje y elección de la interpretación.
    id: 'lectura-intencion',
    name: '¿Qué quiso decir?',
    area: 'lectura',
    icon: 'compass',
    description: 'Escucha las pistas de lugar y elige qué quiso decir.',
    kind: 'message-choice',
    skills: ['lec-palabras', 'lec-imagenes'],
  },
  {
    // Fase 8 LM-01: reutiliza initial-sound con un banco ampliado de pistas.
    id: 'lectura-detective',
    name: 'Detective de sonidos',
    area: 'lectura',
    icon: 'ear',
    description: 'Escucha la pista y descubre la letra inicial de la palabra.',
    kind: 'initial-sound',
    skills: ['lec-sonidos', 'lec-letras'],
  },
  {
    id: 'mate-conteo',
    name: 'Cuenta los juguetes',
    area: 'matematicas',
    icon: 'toy',
    description: 'Cuenta los objetos y elige el número.',
    kind: 'count-objects',
    skills: ['mat-conteo', 'mat-cantidad'],
  },
  {
    id: 'mate-cantidad',
    name: 'El grupo correcto',
    area: 'matematicas',
    icon: 'math',
    description: 'Encuentra el grupo con la cantidad pedida.',
    kind: 'number-quantity',
    skills: ['mat-cantidad', 'mat-conteo'],
  },
  {
    // Fase 9 MT-02: reutiliza number-quantity con una tarjeta de número.
    id: 'mate-constructor',
    name: 'Constructor de números',
    area: 'matematicas',
    icon: 'math',
    description: 'Mira el número y toca el grupo con esa cantidad.',
    kind: 'number-quantity',
    skills: ['mat-cantidad', 'mat-conteo'],
  },
  {
    id: 'mate-comparar',
    name: 'Más y menos',
    area: 'matematicas',
    icon: 'scale',
    description: 'Compara dos grupos y elige el que tiene más o menos.',
    kind: 'compare-groups',
    skills: ['mat-comparar', 'mat-conteo'],
  },
  {
    id: 'mate-patrones',
    name: 'La secuencia mágica',
    area: 'matematicas',
    icon: 'math',
    description: 'Mira el patrón y descubre qué figura sigue.',
    kind: 'finish-pattern',
    skills: ['mat-patrones'],
  },
  {
    // Fase 9 MT-05: patrones con reglas AAB/ABC y huecos interiores.
    id: 'mate-detective-patrones',
    name: 'Detective de patrones',
    area: 'matematicas',
    icon: 'compass',
    description: 'Descubre la regla del patrón y elige la figura que sigue.',
    kind: 'finish-pattern',
    skills: ['mat-patrones'],
  },
  {
    id: 'mate-figuras',
    name: 'Figuras escondidas',
    area: 'matematicas',
    icon: 'math',
    description: 'Reconoce círculos, cuadrados y triángulos.',
    kind: 'find-shape',
    skills: ['mat-figuras'],
  },
  {
    // Fase 9 MT-06: figuras armadas con piezas básicas; hay que elegir la que falta.
    id: 'mate-figuras-construccion',
    name: 'Figuras en construcción',
    area: 'matematicas',
    icon: 'math',
    description: 'Mira una figura armada con piezas y elige la que falta.',
    kind: 'find-shape',
    skills: ['mat-figuras'],
  },
  {
    id: 'mate-sumas',
    name: 'Sumas en el patio',
    area: 'matematicas',
    icon: 'toy',
    description: 'Junta los objetos y cuenta cuántos hay en total.',
    kind: 'sum-objects',
    skills: ['mat-suma', 'mat-conteo'],
  },
  {
    // Fase 9 MT-03: el segundo grupo entra volando pieza por pieza.
    id: 'mate-sumas-movimiento',
    name: 'Sumas en movimiento',
    area: 'matematicas',
    icon: 'toy',
    description: 'Mira cómo llegan los objetos y cuenta el total.',
    kind: 'sum-objects',
    skills: ['mat-suma', 'mat-conteo'],
  },
  {
    id: 'mate-restas',
    name: '¿Cuántos quedan?',
    area: 'matematicas',
    icon: 'toy',
    description: 'Quita objetos y descubre cuántos quedan.',
    kind: 'sub-objects',
    skills: ['mat-resta', 'mat-conteo'],
  },
  {
    // Fase 9 MT-04: el grupo que se quita se desprende volando del grupo.
    id: 'mate-restas-movimiento',
    name: 'Restas en movimiento',
    area: 'matematicas',
    icon: 'toy',
    description: 'Mira cómo se van los objetos y cuenta los que quedan.',
    kind: 'sub-objects',
    skills: ['mat-resta', 'mat-conteo'],
  },
  {
    id: 'mate-clasificar',
    name: 'El que no pertenece',
    area: 'matematicas',
    icon: 'scale',
    description: 'Encuentra el objeto que no va con los demás.',
    kind: 'classify-odd',
    skills: ['mat-clasificar'],
  },
  {
    // Fase 9 MT-09: cada pieza que llega por la banda va a la canasta de su criterio.
    id: 'mate-clasificar-fabrica',
    name: 'Fábrica de clasificaciones',
    area: 'matematicas',
    icon: 'scale',
    description: 'Mira cómo llega cada pieza y elige su canasta.',
    kind: 'classify-odd',
    skills: ['mat-clasificar'],
  },
  {
    id: 'mate-medir',
    name: 'Torres y tamaños',
    area: 'matematicas',
    icon: 'scale',
    description: 'Compara torres y elige la más alta o la más baja.',
    kind: 'compare-height',
    skills: ['mat-medir'],
  },
  {
    // Fase 9 MT-07: altura, peso y capacidad simulados sin instrumentos.
    id: 'mate-medir-mundo',
    name: 'Medimos el mundo',
    area: 'matematicas',
    icon: 'scale',
    description: 'Compara alturas, pesos y lo que cabe en cada recipiente.',
    kind: 'compare-height',
    skills: ['mat-medir'],
  },
  {
    // Fase 9 MT-08: recorridos sobre una cuadrícula con una flecha por descubrir.
    id: 'mate-mapa',
    name: 'Mapa matemático',
    area: 'matematicas',
    icon: 'compass',
    description: 'Sigue el camino y toca la flecha que falta.',
    kind: 'map-route',
    skills: ['mat-espacio'],
  },
  {
    // Fase 9 MT-01: mercado de la escuela, contar y entregar sin dinero.
    id: 'mate-mercado',
    name: 'Mercado de la escuela',
    area: 'matematicas',
    icon: 'sprout',
    description: 'Cuenta lo que pide la clienta y elige la canasta.',
    kind: 'market-serve',
    skills: ['mat-conteo', 'mat-cantidad'],
  },
  {
    // Fase 9 MT-10: rutinas del día con reloj y un momento por descubrir.
    id: 'mate-reloj',
    name: 'Reloj de actividades',
    area: 'matematicas',
    icon: 'clock',
    description: 'Mira el reloj y elige la actividad que va en la rutina.',
    kind: 'routine-order',
    skills: ['mat-tiempo'],
  },
  // English corner · temario K2 (guía English Study guide k2).
  {
    id: 'ingles-saludos',
    name: 'Greetings',
    area: 'ingles',
    icon: 'chat',
    description: 'Listen and choose the right greeting.',
    kind: 'greeting-choice',
    skills: ['ing-saludos'],
  },
  {
    id: 'ingles-instrucciones',
    name: 'Follow the instructions',
    area: 'ingles',
    icon: 'hand',
    description: 'Listen to the class instructions and find the picture.',
    kind: 'follow-instruction',
    skills: ['ing-instrucciones'],
  },
  {
    id: 'ingles-numeros',
    name: 'Numbers 1 to 10',
    area: 'ingles',
    icon: 'math',
    description: 'Listen and find the numbers from one to ten in English.',
    kind: 'number-word',
    skills: ['ing-numeros'],
  },
  {
    id: 'ingles-colores',
    name: 'Find the color',
    area: 'ingles',
    icon: 'palette',
    description: 'Listen to a color in English and find it.',
    kind: 'find-color',
    skills: ['ing-colores', 'ing-vocabulario'],
  },
  {
    id: 'ingles-animales',
    name: 'Count the animals',
    area: 'ingles',
    icon: 'paw',
    description: 'Count the animals and choose the number in English.',
    kind: 'count-animals',
    skills: ['ing-animales', 'ing-numeros'],
  },
  {
    id: 'ingles-objetos',
    name: 'Match the word',
    area: 'ingles',
    icon: 'book',
    description: 'Match English words with their pictures.',
    kind: 'match-word',
    skills: ['ing-vocabulario'],
  },
  {
    id: 'ingles-utiles',
    name: 'My school bag',
    area: 'ingles',
    icon: 'school',
    description: 'Match school things and clothes in English with their pictures.',
    kind: 'match-word',
    skills: ['ing-utiles', 'ing-vocabulario'],
  },
  {
    id: 'ingles-sentidos',
    name: 'My five senses',
    area: 'ingles',
    icon: 'ear',
    description: 'Match the five senses in English with their pictures.',
    kind: 'match-word',
    skills: ['ing-sentidos', 'ing-vocabulario'],
  },
  {
    id: 'ingles-acciones',
    name: 'Action words',
    area: 'ingles',
    icon: 'toy',
    description: 'Match action words in English with their pictures: swim, read and play.',
    kind: 'match-word',
    skills: ['ing-acciones', 'ing-vocabulario'],
  },
  {
    id: 'ingles-casa',
    name: 'My house',
    area: 'ingles',
    icon: 'home',
    description: 'Match the rooms of the house in English with their pictures.',
    kind: 'match-word',
    skills: ['ing-casa', 'ing-vocabulario'],
  },
];

export const ACTIVITY_BY_ID: Record<string, ActivityDefinition> = Object.fromEntries(
  ACTIVITIES.map((activity) => [activity.id, activity]),
);

export const STATION_ACTIVITIES: Record<'lectura' | 'matematicas' | 'ingles', string[]> = {
  lectura: [
    'lectura-vocales',
    'lectura-sonidos',
    'lectura-imagenes',
    'lectura-biblioteca',
    'lectura-rimas',
    'lectura-silabas',
    'lectura-construye',
    'lectura-historia',
    'lectura-mensaje',
    'lectura-escribir',
    'lectura-intencion',
    'lectura-detective',
  ],
  matematicas: [
    'mate-conteo',
    'mate-cantidad',
    'mate-comparar',
    'mate-patrones',
    'mate-detective-patrones',
    'mate-figuras',
    'mate-figuras-construccion',
    'mate-sumas',
    'mate-sumas-movimiento',
    'mate-restas',
    'mate-restas-movimiento',
    'mate-clasificar',
    'mate-medir',
    'mate-medir-mundo',
    'mate-mercado',
    'mate-constructor',
  ],
  ingles: [
    'ingles-saludos',
    'ingles-instrucciones',
    'ingles-numeros',
    'ingles-colores',
    'ingles-animales',
    'ingles-objetos',
    'ingles-utiles',
    'ingles-sentidos',
    'ingles-acciones',
    'ingles-casa',
  ],
};

// null = sin clip grabado; se usa la voz del navegador con el texto de la pregunta.
export const ACTIVITY_INSTRUCTION_AUDIO: Record<ActivityKind, string | null> = {
  'find-letter': 'instruccion-lectura-letra',
  'initial-sound': 'instruccion-lectura-sonido',
  'image-word': 'instruccion-lectura-imagen',
  'count-objects': 'instruccion-contar',
  'number-quantity': 'instruccion-mate-cantidad',
  'compare-groups': 'instruccion-mate-comparar',
  'finish-pattern': 'instruccion-mate-patrones',
  'find-shape': 'instruccion-mate-figuras',
  'sum-objects': 'instruccion-mate-sumas',
  'sub-objects': 'instruccion-mate-restas',
  'classify-odd': 'instruccion-mate-clasificar',
  'compare-height': 'instruccion-mate-medir',
  'find-color': 'instruccion-ingles-colores',
  'count-animals': 'instruccion-ingles-animales',
  'match-word': 'instruccion-ingles-objetos',
  'greeting-choice': null,
  'follow-instruction': null,
  'number-word': null,
  'rhyme-pair': null,
  'syllable-next': null,
  'letter-next': null,
  'story-order': null,
  'message-choice': null,
  'message-compose': null,
  'market-serve': null,
  'map-route': null,
  'routine-order': null,
};

export function instructionAudioFor(
  question: Pick<Question, 'kind' | 'instruction'> & { speechEn?: string },
): string | null {
  // LM-01 comparte el tipo initial-sound pero usa su propia instrucción de pista.
  if (question.kind === 'initial-sound' && question.instruction.includes('pista')) return null;
  // MT-06 comparte find-shape con una instrucción propia: la voz del navegador la lee.
  if (question.kind === 'find-shape' && question.instruction.includes('falta')) return null;
  // Los bancos nuevos de match-word comparten kind con «Match the word» pero la voz lee
  // la frase propia de cada palabra («Find the picture for …») en lugar del clip genérico.
  if (question.kind === 'match-word' && question.speechEn?.startsWith('Find the picture for')) {
    return null;
  }
  if (question.kind === 'compare-groups') {
    return question.instruction.includes('menos') ? 'instruccion-mate-menos' : 'instruccion-mate-mas';
  }
  if (question.kind === 'compare-height') {
    // MT-07 comparte compare-height con instrucciones propias: la voz del navegador las lee.
    if (!question.instruction.includes('torre')) return null;
    return question.instruction.includes('baja')
      ? 'instruccion-mate-mas-baja'
      : 'instruccion-mate-mas-alta';
  }
  // MT-09 comparte classify-odd con la pregunta de canastas: la voz del navegador la lee.
  if (question.kind === 'classify-odd' && !question.instruction.includes('pertenece')) return null;
  return ACTIVITY_INSTRUCTION_AUDIO[question.kind];
}

export const FEEDBACK_AUDIO = {
  correctEs: 'reaccion-correcto',
  correctEn: 'reaccion-english-great',
  almostEs: 'reaccion-casi',
  almostEn: 'reaccion-english-almost',
  complete: 'reaccion-fin-actividad',
  newActivity: 'reaccion-nueva-actividad',
} as const;
