import type { StoryScene } from './scenes';
import {
  STORY_PAGE_COUNT,
  STORY_PAGE_WORDS,
  STORY_TOTAL_WORDS,
  type Protagonist,
  type StoryLength,
  type StoryLesson,
  type StoryTheme,
} from './themes';

const THEME_LABELS: Record<StoryTheme, string> = {
  animales: 'Animales del jardín',
  espacio: 'Una aventura espacial',
  mar: 'Bajo el mar',
  selva: 'La selva',
  escuela: 'En mi escuela',
  emociones: 'Mis emociones',
};

const LESSON_LABELS: Record<StoryLesson, string> = {
  letras: 'letras',
  numeros: 'números',
  colores: 'colores',
  ingles: 'palabras en inglés',
  ninguna: 'solo imaginar',
};

const LENGTH_LABELS: Record<StoryLength, string> = {
  corta: 'corta',
  larga: 'un poco más larga',
};

export const STORY_SYSTEM_PROMPT = `Eres autor de cuentos infantiles en español de México para niñas y niños de 4 a 6 años.

Reglas obligatorias:
- Escribe un cuento cálido, claro y alegre, con final feliz.
- Cada página debe narrar con detalle: qué se ve, qué se escucha, qué sienten los personajes y qué dicen. Evita frases telegráficas o resúmenes.
- Usa frases cortas y vocabulario cotidiano, pero encadena varias frases por página para que la lectura dure.
- El protagonista se escribe siempre como {{protagonist}}. No inventes ni escribas su nombre real.
- Si hay compañero, se escribe como {{companion}}. Si no hay compañero, no uses ese marcador.
- No uses nombres propios, marcas, direcciones, teléfonos, correos ni enlaces.
- No incluyas violencia, miedo intenso, muerte, armas, romance, drogas, alcohol ni contenido adulto.
- No incluyas moralejas adultas ni instrucciones para adultos.
- Cada página debe avanzar la historia y corresponder exactamente a la escena indicada.
- Devuelve únicamente JSON válido, sin markdown, sin bloques de código y sin explicaciones.
- El JSON debe tener la forma: {"title": "...", "pages": [{"index": 0, "text": "...", "sceneId": "..."}]}.`;

export interface StoryPromptInput {
  theme: StoryTheme;
  lesson: StoryLesson;
  length: StoryLength;
  protagonist: Protagonist;
  hasCompanion: boolean;
  scenes: readonly StoryScene[];
}

export function buildStoryUserPrompt(input: StoryPromptInput): string {
  const pages = STORY_PAGE_COUNT[input.length];
  const lines = [
    `Tema: ${THEME_LABELS[input.theme]}.`,
    `Aprendizaje: ${LESSON_LABELS[input.lesson]}.`,
    `Protagonista: ${input.protagonist === 'nina' ? 'una niña' : 'un niño'}. Escribe su nombre como {{protagonist}}.`,
    input.hasCompanion
      ? 'Compañero: un amigo o amiga de la escuela. Escribe su nombre como {{companion}}.'
      : 'Sin compañero: no uses {{companion}}.',
    `Duración: ${LENGTH_LABELS[input.length]}, exactamente ${pages} páginas.`,
    `Cada página debe tener entre ${STORY_PAGE_WORDS.min} y ${STORY_PAGE_WORDS.max} palabras; el total debe quedar entre ${STORY_TOTAL_WORDS.min} y ${STORY_TOTAL_WORDS.max}.`,
    'Narra con detalle y dulzura: incluye lo que se ve, se escucha y se siente en cada escena. No resumas la historia en una sola frase por página.',
    'Escenas en orden:',
    ...input.scenes.map((scene, index) => `${index + 1}. ${scene.id} — ${scene.title}`),
    'Devuelve únicamente el objeto JSON. Cada página debe incluir "index", "text" y "sceneId".',
  ];
  return lines.join('\n');
}

export interface CoverPromptInput {
  theme: StoryTheme;
  scene: StoryScene;
  protagonist: Protagonist;
}

export function buildCoverPrompt(input: CoverPromptInput): string {
  return [
    `Portada de libro infantil en gouache, formato vertical 3:4, para un cuento sobre ${THEME_LABELS[input.theme]}.`,
    `Escenario: ${input.scene.title}. ${input.scene.prompt}`,
    `Incluye al personaje de la imagen de referencia (${input.protagonist === 'nina' ? 'una niña' : 'un niño'}) en el centro, conservando su cabello, tono de piel, ropa y accesorios.`,
    'Composición cálida, alegre y legible, con espacio libre en la parte superior para el título. Sin texto, sin letras, sin personas adicionales.',
  ].join('\n');
}

const BLOCKED_TERMS_ES = [
  'matar',
  'mato',
  'mataron',
  'asesinar',
  'asesinato',
  'muerte',
  'muerto',
  'muerta',
  'muertos',
  'muertas',
  'morir',
  'murio',
  'sangre',
  'sangriento',
  'arma',
  'armas',
  'pistola',
  'pistolas',
  'cuchillo',
  'cuchillos',
  'navaja',
  'rifle',
  'bala',
  'balas',
  'secuestro',
  'secuestrar',
  'droga',
  'drogas',
  'alcohol',
  'cerveza',
  'cigarro',
  'cigarrillo',
  'tabaco',
  'apuesta',
  'apuestas',
  'casino',
  'desnudo',
  'desnuda',
  'sexy',
  'infierno',
  'demonio',
  'diablo',
  'zombi',
  'cadaver',
  'suicidio',
  'violacion',
  'violar',
  'abuso',
  'golpear',
  'herir',
  'hirio',
  'herido',
  'tortura',
  'mutil',
] as const;

const BLOCKED_TERM_PATTERNS = BLOCKED_TERMS_ES.map((term) => ({
  term,
  pattern: new RegExp(`\\b${term}\\b`, 'i'),
}));

export function findUnsafeContent(text: string): string[] {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const issues: string[] = [];
  for (const { term, pattern } of BLOCKED_TERM_PATTERNS) {
    if (pattern.test(normalized)) issues.push(`term:${term}`);
  }
  if (/\bhttps?:\/\/|\bwww\./i.test(text)) issues.push('url');
  if (/[\w.+-]+@[\w-]+\.[\w.]+/i.test(text)) issues.push('email');
  if (/(?:\+?\d[\s-]?){9,}/.test(text)) issues.push('phone');
  return issues;
}
