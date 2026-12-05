import { describe, expect, it } from 'vitest';
import { MAPS, MAP_LIST, tileAt } from './maps';
import type { ZoneId } from './maps';
import { ACTIVITY_BY_ID, ACTIVITIES, STATION_ACTIVITIES } from './activities';
import { ITEMS, MISSIONS, ITEM_BY_ID } from './content';
import { SKILLS } from './skills';
import { CHARACTERS, NPCS, SHIRT_COLORS } from './visual';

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

  it('ubica el salón de lectura en el primer piso con su rótulo 2.º C', () => {
    const patioDoors = MAPS.patio.points.filter(
      (point) => point.kind === 'door' && point.targetZone === 'salon1',
    );
    expect(patioDoors).toHaveLength(0);
    const pisoDoors = MAPS.piso1.points.filter(
      (point) => point.kind === 'door' && point.targetZone === 'salon1',
    );
    expect(pisoDoors).toHaveLength(1);
    expect(MAPS.salon1.name).toContain('2.º C');
    expect(MAPS.salon2.name).toContain('2.º B');
  });

  it('incluye a las maestras Aranza y Julia en el salón de artes', () => {
    const ids = MAPS.artes.npcs.map((npc) => npc.npcId);
    expect(ids).toContain('aranza');
    expect(ids).toContain('julia');
    expect(NPCS.aranza.look.customization.skinTone).toBe('clara');
    expect(NPCS.julia.look.customization.skinTone).toBe('media');
    expect(NPCS.aranza.look.customization.accessory).toBe('ninguno');
    expect(NPCS.julia.look.customization.accessory).toBe('ninguno');
  });

  it('restringe el uniforme de los alumnos a azul o blanco', () => {
    expect(Object.keys(SHIRT_COLORS).sort()).toEqual(['azul', 'blanco']);
    for (const character of CHARACTERS) {
      expect(['azul', 'blanco']).toContain(character.defaultCustomization.shirtColor);
      expect(['blusa', 'playera']).toContain(character.defaultCustomization.topStyle);
      expect(['falda', 'short']).toContain(character.defaultCustomization.bottomStyle);
    }
    const students = Object.values(NPCS).filter((npc) => !npc.look.adult);
    expect(students.length).toBeGreaterThan(0);
    for (const student of students) {
      expect(['azul', 'blanco']).toContain(student.look.customization.shirtColor);
      expect(['blusa', 'playera']).toContain(student.look.customization.topStyle);
      expect(['falda', 'short']).toContain(student.look.customization.bottomStyle);
    }
  });

  it('usa personajes base genéricos hasta generar a los protagonistas', () => {
    expect(CHARACTERS.map((character) => character.id)).toEqual(['nina', 'nino']);
    expect(CHARACTERS.map((character) => character.name)).toEqual(['Niña', 'Niño']);
  });

  it('los iconos de la interfaz son ids semánticos sin emoji', () => {
    const semantic = /^[a-z][a-z-]*$/;
    for (const activity of ACTIVITIES) expect(activity.icon, activity.id).toMatch(semantic);
    for (const item of ITEMS) expect(item.icon, item.id).toMatch(semantic);
    for (const mission of MISSIONS) expect(mission.icon, mission.id).toMatch(semantic);
    for (const skill of SKILLS) expect(skill.icon, skill.id).toMatch(semantic);
    for (const npc of Object.values(NPCS)) expect(npc.icon, npc.id).toMatch(semantic);
    for (const map of Object.values(MAPS)) {
      for (const point of map.points) {
        if (point.icon) expect(point.icon, point.id).toMatch(semantic);
      }
    }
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
