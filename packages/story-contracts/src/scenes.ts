import { z } from 'zod';
import { STORY_THEMES, StoryThemeSchema, type StoryTheme } from './themes';

export const StorySafeAreaSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.1).max(1),
  height: z.number().min(0.1).max(1),
});
export type StorySafeArea = z.infer<typeof StorySafeAreaSchema>;

export const StorySceneSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(60),
  theme: StoryThemeSchema,
  title: z.string().min(1).max(60),
  prompt: z.string().min(50).max(600),
  safeArea: StorySafeAreaSchema,
});
export type StoryScene = z.infer<typeof StorySceneSchema>;

const SCENES: StoryScene[] = [
  {
    id: 'jardin-flores',
    theme: 'animales',
    title: 'Jardín de flores',
    prompt:
      "Warm gouache children's book illustration of a Mexican kindergarten garden full of marigolds, daisies and butterflies, soft golden afternoon light, visible paper grain, wide composition with an empty grassy center for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.34, width: 0.32, height: 0.56 },
  },
  {
    id: 'sendero-arboles',
    theme: 'animales',
    title: 'Sendero de árboles',
    prompt:
      "Gouache storybook path through leafy trees with dappled sunlight, small stones, wildflowers and friendly birds far away, warm green palette, empty path in the center, no text, no letters, no people.",
    safeArea: { x: 0.36, y: 0.32, width: 0.28, height: 0.58 },
  },
  {
    id: 'fuente-patitos',
    theme: 'animales',
    title: 'Fuente de patitos',
    prompt:
      "Gouache illustration of a Mexican school courtyard fountain with three toy ducks, turquoise water, terracotta tiles and potted plants, warm afternoon light, empty space in front of the fountain, no text, no letters, no people.",
    safeArea: { x: 0.35, y: 0.36, width: 0.3, height: 0.54 },
  },
  {
    id: 'colina-conejos',
    theme: 'animales',
    title: 'Colina de conejos',
    prompt:
      "Soft green hill with rabbit burrows, clover and gentle clouds, warm golden light, children's gouache storybook style, empty foreground clearing for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.4, width: 0.34, height: 0.5 },
  },
  {
    id: 'atardecer-animales',
    theme: 'animales',
    title: 'Atardecer de animales',
    prompt:
      "Golden sunset over a friendly meadow with fireflies and small silhouettes of birds far away, soft pink and amber sky, gouache texture, empty clearing in the foreground, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.38, width: 0.32, height: 0.52 },
  },
  {
    id: 'nave-despegue',
    theme: 'espacio',
    title: 'Nave al despegue',
    prompt:
      "Gouache children's book illustration of a friendly round rocket on a launch pad with soft clouds and early stars, Mexican storybook palette, warm lights, empty foreground for a character, no text, no letters, no people.",
    safeArea: { x: 0.36, y: 0.36, width: 0.28, height: 0.54 },
  },
  {
    id: 'luna-estrellas',
    theme: 'espacio',
    title: 'Luna y estrellas',
    prompt:
      "Gentle moon with soft craters and twinkling stars in a deep blue sky, paper grain and warm highlights, children's gouache illustration, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.32, width: 0.32, height: 0.58 },
  },
  {
    id: 'planeta-colores',
    theme: 'espacio',
    title: 'Planeta de colores',
    prompt:
      "Colorful ringed planet with soft hills and floating rocks, coral, teal and gold palette, children's gouache storybook style, empty plateau in the foreground, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.38, width: 0.34, height: 0.52 },
  },
  {
    id: 'estacion-espacial',
    theme: 'espacio',
    title: 'Estación espacial',
    prompt:
      "Cozy round space station room with a large window, small plants, buttons and warm lamps, soft teal and amber palette, gouache texture, empty floor in the center, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.4, width: 0.34, height: 0.52 },
  },
  {
    id: 'regreso-tierra',
    theme: 'espacio',
    title: 'Regreso a la Tierra',
    prompt:
      "Rocket descending toward a green and blue Earth with soft clouds and distant stars, warm hopeful light, children's gouache illustration, empty sky center for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.34, width: 0.32, height: 0.56 },
  },
  {
    id: 'playa-conchas',
    theme: 'mar',
    title: 'Playa de conchas',
    prompt:
      "Gouache beach with shells, gentle waves, palm shadows and a soft blue sky, warm sand, children's storybook style, empty foreground for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.4, width: 0.34, height: 0.52 },
  },
  {
    id: 'arrecife-colorido',
    theme: 'mar',
    title: 'Arrecife colorido',
    prompt:
      "Underwater coral reef with orange fish, seagrass and rising bubbles, soft blue and turquoise light, children's gouache illustration, empty sandy area in the center, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.38, width: 0.32, height: 0.54 },
  },
  {
    id: 'cueva-burbujas',
    theme: 'mar',
    title: 'Cueva de burbujas',
    prompt:
      "Magical underwater cave with glowing bubbles, seaweed and smooth stones, deep blue and violet light, children's gouache storybook style, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.36, width: 0.32, height: 0.56 },
  },
  {
    id: 'barco-amigos',
    theme: 'mar',
    title: 'Barco de amigos',
    prompt:
      "Small wooden boat with a folded sail on a calm turquoise sea, seagulls far away and warm sunlight, children's gouache illustration, empty deck in the center, no text, no letters, no people.",
    safeArea: { x: 0.35, y: 0.4, width: 0.3, height: 0.5 },
  },
  {
    id: 'atardecer-mar',
    theme: 'mar',
    title: 'Atardecer en el mar',
    prompt:
      "Sunset over a calm ocean with pink and gold reflections, gentle waves and a soft sky, children's gouache storybook style, empty beach foreground for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.42, width: 0.34, height: 0.5 },
  },
  {
    id: 'entrada-selva',
    theme: 'selva',
    title: 'Entrada de la selva',
    prompt:
      "Gouache jungle entrance with giant leaves, hanging vines and soft light rays, deep greens and warm highlights, children's storybook style, empty path in the center, no text, no letters, no people.",
    safeArea: { x: 0.36, y: 0.34, width: 0.28, height: 0.58 },
  },
  {
    id: 'rio-lianas',
    theme: 'selva',
    title: 'Río de lianas',
    prompt:
      "Jungle river with hanging vines, a small wooden bridge and turquoise water, warm filtered light, children's gouache illustration, empty riverbank in the foreground, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'arbol-gigante',
    theme: 'selva',
    title: 'Árbol gigante',
    prompt:
      "Enormous friendly jungle tree with broad roots and glowing fireflies, soft green and gold palette, children's gouache storybook style, empty clearing in the center, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.38, width: 0.32, height: 0.54 },
  },
  {
    id: 'claro-mariposas',
    theme: 'selva',
    title: 'Claro de mariposas',
    prompt:
      "Sunlit jungle clearing with blue morpho butterflies, ferns and soft flowers, warm light beams, children's gouache illustration, empty grassy center for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.38, width: 0.34, height: 0.54 },
  },
  {
    id: 'cascada-secreta',
    theme: 'selva',
    title: 'Cascada secreta',
    prompt:
      "Hidden jungle waterfall with mossy rocks, a small rainbow in the mist and a calm pool, children's gouache storybook style, empty pool edge in the foreground, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'patio-escuela',
    theme: 'escuela',
    title: 'Patio de la escuela',
    prompt:
      "Gouache Mexican kindergarten courtyard with colorful walls, planters, a small stage and papel picado far above, warm afternoon light, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.38, width: 0.34, height: 0.54 },
  },
  {
    id: 'salon-lectura',
    theme: 'escuela',
    title: 'Salón de lectura',
    prompt:
      "Cozy reading room with low bookshelves, cushions, a soft rug and warm lamps, Mexican school palette, children's gouache illustration, empty rug in the center, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'huerto-escolar',
    theme: 'escuela',
    title: 'Huerto escolar',
    prompt:
      "School vegetable garden with tomatoes, sunflowers, wooden crates and a small watering can, warm sunlight, children's gouache storybook style, empty path in the center, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'pasillo-amistad',
    theme: 'escuela',
    title: 'Pasillo de la amistad',
    prompt:
      "Bright school hallway with children's drawings on the walls, plants and warm light, soft Mexican palette, children's gouache illustration, empty floor in the center, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'fiesta-escuela',
    theme: 'escuela',
    title: 'Fiesta de la escuela',
    prompt:
      "Festive school patio with papel picado, gentle confetti, lanterns and flowers, warm and joyful light, children's gouache storybook style, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.4, width: 0.34, height: 0.52 },
  },
  {
    id: 'rincon-calma',
    theme: 'emociones',
    title: 'Rincón de calma',
    prompt:
      "Cozy calm corner with a soft rug, cushions, plants and warm light, muted greens and peach tones, children's gouache illustration, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'abrazo-amigos',
    theme: 'emociones',
    title: 'Abrazo de amigos',
    prompt:
      "Warm gouache illustration of a wooden bench under a leafy tree with soft hearts floating in the air, gentle light, empty bench in the center, no text, no letters, no people.",
    safeArea: { x: 0.35, y: 0.4, width: 0.3, height: 0.5 },
  },
  {
    id: 'jardin-alegria',
    theme: 'emociones',
    title: 'Jardín de alegría',
    prompt:
      "Bright garden with sunflowers, confetti petals and warm golden light, joyful children's gouache storybook style, empty grassy center for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.38, width: 0.34, height: 0.54 },
  },
  {
    id: 'nube-tristeza',
    theme: 'emociones',
    title: 'Nube de tristeza',
    prompt:
      "Soft blue sky with a gentle small cloud and light rain over a calm garden, tender and safe mood, children's gouache illustration, empty foreground for a character, no text, no letters, no people.",
    safeArea: { x: 0.34, y: 0.4, width: 0.32, height: 0.52 },
  },
  {
    id: 'celebracion-final',
    theme: 'emociones',
    title: 'Celebración final',
    prompt:
      "Joyful garden celebration with paper stars, flowers and warm lanterns, soft confetti and golden light, children's gouache storybook style, empty center for a character, no text, no letters, no people.",
    safeArea: { x: 0.33, y: 0.38, width: 0.34, height: 0.54 },
  },
];

export const STORY_SCENES: readonly StoryScene[] = SCENES;

export const SCENES_BY_THEME = Object.fromEntries(
  STORY_THEMES.map((theme) => [theme, SCENES.filter((scene) => scene.theme === theme)]),
) as Record<StoryTheme, StoryScene[]>;

export function scenesForTheme(theme: StoryTheme): StoryScene[] {
  return SCENES_BY_THEME[theme];
}

export function getScene(id: string): StoryScene | undefined {
  return SCENES.find((scene) => scene.id === id);
}

export function isStorySceneId(id: string): boolean {
  return SCENES.some((scene) => scene.id === id);
}
