import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ACTIVITY_INSTRUCTION_AUDIO, FEEDBACK_AUDIO } from './activities';
import { NPCS } from './visual';

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, '../../../apps/game/public');
const manifest = JSON.parse(
  fs.readFileSync(path.join(publicDir, 'assets/manifest.json'), 'utf8'),
) as { entries: Array<{ id: string; file?: string }> };
const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));

function expectAudioExists(id: string): void {
  const entry = entries.get(id);
  expect(entry, `Falta el audio ${id} en assets/manifest.json`).toBeDefined();
  if (typeof entry?.file === 'string' && !entry.file.startsWith('data:')) {
    expect(fs.existsSync(path.join(publicDir, entry.file)), `${id}: ${entry.file}`).toBe(true);
  }
}

describe('cobertura de audios grabados', () => {
  it('todos los personajes tienen sus clips en el manifiesto', () => {
    for (const npc of Object.values(NPCS)) {
      for (const audioId of npc.audioIds) expectAudioExists(audioId);
    }
  });

  it('todas las instrucciones de actividades y reacciones tienen clip', () => {
    const instructionIds = new Set<string>();
    for (const id of Object.values(ACTIVITY_INSTRUCTION_AUDIO)) {
      if (id) instructionIds.add(id);
    }
    instructionIds.add('instruccion-mate-mas-alta');
    instructionIds.add('instruccion-mate-mas-baja');
    for (const id of instructionIds) expectAudioExists(id);
    for (const id of Object.values(FEEDBACK_AUDIO)) expectAudioExists(id);
  });
});
