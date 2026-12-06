import { FAMILY_CODE_DIGITS, FAMILY_CODE_WORDS, FamilyCodeSchema } from './contracts';

// 256 palabras sencillas en minúsculas: cada byte del azar elige una sin sesgo.
const FAMILY_WORDS = [
  'abeja', 'abrigo', 'agua', 'aguila', 'aire', 'ala', 'alegria', 'amigo',
  'amor', 'anillo', 'animal', 'arbol', 'arco', 'arena', 'arroyo', 'arroz',
  'atardecer', 'avenida', 'avion', 'azul', 'bailarin', 'ballena', 'banco', 'barco',
  'barro', 'bate', 'beso', 'bicicleta', 'blanco', 'boca', 'bola', 'bolsa',
  'bota', 'boton', 'brazo', 'brillo', 'brujula', 'burbuja', 'caballo', 'cabeza',
  'caja', 'cama', 'camara', 'camino', 'camisa', 'campo', 'cancion', 'canasta',
  'caracol', 'carta', 'casa', 'cascada', 'castillo', 'cebra', 'cena', 'cepillo',
  'cerro', 'cielo', 'cima', 'cinta', 'ciudad', 'cocina', 'coco', 'colina',
  'color', 'conejo', 'corazon', 'corona', 'corteza', 'cristal', 'cuaderno', 'cuento',
  'cuerda', 'cueva', 'cuna', 'dedo', 'diente', 'dinosaurio', 'dibujo', 'domingo',
  'dragon', 'dulce', 'duende', 'elefante', 'energia', 'escalera', 'estrella', 'estacion',
  'familia', 'faro', 'fiesta', 'flecha', 'flor', 'flauta', 'foca', 'fogata',
  'forma', 'fuente', 'fuerza', 'galleta', 'gallina', 'gato', 'gente', 'gigante',
  'globo', 'golondrina', 'goma', 'gota', 'grande', 'grillo', 'guitarra', 'helado',
  'hielo', 'hierba', 'hoja', 'hormiga', 'huevo', 'humo', 'idea', 'iman',
  'isla', 'jardin', 'jarra', 'jirafa', 'juego', 'jueves', 'jugo', 'luna',
  'luz', 'llave', 'llama', 'lluvia', 'madera', 'magia', 'maestro', 'maiz',
  'maleta', 'mama', 'mancha', 'mano', 'manzana', 'mapa', 'mar', 'mariposa',
  'martes', 'masa', 'medusa', 'mesa', 'metro', 'miel', 'miedo', 'miercoles',
  'milagro', 'mina', 'mochila', 'moneda', 'mono', 'montana', 'morado', 'moto',
  'mundo', 'museo', 'musica', 'naranja', 'nariz', 'nave', 'nido', 'nieve',
  'nube', 'nuez', 'oceano', 'ojo', 'ola', 'olivo', 'onda', 'orilla',
  'oro', 'oso', 'oveja', 'padre', 'pais', 'pajaro', 'palacio', 'paleta',
  'paloma', 'pan', 'pantalon', 'papel', 'parque', 'pared', 'pato', 'patito',
  'pelota', 'pelo', 'pera', 'perro', 'pescado', 'piano', 'piedra', 'pierna',
  'pinar', 'pinguino', 'pinza', 'pirata', 'piscina', 'piso', 'planeta', 'planta',
  'playa', 'plaza', 'pluma', 'prado', 'premio', 'primavera', 'primo', 'princesa',
  'puente', 'puerta', 'pulpo', 'punto', 'queso', 'radio', 'rama', 'rana',
  'raton', 'rayo', 'recuerdo', 'regalo', 'reina', 'reloj', 'reno', 'rey',
  'rincon', 'rio', 'risa', 'roca', 'rodilla', 'rojo', 'rosa', 'ropa',
  'rueda', 'ruido', 'sala', 'sal', 'sandia', 'sapo', 'selva', 'semilla',
  'sombra', 'sombrero', 'sonrisa', 'sopa', 'suelo', 'sueno', 'taza', 'teatro',
] as const;

export const FAMILY_WORD_COUNT = FAMILY_WORDS.length;

export function normalizeFamilyCode(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
}

export function isFamilyCode(input: string): boolean {
  return FamilyCodeSchema.safeParse(normalizeFamilyCode(input)).success;
}

interface WebCryptoLike {
  getRandomValues(array: Uint8Array): Uint8Array;
  subtle: {
    digest(algorithm: 'SHA-256', data: Uint8Array): Promise<ArrayBuffer>;
  };
}

function webCrypto(): WebCryptoLike {
  return (globalThis as unknown as { crypto: WebCryptoLike }).crypto;
}

function defaultRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  webCrypto().getRandomValues(bytes);
  return bytes;
}

/**
 * Seis palabras (48 bits) más cuatro dígitos (13 bits) generados en el cliente.
 * El Worker solo recibe el hash, así que nunca ve la clave de cifrado.
 */
export function generateFamilyCode(
  randomBytes: (length: number) => Uint8Array = defaultRandomBytes,
): string {
  const bytes = randomBytes(FAMILY_CODE_WORDS + 2);
  const words: string[] = [];
  for (let index = 0; index < FAMILY_CODE_WORDS; index += 1) {
    words.push(FAMILY_WORDS[bytes[index] ?? 0]!);
  }
  const digits = (bytes[6]! * 256 + bytes[7]!) % 10 ** FAMILY_CODE_DIGITS;
  return `${words.join('-')}-${String(digits).padStart(FAMILY_CODE_DIGITS, '0')}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await webCrypto().subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Hash que identifica al código sin enviarlo: el mismo en el dispositivo y en el Worker. */
export async function familyCodeHash(code: string): Promise<string> {
  return sha256Hex(normalizeFamilyCode(code));
}
