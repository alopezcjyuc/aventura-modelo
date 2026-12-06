import { describe, expect, it } from 'vitest';
import {
  CoverRequestSchema,
  FamilyCodeSchema,
  FamilyCreateRequestSchema,
  FamilyLinkRequestSchema,
  FamilyRotateRequestSchema,
  GenerateStoryRequestSchema,
  StoryRecordSchema,
  SyncPullQuerySchema,
  SyncPushRequestSchema,
  TtsRequestSchema,
  type GeneratedStory,
} from './contracts';
import { scenesForTheme, STORY_SCENES } from './scenes';
import { validateGeneratedStory } from './validation';

const animalScenes = scenesForTheme('animales');
const sceneIds = animalScenes.map((scene) => scene.id);

const validRequest = {
  theme: 'animales',
  lesson: 'letras',
  companionId: 'alumno-1',
  protagonist: 'nina',
  length: 'corta',
  sceneIds,
  profileKey: 'a'.repeat(32),
  familyId: null,
};

const story: GeneratedStory = {
  title: '{{protagonist}} y la letra M',
  pages: [
    {
      index: 0,
      sceneId: sceneIds[0]!,
      text: '{{protagonist}} llega al jardín de la escuela y saluda a una mariposa de alas azules. La mariposa vuela en círculos y se posa en una flor amarilla, moviendo las antenas como si dijera buenos días.',
    },
    {
      index: 1,
      sceneId: sceneIds[1]!,
      text: 'La mariposa busca la letra M entre las flores amarillas y las hojas verdes del jardín. {{protagonist}} camina despacio y con calma, mirando cada pétalo, cada tallo y cada piedra del sendero.',
    },
    {
      index: 2,
      sceneId: sceneIds[2]!,
      text: '{{protagonist}} y {{companion}} encuentran una M grande en una hoja verde. La letra brilla con el sol y tiene pequeñas gotas de rocío. Los dos la miran con la boca abierta y sonríen muy contentos.',
    },
    {
      index: 3,
      sceneId: sceneIds[3]!,
      text: 'La mariposa vuela feliz y repite en voz alta: «M de mariposa, M de magia». {{companion}} busca más palabras con M y las dice una por una, mientras {{protagonist}} aplaude cada vez que acierta.',
    },
    {
      index: 4,
      sceneId: sceneIds[4]!,
      text: '{{protagonist}} y {{companion}} celebran con la mariposa y guardan la hoja en la mochila para recordar el día. El jardín huele a flores y el sol brilla sobre las alas azules que se alejan.',
    },
  ],
};

const clone = (): GeneratedStory => JSON.parse(JSON.stringify(story)) as GeneratedStory;

