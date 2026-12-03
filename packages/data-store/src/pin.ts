import { getDb } from './db';

const PIN_ITERATIONS = 120_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function derivePin(pin: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Este navegador no permite proteger el PIN. Usa HTTPS o localhost.');
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}

export async function hasPin(): Promise<boolean> {
  return Boolean(await getDb().parentAuth.get('pin'));
}

export async function setPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('El PIN debe tener entre 4 y 8 dígitos.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePin(pin, salt, PIN_ITERATIONS);
  await getDb().parentAuth.put({
    id: 'pin',
    salt: bytesToBase64(salt),
    hash: bytesToBase64(hash),
    iterations: PIN_ITERATIONS,
    createdAt: Date.now(),
  });
}

export async function verifyPin(pin: string): Promise<boolean> {
  const auth = await getDb().parentAuth.get('pin');
  if (!auth) return false;
  const derived = await derivePin(pin, base64ToBytes(auth.salt), auth.iterations);
  return timingSafeEqual(derived, base64ToBytes(auth.hash));
}

export async function changePin(currentPin: string, nextPin: string): Promise<boolean> {
  if (!(await verifyPin(currentPin))) return false;
  await setPin(nextPin);
  return true;
}

export async function removePin(): Promise<void> {
  await getDb().parentAuth.delete('pin');
}
