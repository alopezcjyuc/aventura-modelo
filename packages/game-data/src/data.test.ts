import { describe, expect, it } from 'vitest';
import { MAPS, MAP_LIST, tileAt } from './maps';
import type { ZoneId } from './maps';
import { ACTIVITY_BY_ID, ACTIVITIES, STATION_ACTIVITIES } from './activities';
import { MISSIONS, ITEM_BY_ID } from './content';
import { SKILLS } from './skills';

describe('mapas', () => {
  it('tiene filas con el ancho correcto', () => {
    for (const map of MAP_LIST) {
      expect(map.tiles).toHaveLength(map.height);
      for (const row of map.tiles) expect(row).toHaveLength(map.width);
    }
  });

  it('coloca a los jugadores y NPCs sobre suelo caminable', () => {
    for (const map of MAP_LIST) {
      expect(tileAt(map, map.spawn.x, map.spawn.y)).not.toBe('#');
      for (const npc of map.npcs) {
        expect(tileAt(map, npc.x, npc.y)).not.toBe('#');
      }
    }
  });

  it('define destinos válidos para puertas y escaleras', () => {
    for (const map of MAP_LIST) {
      for (const point of map.points) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(map.width);
        expect(point.y).toBeLessThanOrEqual(map.height);
        if (point.kind !== 'activity') {
          if (point.targetZone) {
            const target = MAPS[point.targetZone as ZoneId];
            expect(target).toBeDefined();
            expect(point.targetSpawn).toBeDefined();
            if (point.targetSpawn) {
              expect(tileAt(target, point.targetSpawn.x, point.targetSpawn.y)).not.toBe('#');
            }
          }
        }
        for (const activityId of point.activityIds ?? []) {
          expect(ACTIVITY_BY_ID[activityId]).toBeDefined();
        }
      }
    }
  });

  it('tiene estaciones para las tres áreas', () => {
    const points = MAP_LIST.flatMap((map) => map.points).filter((point) => point.kind === 'activity');
    const areas = new Set(
      points.flatMap((point) =>
        (point.activityIds ?? []).map((id) => ACTIVITY_BY_ID[id].area),
      ),
    );
    expect(areas).toEqual(new Set(['lectura', 'matematicas', 'ingles']));
  });
});

describe('contenido', () => {
  it('todas las actividades referencian habilidades existentes', () => {
    const skillIds = new Set(SKILLS.map((skill) => skill.id));
    for (const activity of ACTIVITIES) {
      for (const skillId of activity.skills) expect(skillIds.has(skillId)).toBe(true);
    }
  });

  it('todas las habilidades tienen al menos una actividad', () => {
    const covered = new Set(ACTIVITIES.flatMap((activity) => activity.skills));
    for (const skill of SKILLS) expect(covered.has(skill.id)).toBe(true);
  });

  it('las misiones apuntan a insignias existentes', () => {
    for (const mission of MISSIONS) {
      if (mission.rewards.itemId) expect(ITEM_BY_ID[mission.rewards.itemId]).toBeDefined();
    }
  });

  it('las estaciones usan actividades del catálogo', () => {
    for (const ids of Object.values(STATION_ACTIVITIES)) {
      for (const id of ids) expect(ACTIVITY_BY_ID[id]).toBeDefined();
    }
  });
});