describe('contratos de cuento', () => {
  it('acepta una solicitud de cuento corto con cinco escenas', () => {
    expect(GenerateStoryRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it('rechaza escenas repetidas o con cantidad incorrecta', () => {
    const repeated = { ...validRequest, sceneIds: [sceneIds[0], sceneIds[0], ...sceneIds.slice(2)] };
    expect(GenerateStoryRequestSchema.safeParse(repeated).success).toBe(false);

    const tooMany = { ...validRequest, sceneIds: [...sceneIds, STORY_SCENES[5]!.id] };
    expect(GenerateStoryRequestSchema.safeParse(tooMany).success).toBe(false);
  });

  it('rechaza una clave de perfil demasiado corta', () => {
    expect(GenerateStoryRequestSchema.safeParse({ ...validRequest, profileKey: 'corta' }).success).toBe(
      false,
    );
  });

  it('valida un cuento generado correcto', () => {
    expect(
      validateGeneratedStory(story, { length: 'corta', sceneIds, hasCompanion: true }),
    ).toEqual([]);
  });

  it('detecta palabras fuera de rango, escenas incorrectas y contenido inseguro', () => {
    const shortPage = clone();
    shortPage.pages[0]!.text = 'Hola.';
    expect(
      validateGeneratedStory(shortPage, { length: 'corta', sceneIds, hasCompanion: true }).some(
        (issue) => issue.code === 'page_words',
      ),
    ).toBe(true);

    const wrongScene = clone();
    wrongScene.pages[2]!.sceneId = sceneIds[0]!;
    expect(
      validateGeneratedStory(wrongScene, { length: 'corta', sceneIds, hasCompanion: true }).some(
        (issue) => issue.code === 'scene_order',
      ),
    ).toBe(true);

    const unsafe = clone();
    unsafe.pages[1]!.text += ' Hay sangre en el suelo.';
    expect(
      validateGeneratedStory(unsafe, { length: 'corta', sceneIds, hasCompanion: true }).some(
        (issue) => issue.code === 'unsafe_page',
      ),
    ).toBe(true);
  });

  it('detecta marcadores desconocidos y compañero inesperado', () => {
    const unknown = clone();
    unknown.pages[0]!.text += ' {{amigo}}';
    expect(
      validateGeneratedStory(unknown, { length: 'corta', sceneIds, hasCompanion: true }).some(
        (issue) => issue.code === 'unknown_placeholder',
      ),
    ).toBe(true);

    const withoutCompanion = clone();
    expect(
      validateGeneratedStory(withoutCompanion, {
        length: 'corta',
        sceneIds,
        hasCompanion: false,
      }).some((issue) => issue.code === 'unexpected_companion'),
    ).toBe(true);
  });

  it('valida el registro local de un cuento con la mascota del perfil', () => {
    const record = {
      id: 'story-1',
      profileId: 'player-1',
      title: '{{protagonist}} y la letra M',
      theme: 'animales',
      lesson: 'letras',
      companionId: 'alumno-1',
      protagonist: 'nina',
      mascot: {
        characterId: 'nina',
        customization: {
          hairStyle: 'coleta',
          hairColor: 'negro',
          shirtColor: 'azul',
          skinTone: 'morena',
          accessory: 'ninguno',
          topStyle: 'playera',
          bottomStyle: 'short',
        },
      },
      pages: story.pages,
      coverKey: null,
      source: 'ai',
      model: 'gemini-4-hydrogen',
      moderation: 'ok',
      createdAt: 1,
      updatedAt: 1,
    };
    expect(StoryRecordSchema.safeParse(record).success).toBe(true);
  });
});

describe('contratos de familia, audio y sincronización', () => {
  it('acepta un código familiar de seis palabras y cuatro dígitos', () => {
    expect(FamilyCodeSchema.safeParse('foca-luna-verde-sol-nube-paz-4821').success).toBe(true);
    expect(FamilyCodeSchema.safeParse('Foca-Luna-Verde-Sol-Nube-Paz-4821').success).toBe(false);
  });

  it('valida la petición de narración', () => {
    expect(
      TtsRequestSchema.safeParse({
        text: 'Hola, vamos a leer.',
        voiceId: 'pFZP5JQG7iQjIQuC4Bku',
        lang: 'es-MX',
      }).success,
    ).toBe(true);
    expect(
      TtsRequestSchema.safeParse({ text: 'Hola', voiceId: 'corta', lang: 'es-MX' }).success,
    ).toBe(false);
  });

  it('valida la referencia de la mascota para la portada', () => {
    expect(
      CoverRequestSchema.safeParse({
        storyId: 'story-1',
        theme: 'animales',
        sceneId: sceneIds[0],
        mascotRef: 'A'.repeat(200),
      }).success,
    ).toBe(true);
    expect(
      CoverRequestSchema.safeParse({
        storyId: 'story-1',
        theme: 'animales',
        sceneId: sceneIds[0],
        mascotRef: 'corta',
      }).success,
    ).toBe(false);
  });

  it('valida las peticiones de familia con el hash del código', () => {
    expect(
      FamilyCreateRequestSchema.safeParse({ codeHash: 'a'.repeat(64) }).success,
    ).toBe(true);
    expect(
      FamilyLinkRequestSchema.safeParse({
        codeHash: 'b'.repeat(64),
        deviceId: 'c'.repeat(20),
      }).success,
    ).toBe(true);
    expect(
      FamilyCreateRequestSchema.safeParse({ codeHash: 'corta' }).success,
    ).toBe(false);
    expect(FamilyRotateRequestSchema.safeParse({ codeHash: 'd'.repeat(64) }).success).toBe(true);
  });

  it('valida el push y el pull cifrado', () => {
    expect(
      SyncPushRequestSchema.safeParse({
        familyId: 'family-1',
        deviceId: 'device-1',
        records: [
          { entity: 'profiles', id: 'p1', updatedAt: 10, deleted: false, ciphertext: 'abc' },
        ],
      }).success,
    ).toBe(true);
    expect(SyncPullQuerySchema.parse({ since: '10', limit: '50' })).toMatchObject({
      since: 10,
      limit: 50,
    });
  });
});
