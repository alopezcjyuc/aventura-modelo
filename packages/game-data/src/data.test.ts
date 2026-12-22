import { describe, expect, it } from 'vitest';
import { MAPS, MAP_LIST, tileAt } from './maps';
import type { ZoneId } from './maps';
import { ACTIVITY_BY_ID, ACTIVITIES, STATION_ACTIVITIES } from './activities';
import { ITEMS, MISSIONS, ITEM_BY_ID } from './content';
import { SKILLS } from './skills';
import {
  BOTTOM_STYLES,
  CHARACTERS,
  GALLERY_AVATARS,
  GALLERY_AVATAR_IDS,
  bottomStylesFor,
  galleryAvatarsFor,
  galleryLook,
  HAIR_STYLES,
  hairStylesFor,
  matchGalleryAvatar,
  normalizeUniformCustomization,
  NPCS,
  sameLook,
  SHIRT_COLORS,
  shirtColorsFor,
  topStylesFor,
  uniformRuleViolations,
} from './visual';
import { EDUCATIONAL_MINIGAMES, MINIGAMES, RECREATIONAL_MINIGAMES, assertMinigameCatalog, minigameById } from './minigames';
import { PATIO_GAMES } from './patio';
import { HIDDEN_OBJECTS } from './escondite';
import { generateQuestions, mulberry32, questionSpeechLines } from './questions';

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
        if (point.kind === 'activity') {
          expect(tileAt(map, point.x, point.y), point.id).not.toBe('#');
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

  it('conecta el taller de cuentos como estación visible en los salones', () => {
    for (const zone of ['salon-primero', 'salon1', 'salon2', 'salon3'] as const) {
      const story = MAPS[zone].points.find(
        (point) => point.kind === 'story' && point.mode === 'workshop',
      );
      expect(story?.label).toBe('Cuentacuentos');
      expect(story?.icon).toBe('journal');
    }
    const classics = MAP_LIST.flatMap((map) =>
      map.points.filter((point) => point.mode === 'classics'),
    );
    expect(classics).toHaveLength(4);
    for (const point of classics) expect(point.label).toBe('Cuentos clásicos');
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

  it('coloca al personal en su grado y salón', () => {
    expect(NPCS.fer.role).toContain('1.º');
    expect(NPCS.yuyi.role).toContain('1.º');
    expect(MAPS['salon-primero'].npcs.map((npc) => npc.npcId).sort()).toEqual(
      ['alumno-6', 'fer', 'yuyi'].sort(),
    );
    expect(NPCS.diane.role).toContain('3.º');
    expect(MAPS.salon3.npcs.map((npc) => npc.npcId)).toContain('diane');
    expect(NPCS.vale.role).toContain('2.º B');
    expect(NPCS.jesi.role).toContain('2.º B');
    expect(MAPS.salon2.npcs.map((npc) => npc.npcId)).toEqual(
      expect.arrayContaining(['vale', 'jesi']),
    );
    expect(NPCS.wendy.role).toContain('2.º C');
    expect(NPCS.karlita.role).toContain('2.º C');
    expect(MAPS.salon1.npcs.map((npc) => npc.npcId)).toEqual(
      expect.arrayContaining(['wendy', 'karlita']),
    );
    expect(MAPS['salon-ingles'].npcs.map((npc) => npc.npcId)).toEqual(
      expect.arrayContaining(['miss-nat', 'cristy']),
    );
  });

  it('la directora Ceci usa cabello negro y no lleva lentes', () => {
    expect(NPCS.ceci.look.customization.hairColor).toBe('negro');
    expect(NPCS.ceci.look.customization.accessory).toBe('ninguno');
  });

  it('cada alumno tiene mensajes distintos y un audio estable por línea', () => {
    const students = Object.values(NPCS).filter((npc) => !npc.look.adult);
    const seen = new Set<string>();
    for (const student of students) {
      expect(student.audioIds, student.id).toHaveLength(student.baseLines.length);
      expect(new Set(student.audioIds).size, student.id).toBe(student.audioIds.length);
      for (const line of student.baseLines) {
        expect(seen.has(line), `${student.id} repite: ${line}`).toBe(false);
        seen.add(line);
      }
    }
  });

  it('mantiene el uniforme institucional en azul o blanco y conserva las demás opciones', () => {
    expect(Object.keys(SHIRT_COLORS).sort()).toEqual(['azul', 'blanco']);
    expect(HAIR_STYLES.map((style) => style.id)).toContain('dos-coletas');
    expect(HAIR_STYLES.map((style) => style.id)).toContain('rizos');
    expect(BOTTOM_STYLES.map((style) => style.id)).toContain('pantalon');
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

describe('galería de avatares', () => {
  it('ofrece diseños únicos por personaje con uniforme institucional', () => {
    expect(GALLERY_AVATARS.map((avatar) => avatar.id).sort()).toEqual([...GALLERY_AVATAR_IDS].sort());
    expect(new Set(GALLERY_AVATARS.map((avatar) => avatar.id)).size).toBe(GALLERY_AVATARS.length);
    expect(galleryAvatarsFor('nina')).toHaveLength(25);
    expect(galleryAvatarsFor('nino')).toHaveLength(25);
    for (const avatar of GALLERY_AVATARS) {
      expect(['azul', 'blanco']).toContain(avatar.customization.shirtColor);
      expect(matchGalleryAvatar(galleryLook(avatar))?.id).toBe(avatar.id);
    }
  });

  it('no reutiliza looks de NPCs ni de los protagonistas', () => {
    const reserved = [
      ...Object.values(NPCS).map((npc) => npc.look),
      ...CHARACTERS.map((character) => ({
        customization: character.defaultCustomization,
        outfit: 'uniform' as const,
        adult: false,
      })),
    ];
    for (const avatar of GALLERY_AVATARS) {
      expect(reserved.some((look) => sameLook(galleryLook(avatar), look)), avatar.id).toBe(false);
    }
  });

  it('cumple las reglas de uniforme y calzado en todos los diseños', () => {
    for (const avatar of GALLERY_AVATARS) {
      expect(uniformRuleViolations(avatar.characterId, avatar.customization), avatar.id).toEqual([]);
    }
    for (const style of hairStylesFor('nino')) {
      expect(['corto', 'fleco', 'rizos']).toContain(style);
    }
    expect(hairStylesFor('nino')).not.toContain('coleta');
    expect(hairStylesFor('nino')).not.toContain('dos-coletas');
    expect(hairStylesFor('nina')).toEqual(HAIR_STYLES.map((style) => style.id));
    expect(topStylesFor('nino')).toEqual(['playera']);
    expect(bottomStylesFor('nino')).toEqual(['short', 'pantalon']);
    expect(bottomStylesFor('nina')).toEqual(['falda', 'short']);
    expect(shirtColorsFor('nino', 'pantalon')).toEqual(['blanco']);
    expect(shirtColorsFor('nino', 'short')).toEqual(['blanco', 'azul']);
    expect(shirtColorsFor('nina', 'falda')).toEqual(['blanco', 'azul']);
  });

  it('normaliza combinaciones antiguas fuera de las reglas', () => {
    const legacyBoy = {
      hairStyle: 'coleta' as const,
      hairColor: 'negro' as const,
      shirtColor: 'azul' as const,
      skinTone: 'media' as const,
      accessory: 'ninguno' as const,
      topStyle: 'blusa' as const,
      bottomStyle: 'pantalon' as const,
    };
    expect(normalizeUniformCustomization('nino', legacyBoy)).toMatchObject({
      hairStyle: 'corto',
      topStyle: 'playera',
      shirtColor: 'blanco',
      bottomStyle: 'pantalon',
    });
    const legacyGirl = {
      ...legacyBoy,
      hairStyle: 'fleco' as const,
      accessory: 'lentes' as const,
    };
    expect(normalizeUniformCustomization('nina', legacyGirl).bottomStyle).toBe('falda');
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

  it('cada aula ofrece minijuegos en dos estaciones cortas', () => {
    const classrooms = ['salon-primero', 'salon1', 'salon2', 'salon3', 'artes'] as const;
    for (const zone of classrooms) {
      const stations = MAPS[zone].points.filter((point) => point.kind === 'activity');
      expect(stations, zone).toHaveLength(2);
      for (const station of stations) {
        const ids = station.activityIds ?? [];
        expect(ids.length, station.id).toBeGreaterThanOrEqual(3);
        expect(ids.length, station.id).toBeLessThanOrEqual(8);
        expect(new Set(ids).size, station.id).toBe(ids.length);
      }
    }
  });

  it('todas las actividades del catálogo son alcanzables desde una estación', () => {
    const reachable = new Set(
      MAP_LIST.flatMap((map) => map.points.flatMap((point) => point.activityIds ?? [])),
    );
    for (const activity of ACTIVITIES) expect(reachable.has(activity.id), activity.id).toBe(true);
  });

  it('las dos estaciones de lectura de 2.º C cubren todo el catálogo sin repetir', () => {
    const ids = MAPS.salon1.points
      .filter((point) => point.kind === 'activity')
      .flatMap((point) => point.activityIds ?? []);
    expect(ids.sort()).toEqual([...STATION_ACTIVITIES.lectura].sort());
  });

  it('las dos estaciones de números de 2.º B cubren todo el catálogo sin repetir', () => {
    const ids = MAPS.salon2.points
      .filter((point) => point.kind === 'activity')
      .flatMap((point) => point.activityIds ?? []);
    expect(ids.sort()).toEqual([...STATION_ACTIVITIES.matematicas].sort());
  });

  it('el jardín matemático del patio conserva el catálogo completo', () => {
    const station = MAPS.patio.points.find((point) => point.id === 'patio-math');
    expect(new Set(station?.activityIds)).toEqual(new Set(STATION_ACTIVITIES.matematicas));
  });

  it('el English corner reparte el temario K2 en tres rincones', () => {
    const stations = MAPS['salon-ingles'].points.filter((point) => point.kind === 'activity');
    expect(stations).toHaveLength(3);
    for (const station of stations) {
      const ids = station.activityIds ?? [];
      expect(ids.length, station.id).toBeGreaterThanOrEqual(3);
      expect(ids.length, station.id).toBeLessThanOrEqual(4);
      expect(new Set(ids).size, station.id).toBe(ids.length);
    }
    const ids = stations.flatMap((station) => station.activityIds ?? []);
    expect(ids.sort()).toEqual([...STATION_ACTIVITIES.ingles].sort());
    expect(STATION_ACTIVITIES.ingles).toHaveLength(10);
    expect(new Set(STATION_ACTIVITIES.ingles).size).toBe(10);
    for (const id of STATION_ACTIVITIES.ingles) {
      expect(ACTIVITY_BY_ID[id]?.area, id).toBe('ingles');
    }
    // El letrero de cada rincón (y + 34 px) no debe quedar tapado por el
    // nombre de un NPC (y - 108 px).
    for (const station of stations) {
      for (const npc of MAPS['salon-ingles'].npcs ?? []) {
        const dx = Math.abs(station.x - npc.x) * 48;
        const dy = Math.abs(station.y * 48 + 34 - (npc.y * 48 - 108));
        expect(dx > 100 || dy > 30, `${station.id} tapa el nombre de ${npc.npcId}`).toBe(true);
      }
    }
  });

  it('los skills de inglés del temario K2 existen y van primero en inglés', () => {
    const english = SKILLS.filter((skill) => skill.area === 'ingles').map((skill) => skill.id);
    expect(english).toEqual([
      'ing-saludos',
      'ing-instrucciones',
      'ing-numeros',
      'ing-colores',
      'ing-animales',
      'ing-vocabulario',
      'ing-utiles',
      'ing-sentidos',
      'ing-acciones',
      'ing-casa',
    ]);
  });

  it('el salón de artes ya ofrece minijuegos de formas y cuentos', () => {
    const ids = MAPS.artes.points
      .filter((point) => point.kind === 'activity')
      .flatMap((point) => point.activityIds ?? []);
    expect(ids).toContain('mate-figuras');
    expect(ids).toContain('lectura-historia');
  });

  it('el Cuentacuentos es un easter egg oculto en cada aula', () => {
    const workshops = MAP_LIST.flatMap((map) =>
      map.points.filter((point) => point.kind === 'story' && point.mode === 'workshop'),
    );
    expect(workshops).toHaveLength(4);
    for (const point of workshops) {
      expect(point.hidden, point.id).toBe(true);
      expect(point.hideLabel, point.id).toBeUndefined();
    }
  });

  it('los cuentos clásicos muestran solo el libro flotante', () => {
    const classics = MAP_LIST.flatMap((map) =>
      map.points.filter((point) => point.kind === 'story' && point.mode === 'classics'),
    );
    expect(classics).toHaveLength(4);
    for (const point of classics) {
      expect(point.hideLabel, point.id).toBe(true);
      expect(point.hidden, point.id).toBeUndefined();
    }
  });

  it('cada misión explica qué hacer y apunta a personajes existentes', () => {
    expect(MISSIONS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(MISSIONS.map((mission) => mission.id)).size).toBe(MISSIONS.length);
    for (const mission of MISSIONS) {
      expect(mission.description.length, mission.id).toBeGreaterThan(30);
      for (const objective of mission.objectives) {
        if (objective.kind === 'talk') {
          expect(NPCS[objective.npcId ?? ''], mission.id).toBeDefined();
        }
      }
    }
  });
});

describe('piloto LM-06', () => {
  it('publica la biblioteca de palabras dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-biblioteca'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('image-word');
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-biblioteca');
    expect(minigameById('mg-lectura-biblioteca')).toBeDefined();
  });

  it('amplía el banco de imágenes con palabras únicas', () => {
    const words = questionSpeechLines()
      .filter((line) => line.id.startsWith('pregunta-imagen-'))
      .map((line) => line.text);
    expect(new Set(words).size).toBe(words.length);
    expect(words.length).toBeGreaterThan(12);
  });

  it('el nivel 3 sortea palabras del banco ampliado', () => {
    const targets = new Set<string>();
    const rng = mulberry32(7);
    const activity = ACTIVITY_BY_ID['lectura-biblioteca'];
    for (let round = 0; round < 200; round += 1) {
      for (const question of generateQuestions(activity, 3, 5, rng)) {
        targets.add(question.correctOptionId);
      }
    }
    expect(targets.size).toBeGreaterThan(12);
  });
});

describe('plantilla de minijuego (Fase 7)', () => {
  it('suma un juego de rimas a lectura sin tocar el núcleo', () => {
    const activity = ACTIVITY_BY_ID['lectura-rimas'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('rhyme-pair');
    expect(activity.skills).toEqual(['lec-sonidos', 'lec-palabras']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-rimas');
    expect(minigameById('mg-lectura-rimas')?.renderer).toBe('rhyme-pair');
  });

  it('mantiene alcanzable el dominio de sus habilidades', () => {
    const activity = ACTIVITY_BY_ID['lectura-rimas'];
    for (const skillId of activity.skills) {
      const practiced = ACTIVITIES.filter((entry) => entry.skills.includes(skillId));
      expect(practiced.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Fase 8 Lenguaje II', () => {
  it('publica la fábrica de sílabas dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-silabas'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('syllable-next');
    expect(activity.skills).toEqual(['lec-sonidos', 'lec-letras']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-silabas');
    expect(minigameById('mg-lectura-silabas')?.renderer).toBe('syllable-next');
  });

  it('publica construye la palabra dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-construye'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('letter-next');
    expect(activity.skills).toEqual(['lec-letras', 'lec-palabras']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-construye');
    expect(minigameById('mg-lectura-construye')?.renderer).toBe('letter-next');
  });

  it('publica ordena la historia dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-historia'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('story-order');
    expect(activity.skills).toEqual(['lec-palabras', 'lec-imagenes']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-historia');
    expect(minigameById('mg-lectura-historia')?.renderer).toBe('story-order');
  });

  it('publica mensaje misterioso dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-mensaje'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('message-choice');
    expect(activity.skills).toEqual(['lec-palabras', 'lec-imagenes']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-mensaje');
    expect(minigameById('mg-lectura-mensaje')?.renderer).toBe('message-choice');
  });

  it('publica escritor de mensajes dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-escribir'];
    expect(activity).toBeDefined();
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('message-compose');
    expect(activity.icon).toBe('edit');
    expect(activity.skills).toEqual(['lec-letras', 'lec-palabras']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-escribir');
    expect(minigameById('mg-lectura-escribir')?.renderer).toBe('message-compose');
  });

  it('publica ¿qué quiso decir? dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-intencion'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('¿Qué quiso decir?');
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('message-choice');
    expect(activity.icon).toBe('compass');
    expect(activity.skills).toEqual(['lec-palabras', 'lec-imagenes']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-intencion');
    expect(minigameById('mg-lectura-intencion')?.renderer).toBe('message-choice');
  });

  it('publica el detective de sonidos dentro de lectura', () => {
    const activity = ACTIVITY_BY_ID['lectura-detective'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Detective de sonidos');
    expect(activity.area).toBe('lectura');
    expect(activity.kind).toBe('initial-sound');
    expect(activity.icon).toBe('ear');
    expect(activity.skills).toEqual(['lec-sonidos', 'lec-letras']);
    expect(STATION_ACTIVITIES.lectura).toContain('lectura-detective');
    expect(minigameById('mg-lectura-detective')?.renderer).toBe('initial-sound');
  });
});

describe('Fase 9 Matemáticas II', () => {
  it('publica el mercado de la escuela dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-mercado'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Mercado de la escuela');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('market-serve');
    expect(activity.icon).toBe('sprout');
    expect(activity.skills).toEqual(['mat-conteo', 'mat-cantidad']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-mercado');
    expect(minigameById('mg-mate-mercado')?.renderer).toBe('market-serve');
  });

  it('publica el constructor de números dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-constructor'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Constructor de números');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('number-quantity');
    expect(activity.icon).toBe('math');
    expect(activity.skills).toEqual(['mat-cantidad', 'mat-conteo']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-constructor');
    expect(minigameById('mg-mate-constructor')?.renderer).toBe('number-quantity');
  });

  it('publica las sumas en movimiento dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-sumas-movimiento'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Sumas en movimiento');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('sum-objects');
    expect(activity.icon).toBe('toy');
    expect(activity.skills).toEqual(['mat-suma', 'mat-conteo']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-sumas-movimiento');
    expect(minigameById('mg-mate-sumas-movimiento')?.renderer).toBe('sum-objects');
  });

  it('publica las restas en movimiento dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-restas-movimiento'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Restas en movimiento');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('sub-objects');
    expect(activity.icon).toBe('toy');
    expect(activity.skills).toEqual(['mat-resta', 'mat-conteo']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-restas-movimiento');
    expect(minigameById('mg-mate-restas-movimiento')?.renderer).toBe('sub-objects');
  });

  it('publica el detective de patrones dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-detective-patrones'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Detective de patrones');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('finish-pattern');
    expect(activity.icon).toBe('compass');
    expect(activity.skills).toEqual(['mat-patrones']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-detective-patrones');
    expect(minigameById('mg-mate-detective-patrones')?.renderer).toBe('finish-pattern');
    const artes = MAPS.artes.points
      .filter((point) => point.kind === 'activity')
      .flatMap((point) => point.activityIds ?? []);
    expect(artes).toContain('mate-detective-patrones');
  });

  it('publica las figuras en construcción dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-figuras-construccion'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Figuras en construcción');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('find-shape');
    expect(activity.icon).toBe('math');
    expect(activity.skills).toEqual(['mat-figuras']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-figuras-construccion');
    expect(minigameById('mg-mate-figuras-construccion')?.renderer).toBe('find-shape');
    const artes = MAPS.artes.points
      .filter((point) => point.kind === 'activity')
      .flatMap((point) => point.activityIds ?? []);
    expect(artes).toContain('mate-figuras-construccion');
  });

  it('publica medimos el mundo dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-medir-mundo'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Medimos el mundo');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('compare-height');
    expect(activity.icon).toBe('scale');
    expect(activity.skills).toEqual(['mat-medir']);
    expect(STATION_ACTIVITIES.matematicas).toContain('mate-medir-mundo');
    expect(minigameById('mg-mate-medir-mundo')?.renderer).toBe('compare-height');
  });

  it('publica el mapa matemático dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-mapa'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Mapa matemático');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('map-route');
    expect(activity.icon).toBe('compass');
    expect(activity.skills).toEqual(['mat-espacio']);
    expect(minigameById('mg-mate-mapa')?.renderer).toBe('map-route');
    const station = MAPS.cancha.points.find((point) => point.id === 'cancha-mapa');
    expect(station?.activityIds).toContain('mate-mapa');
  });

  it('publica la fábrica de clasificaciones dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-clasificar-fabrica'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Fábrica de clasificaciones');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('classify-odd');
    expect(activity.icon).toBe('scale');
    expect(activity.skills).toEqual(['mat-clasificar']);
    expect(minigameById('mg-mate-clasificar-fabrica')?.renderer).toBe('classify-odd');
    const stations = MAP_LIST.flatMap((map) => map.points);
    expect(stations.find((point) => point.id === 'salon3-numbers')?.activityIds).toContain(
      'mate-clasificar-fabrica',
    );
    expect(stations.find((point) => point.id === 'artes-shapes')?.activityIds).toContain(
      'mate-clasificar-fabrica',
    );
    expect(stations.find((point) => point.id === 'cancha-numeros')?.activityIds).toContain(
      'mate-clasificar-fabrica',
    );
  });

  it('publica el reloj de actividades dentro de matemáticas', () => {
    const activity = ACTIVITY_BY_ID['mate-reloj'];
    expect(activity).toBeDefined();
    expect(activity.name).toBe('Reloj de actividades');
    expect(activity.area).toBe('matematicas');
    expect(activity.kind).toBe('routine-order');
    expect(activity.icon).toBe('clock');
    expect(activity.skills).toEqual(['mat-tiempo']);
    expect(minigameById('mg-mate-reloj')?.renderer).toBe('routine-order');
    const stations = MAP_LIST.flatMap((map) => map.points);
    expect(stations.find((point) => point.id === 'artes-shapes')?.activityIds).toContain('mate-reloj');
    expect(stations.find((point) => point.id === 'cancha-numeros')?.activityIds).toContain(
      'mate-reloj',
    );
  });
});

describe('cancha de deportes', () => {
  it('se abre en el extremo izquierdo, lejos de la entrada principal', () => {
    const main = MAPS.exterior.points.find((point) => point.id === 'ext-door-patio');
    const court = MAPS.exterior.points.find((point) => point.id === 'ext-door-cancha');
    expect(main).toBeDefined();
    expect(court).toBeDefined();
    expect(court?.kind).toBe('door');
    expect(court?.targetZone).toBe('cancha');
    expect(court?.label).toBe('Entrar a la cancha');
    expect(court?.hideDoorSprite).toBe(true);
    expect(court?.x).toBeGreaterThan(0);
    expect((main?.x ?? 0) - (court?.x ?? 0)).toBeGreaterThanOrEqual(8);
    const back = MAPS.cancha.points.find(
      (point) => point.kind === 'door' && point.targetZone === 'exterior',
    );
    expect(back).toBeDefined();
    expect(back?.targetSpawn).toEqual({ x: court?.x, y: 7.8 });
  });

  it('tiene al maestro Rigo y a la alumna Renata', () => {
    const ids = MAPS.cancha.npcs.map((npc) => npc.npcId);
    expect(ids).toContain('rigo');
    expect(ids).toContain('alumno-7');
    expect(NPCS.rigo.name).toBe('Maestro Rigo');
    expect(NPCS.rigo.role).toContain('educación física');
    expect(NPCS.rigo.look.adult).toBe(true);
    expect(NPCS['alumno-7'].look.adult).toBe(false);
    expect(NPCS['alumno-7'].look.customization.hairStyle).toBe('dos-coletas');
    expect(NPCS['alumno-7'].baseLines.join(' ')).toContain('Renata');
  });

  it('recibe en la entrada principal a la maestra Betty', () => {
    const ids = MAPS.exterior.npcs.map((npc) => npc.npcId);
    expect(ids).toContain('betty');
    expect(NPCS.betty.name).toBe('Maestra Betty');
    expect(NPCS.betty.look.adult).toBe(true);
    expect(NPCS.betty.look.customization.skinTone).toBe('clara');
    expect(NPCS.betty.look.customization.hairColor).toBe('castano');
    expect(NPCS.betty.look.customization.bottomStyle).toBe('pantalon');
    expect(NPCS.betty.look.customization.hairStyle).toBe('coleta');
    const main = MAPS.exterior.points.find((point) => point.id === 'ext-door-patio');
    const placement = MAPS.exterior.npcs.find((npc) => npc.npcId === 'betty');
    expect(placement).toBeDefined();
    expect(Math.hypot((placement?.x ?? 0) - (main?.x ?? 0), (placement?.y ?? 0) - (main?.y ?? 0))).toBeLessThan(4);
  });

  it('no menciona cancha azul ni césped artificial en mapas ni personajes', () => {
    const texts = [
      ...MAP_LIST.flatMap((map) => [
        map.name,
        ...map.points.flatMap((point) => [point.label, point.message ?? '']),
      ]),
      ...Object.values(NPCS).flatMap((npc) => [npc.name, npc.role, ...npc.baseLines]),
    ]
      .join(' ')
      .toLowerCase();
    expect(texts).not.toContain('cancha azul');
    expect(texts).not.toContain('césped');
    expect(texts).not.toContain('cesped');
    expect(MAPS.cancha.name).toBe('Cancha de deportes');
  });

  it('reparte los minijuegos de matemáticas en tres estaciones', () => {
    const stations = MAPS.cancha.points.filter((point) => point.kind === 'activity');
    expect(stations).toHaveLength(3);
    const all: string[] = [];
    for (const station of stations) {
      const ids = station.activityIds ?? [];
      expect(ids.length, station.id).toBeGreaterThanOrEqual(3);
      expect(ids.length, station.id).toBeLessThanOrEqual(8);
      expect(new Set(ids).size, station.id).toBe(ids.length);
      for (const id of ids) expect(ACTIVITY_BY_ID[id].area).toBe('matematicas');
      all.push(...ids);
    }
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(19);
    expect(all).toContain('mate-mapa');
    expect(all).toContain('mate-clasificar-fabrica');
    expect(all).toContain('mate-reloj');
    for (const activity of ACTIVITIES.filter((entry) => entry.area === 'matematicas')) {
      expect(all).toContain(activity.id);
    }
  });
});

describe('minijuegos', () => {
  it('expone cada actividad viva con un id propio y su renderizador', () => {
    expect(EDUCATIONAL_MINIGAMES).toHaveLength(ACTIVITIES.length);
    for (const activity of ACTIVITIES) {
      const game = minigameById(`mg-${activity.id}`);
      expect(game).toBeDefined();
      expect(game?.renderer).toBe(activity.kind);
      expect(game?.skills).toEqual(activity.skills);
      expect(game?.pack).toBe('base');
    }
    assertMinigameCatalog();
  });

  it('no mezcla categorías ni escenas sin renderizador', () => {
    for (const game of MINIGAMES) {
      if (game.category === 'recreational') expect(game.sceneKey).toBeTruthy();
      if (game.renderer === 'scene') expect(game.sceneKey).toBeTruthy();
    }
  });

  it('incluye los juegos recreativos del patio con escena propia', () => {
    const bubble = minigameById('mg-pt-burbujas');
    expect(bubble).toMatchObject({
      title: 'Burbujas mágicas',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'Bubbles',
      pack: 'base',
      levels: 1,
    });
    expect(bubble?.skills).toEqual([]);
    const race = minigameById('mg-pt-carrera');
    expect(race).toMatchObject({
      title: 'Carrera de obstáculos',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'ObstacleRace',
      pack: 'base',
      levels: 1,
    });
    expect(race?.skills).toEqual([]);
    const ball = minigameById('mg-pt-pelota');
    expect(ball).toMatchObject({
      title: 'La pelota viajera',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'Pelota',
      pack: 'base',
      levels: 1,
    });
    expect(ball?.skills).toEqual([]);
    const hopscotch = minigameById('mg-pt-rayuela');
    expect(hopscotch).toMatchObject({
      title: 'Rayuela mágica',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'Rayuela',
      pack: 'base',
      levels: 1,
    });
    expect(hopscotch?.skills).toEqual([]);
    const tower = minigameById('mg-pt-torre');
    expect(tower).toMatchObject({
      title: 'La torre más alta',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'Torre',
      pack: 'base',
      levels: 1,
    });
    expect(tower?.skills).toEqual([]);
    const hideAndSeek = minigameById('mg-pt-escondite');
    expect(hideAndSeek).toMatchObject({
      title: 'El escondite',
      category: 'recreational',
      area: 'recreacion',
      renderer: 'scene',
      sceneKey: 'World',
      pack: 'base',
      levels: 1,
    });
    expect(hideAndSeek?.skills).toEqual([]);
    expect(RECREATIONAL_MINIGAMES).toHaveLength(PATIO_GAMES.length);
    expect(MINIGAMES).toHaveLength(ACTIVITIES.length + PATIO_GAMES.length);
    for (const game of RECREATIONAL_MINIGAMES) {
      expect(game.category).toBe('recreational');
      expect(game.renderer).toBe('scene');
      expect(game.area).toBe('recreacion');
      expect(game.sceneKey).toBeTruthy();
    }
  });

  it('agrupa los juegos del patio en dos rincones caminables con selector', () => {
    const hubs = MAPS.patio.points.filter((point) => point.kind === 'game');
    expect(hubs).toHaveLength(2);
    const move = hubs.find((point) => point.id === 'patio-move');
    expect(move).toMatchObject({
      label: 'Rincón de movimiento',
      icon: 'run',
      gameIds: ['pt-carrera', 'pt-pelota', 'pt-rayuela'],
    });
    const quiet = hubs.find((point) => point.id === 'patio-quiet');
    expect(quiet).toMatchObject({
      label: 'Rincón de juegos tranquilos',
      icon: 'toy',
      gameIds: ['pt-torre', 'pt-burbujas', 'pt-escondite'],
    });
    for (const point of hubs) {
      expect(tileAt(MAPS.patio, point.x, point.y), point.id).not.toBe('#');
    }
    const grouped = hubs.flatMap((point) => point.gameIds ?? []);
    expect([...grouped].sort()).toEqual(PATIO_GAMES.map((game) => game.id).sort());
    expect(new Set(grouped).size).toBe(PATIO_GAMES.length);
    for (const game of PATIO_GAMES) {
      expect(grouped).toContain(game.id);
      expect(minigameById(`mg-${game.id}`)?.sceneKey).toBe(game.sceneKey);
    }
    for (const legacy of [
      'patio-bubbles',
      'patio-race',
      'patio-ball',
      'patio-hopscotch',
      'patio-tower',
      'patio-hide',
    ]) {
      expect(MAPS.patio.points.some((point) => point.id === legacy), legacy).toBe(false);
    }
    const hideGame = PATIO_GAMES.find((game) => game.id === 'pt-escondite');
    expect(hideGame?.inWorld).toBe(true);
  });

  it('reparte los objetos ocultos de PT-06 en zonas caminables', () => {
    expect(HIDDEN_OBJECTS).toHaveLength(6);
    expect(new Set(HIDDEN_OBJECTS.map((object) => object.id)).size).toBe(HIDDEN_OBJECTS.length);
    expect(new Set(HIDDEN_OBJECTS.map((object) => object.zone)).size).toBe(HIDDEN_OBJECTS.length);
    for (const object of HIDDEN_OBJECTS) {
      const map = MAPS[object.zone];
      expect(map, object.id).toBeDefined();
      expect(tileAt(map, object.x, object.y), object.id).not.toBe('#');
      expect(object.label.toLowerCase(), object.id).toContain('encontrar');
    }
  });
});
