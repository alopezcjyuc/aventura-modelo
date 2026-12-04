import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checksum } from './index';

/**
 * Verifica que los recursos de alumnos del paquete publicado cumplan el uniforme:
 * short o falda short azul y blusa o playera azul o blanca, sin otros colores.
 *
 * El manifest embebe los PNG como data URI, así que decodificamos con zlib para
 * leer los píxeles sin dependencias externas.
 */
const MANIFEST = path.resolve(__dirname, '../../../apps/game/public/assets/manifest.json');

interface Entry {
  id: string;
  version?: number;
  checksum?: string;
  file?: string;
}

interface Rgba {
  width: number;
  height: number;
  pixels: Uint8Array;
}

function decodePng(dataUrl: string): Rgba {
  const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.subarray(offset + 4, offset + 8).toString('ascii');
    const body = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      colorType = body[9];
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  expect(bitDepth).toBe(8);
  expect([2, 4, 6]).toContain(colorType);
  const channels = colorType === 6 ? 4 : colorType === 4 ? 2 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const pixels = new Uint8Array(width * height * 4);
  const previous = new Uint8Array(stride);
  const line = new Uint8Array(stride);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? line[x - channels] : 0;
      const up = previous[x];
      const upLeft = x >= channels ? previous[x - channels] : 0;
      let value = source[x];
      switch (filter) {
        case 1:
          value += left;
          break;
        case 2:
          value += up;
          break;
        case 3:
          value += (left + up) >> 1;
          break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left);
          const pb = Math.abs(p - up);
          const pc = Math.abs(p - upLeft);
          value += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
          break;
        }
        default:
          break;
      }
      line[x] = value & 0xff;
    }
    for (let x = 0; x < width; x += 1) {
      const from = x * channels;
      const to = (y * width + x) * 4;
      if (channels === 4) {
        pixels[to] = line[from];
        pixels[to + 1] = line[from + 1];
        pixels[to + 2] = line[from + 2];
        pixels[to + 3] = line[from + 3];
      } else if (channels === 2) {
        pixels[to] = pixels[to + 1] = pixels[to + 2] = line[from];
        pixels[to + 3] = line[from + 1];
      } else {
        pixels[to] = line[from];
        pixels[to + 1] = line[from + 1];
        pixels[to + 2] = line[from + 2];
        pixels[to + 3] = 255;
      }
    }
    previous.set(line);
  }
  return { width, height, pixels };
}

function pixelsIn(image: Rgba, box: [number, number, number, number]) {
  const [x0, y0, x1, y1] = box;
  const found: Array<[number, number, number]> = [];
  for (let y = Math.max(0, y0); y < Math.min(image.height, y1); y += 1) {
    for (let x = Math.max(0, x0); x < Math.min(image.width, x1); x += 1) {
      const i = (y * image.width + x) * 4;
      if (image.pixels[i + 3] < 32) continue;
      found.push([image.pixels[i], image.pixels[i + 1], image.pixels[i + 2]]);
    }
  }
  return found;
}

const isYellow = ([r, g, b]: [number, number, number]) =>
  r > 190 && g > 130 && b < 120 && r > g + 30 && g > b + 40;
const isGreen = ([r, g, b]: [number, number, number]) =>
  g > r + 25 && g > b + 20 && g > 90;
const isBlue = ([r, g, b]: [number, number, number]) => b > r + 40 && b > 130;

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { entries: Entry[] };

function asset(id: string): Entry {
  const entry = manifest.entries.find((item) => item.id === id);
  if (!entry?.file) throw new Error(`El paquete no incluye ${id}`);
  return entry;
}

describe('uniforme escolar en el paquete de assets', () => {
  it.each([
    ['personaje-nina', 'la niña'],
    ['personaje-nino', 'el niño'],
    ['animacion-nina-caminar', 'la animación de la niña'],
  ])('%s no usa amarillo ni verde en el torso', (id) => {
    const entry = asset(id);
    const image = decodePng(entry.file!);
    expect(image.width).toBe(256);
    const torso = pixelsIn(image, [82, 132, 176, 200]);
    expect(torso.length).toBeGreaterThan(200);
    expect(torso.filter(isYellow)).toHaveLength(0);
    expect(torso.filter(isGreen)).toHaveLength(0);
  });

  it('la niña viste falda o short azul', () => {
    const image = decodePng(asset('personaje-nina').file!);
    const skirt = pixelsIn(image, [82, 198, 176, 212]);
    expect(skirt.filter(isBlue).length / skirt.length).toBeGreaterThan(0.5);
  });

  it('el niño viste playera y short azul', () => {
    const image = decodePng(asset('personaje-nino').file!);
    const shirt = pixelsIn(image, [92, 150, 166, 190]);
    const shorts = pixelsIn(image, [98, 198, 160, 216]);
    expect(shirt.filter(isBlue).length / shirt.length).toBeGreaterThan(0.5);
    expect(shorts.filter(isBlue).length / shorts.length).toBeGreaterThan(0.5);
  });

  it('mantiene checksums y versiones válidas', () => {
    for (const id of ['personaje-nina', 'personaje-nino', 'animacion-nina-caminar']) {
      const entry = asset(id);
      expect(entry.checksum).toBe(checksum(entry.file!));
      expect(entry.version ?? 0).toBeGreaterThanOrEqual(2);
    }
  });
});
