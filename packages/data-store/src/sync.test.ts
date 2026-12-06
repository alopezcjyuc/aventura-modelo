import { describe, expect, it } from 'vitest';
import { decryptRecord, encryptRecord } from './sync';

async function makeKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

const sample = {
  id: 'player-1',
  nickname: 'Luna',
  stars: 12,
  notes: 'Texto con acentos: ñ, á, ü.',
};

describe('cifrado de sincronización', () => {
  it('cifra y descifra un registro sin exponer el contenido', async () => {
    const key = await makeKey();
    const ciphertext = await encryptRecord(key, sample);

    expect(ciphertext).not.toContain('Luna');
    expect(ciphertext).not.toContain('player-1');
    expect(await decryptRecord(key, ciphertext)).toEqual(sample);
  });

  it('usa un IV distinto en cada cifrado', async () => {
    const key = await makeKey();
    const first = await encryptRecord(key, sample);
    const second = await encryptRecord(key, sample);

    expect(first).not.toBe(second);
    expect(await decryptRecord(key, first)).toEqual(sample);
    expect(await decryptRecord(key, second)).toEqual(sample);
  });

  it('rechaza el descifrado con otra clave', async () => {
    const key = await makeKey();
    const other = await makeKey();
    const ciphertext = await encryptRecord(key, sample);

    await expect(decryptRecord(other, ciphertext)).rejects.toThrow();
  });
});
