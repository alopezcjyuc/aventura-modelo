import { describe, expect, it } from 'vitest';
import { MAPS, tileAt } from '@aventura/game-data';
import type { ZoneId } from '@aventura/game-data';
import { ZONE_BACKGROUNDS } from './backgrounds';

describe('fondos pintados', () => {
  it('cubre todas las zonas del juego', () => {
    expect(Object.keys(ZONE_BACKGROUNDS).sort()).toEqual(
      Object.keys(MAPS).sort(),
    );
  });

  it('usa claves y archivos únicos', () => {
    const keys = Object.values(ZONE_BACKGROUNDS).map((background) => background.key);
    const files = Object.values(ZONE_BACKGROUNDS).map((background) => background.file);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(files).size).toBe(files.length);
    for (const file of files) expect(file).toMatch(/^[a-z0-9-]+\.webp$/);
  });

  it('deja libre la fila de aparición y la zona caminable', () => {
    for (const zone of Object.keys(ZONE_BACKGROUNDS) as ZoneId[]) {
      const background = ZONE_BACKGROUNDS[zone];
      const map = MAPS[zone];
      expect(background.topBarrierTiles, zone).toBeGreaterThan(0);
      expect(background.topBarrierTiles, zone).toBeLessThan(map.height - 1);
      expect(map.spawn.y, zone).toBeGreaterThan(background.topBarrierTiles);
    }
  });

  it('aparece delante del muro y sobre piso caminable al cruzar una puerta', () => {
    for (const zone of Object.keys(ZONE_BACKGROUNDS) as ZoneId[]) {
      const map = MAPS[zone];
      for (const door of map.points) {
        if (door.kind !== 'door' || !door.targetZone || !door.targetSpawn) continue;
        const target = MAPS[door.targetZone];
        const barrier = ZONE_BACKGROUNDS[door.targetZone].topBarrierTiles;
        const { x, y } = door.targetSpawn;
        expect(y, `${zone}/${door.id}`).toBeGreaterThan(barrier);
        expect(tileAt(target, x, y), `${zone}/${door.id}`).not.toBe('#');
      }
    }
  });

  it('mantiene alcanzables las estaciones del muro', () => {
    for (const zone of Object.keys(ZONE_BACKGROUNDS) as ZoneId[]) {
      const barrier = ZONE_BACKGROUNDS[zone].topBarrierTiles;
      const stations = MAPS[zone].points.filter((point) => point.kind === 'activity');
      for (const station of stations) {
        expect(station.y, `${zone}/${station.id}`).toBeGreaterThan(barrier - 0.5);
      }
    }
  });
});
