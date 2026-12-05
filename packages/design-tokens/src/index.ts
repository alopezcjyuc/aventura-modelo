/**
 * Design tokens de Aventura Modelo.
 *
 * Fuente única de verdad para color, radios, espacios, sombras y tipografía.
 * Los valores son exactamente los que ya usa el juego: migrar a tokens no debe
 * cambiar ni un pixel. Cualquier cambio de aspecto se decide aquí y se refleja
 * en `tokens.css` (mantenido en sincronía por `tokens.test.ts`).
 */

/** Paleta oficial. Dirección: cartoon HD cálido y táctil. */
export const COLOR = {
  // Texto y tinta
  ink: '#14324e',
  inkDeep: '#16334f',
  inkSoft: '#31506d',
  inkMuted: '#55708a',
  inkBody: '#1f3a52',
  inkModal: '#26445e',
  inkForm: '#143452',
  muted: '#5c7387',
  mutedSoft: '#5a7590',

  // Superficies claras
  cream: '#fff9ec',
  page: '#fff8ec',
  paper: '#fffdf8',
  creamDeep: '#f4efe3',
  paperWarm: '#fff8ea',
  creamLight: '#fff5e1',

  // Azules y marino
  navy: '#0d2440',
  blue: '#1d6fd1',
  blueDark: '#15579f',
  blueDeep: '#123a5c',
  sky: '#cfe6fb',
  skySoft: '#bfe6ff',

  // Amarillos
  yellow: '#ffd15c',
  gold: '#f2c14e',
  yellowDeep: '#7a520e',
  yellowSoft: '#fff3c4',
  yellowPale: '#ffe9a8',

  // Semánticos
  green: '#3fa66a',
  greenDark: '#2f8453',
  greenAccessible: '#2f8f63',
  red: '#e05b5b',
  danger: '#b93e36',
  redPale: '#ffb3b3',
  purple: '#9b6ad6',
  orange: '#e9933b',

  // Neutros
  white: '#ffffff',
  shadow: '#071a2e',
  line: '#b9d0e6',
  disabled: '#f0f0f0',
} as const;

export type ColorName = keyof typeof COLOR;

/** Convierte un color `#rrggbb` al entero que espera Phaser. */
export function hexToNumber(value: string): number {
  const clean = value.replace('#', '');
  if (clean.length === 3) {
    const [r, g, b] = clean.split('');
    return parseInt(`${r}${r}${g}${g}${b}${b}`, 16);
  }
  return parseInt(clean, 16);
}

/** Misma paleta en enteros de 24 bits para Phaser. */
export const COLOR_HEX = Object.fromEntries(
  (Object.entries(COLOR) as Array<[ColorName, string]>).map(([name, value]) => [
    name,
    hexToNumber(value),
  ]),
) as Readonly<Record<ColorName, number>>;

/** Radios de esquina en píxeles. */
export const RADIUS = {
  xs: 8,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 18,
  xxl: 20,
  panel: 22,
  pill: 999,
} as const;

/** Escala de espacios en píxeles (múltiplos de 4). */
export const SPACE = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Sombras listas para CSS. Para Phaser usa `COLOR_HEX.shadow` con el offset. */
export const SHADOW = {
  soft: '0 4px 12px rgba(7, 26, 46, 0.18)',
  panel: '0 14px 34px rgba(13, 36, 64, 0.09)',
  canvas: '0 18px 44px rgba(13, 36, 64, 0.16)',
  button: '0 4px 0 rgba(7, 26, 46, 0.18)',
} as const;

/** Movimiento: duraciones en ms y curvas de Phaser. */
export const MOTION = {
  duration: {
    instant: 0,
    fast: 120,
    toast: 200,
    enter: 220,
    exit: 220,
    feedback: 300,
    splash: 500,
    banner: 700,
    float: 850,
    pulse: 900,
    bob: 1400,
    ambient: 9000,
  },
  ease: {
    standard: 'Sine.easeInOut',
    out: 'Sine.easeOut',
    in: 'Sine.easeIn',
    soft: 'Quad.easeOut',
    back: 'Back.easeOut',
  },
} as const;

/** Tipografía. Fredoka para títulos, Nunito para cuerpo (self-hosted, OFL). */
export const TYPE = {
  family: {
    display: '"Fredoka", "Trebuchet MS", Verdana, sans-serif',
    body: '"Nunito", "Trebuchet MS", Verdana, sans-serif',
  },
  size: {
    xs: 13,
    sm: 14,
    base: 15,
    md: 17,
    lg: 20,
    xl: 22,
    xxl: 24,
    title: 30,
    display: 46,
    hero: 64,
  },
  weight: {
    regular: 400,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.1,
    normal: 1.35,
    relaxed: 1.5,
  },
} as const;

/** Nombres canónicos de las variables CSS (`--am-*`). */
export function cssVarName(name: string): string {
  return `--am-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}
