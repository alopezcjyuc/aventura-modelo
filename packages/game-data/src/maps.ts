import type { UiIconId } from '@aventura/shared-types';

export type ZoneId =
  | 'exterior'
  | 'patio'
  | 'salon1'
  | 'salon2'
  | 'salon3'
  | 'salon-primero'
  | 'artes'
  | 'huerto'
  | 'cancha'
  | 'piso1'
  | 'salon-ingles';

export type TileChar = '#' | '.' | ',' | 'b' | 'f' | 'd' | 's';

export type PropKind =
  | 'tree'
  | 'planter'
  | 'bench'
  | 'slide'
  | 'swings'
  | 'bookshelf'
  | 'desk'
  | 'rug'
  | 'sign'
  | 'fountain'
  | 'stairs'
  | 'playhouse'
  | 'stairs-sign';

export interface MapProp {
  kind: PropKind;
  x: number;
  y: number;
  solid?: boolean;
  scale?: number;
}

export interface MapPoint {
  id: string;
  kind: 'door' | 'activity' | 'info' | 'story' | 'game';
  x: number;
  y: number;
  label: string;
  activityIds?: string[];
  /** Juego del patio que abre la estación (`PATIO_GAMES`). */
  gameId?: string;
  targetZone?: ZoneId;
  targetSpawn?: { x: number; y: number };
  message?: string;
  icon?: UiIconId;
  /** La puerta ya está pintada en el fondo; no dibujar el prop encima. */
  hideDoorSprite?: boolean;
  /** Dibujar la puerta de salida sobre el borde inferior del mapa (salones). */
  showDoorSprite?: boolean;
  /** 'workshop' abre el taller; 'classics' abre la repisa de cuentos clásicos. */
  mode?: 'workshop' | 'classics';
  /** Punto sorpresa: no dibuja burbuja ni etiqueta; solo se descubre al acercarse. */
  hidden?: boolean;
  /** Dibuja el icono flotante sin la etiqueta de texto. */
  hideLabel?: boolean;
}

export interface MapNpcPlacement {
  npcId: string;
  x: number;
  y: number;
}

export interface GameMap {
  id: ZoneId;
  name: string;
  width: number;
  height: number;
  tiles: TileChar[][];
  spawn: { x: number; y: number };
  props: MapProp[];
  npcs: MapNpcPlacement[];
  points: MapPoint[];
}

class MapBuilder {
  readonly tiles: TileChar[][];

  constructor(
    readonly width: number,
    readonly height: number,
    fill: TileChar,
  ) {
    this.tiles = Array.from({ length: height }, () => Array<TileChar>(width).fill(fill));
  }

  fillRect(x: number, y: number, width: number, height: number, tile: TileChar): this {
    for (let row = y; row < y + height; row += 1) {
      for (let col = x; col < x + width; col += 1) this.set(col, row, tile);
    }
    return this;
  }

  set(x: number, y: number, tile: TileChar): this {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.tiles[y][x] = tile;
    }
    return this;
  }

  border(tile: TileChar = '#'): this {
    for (let x = 0; x < this.width; x += 1) {
      this.set(x, 0, tile);
      this.set(x, this.height - 1, tile);
    }
    for (let y = 0; y < this.height; y += 1) {
      this.set(0, y, tile);
      this.set(this.width - 1, y, tile);
    }
    return this;
  }

  finish(config: {
    id: ZoneId;
    name: string;
    spawn: { x: number; y: number };
    props?: MapProp[];
    npcs?: MapNpcPlacement[];
    points?: MapPoint[];
  }): GameMap {
    return {
      id: config.id,
      name: config.name,
      width: this.width,
      height: this.height,
      tiles: this.tiles,
      spawn: config.spawn,
      props: config.props ?? [],
      npcs: config.npcs ?? [],
      points: config.points ?? [],
    };
  }
}

function buildExterior(): GameMap {
  const builder = new MapBuilder(26, 15, '.');
  builder.fillRect(0, 0, 26, 3, '#');
  builder.set(12, 2, 'd');
  builder.set(13, 2, 'd');
  builder.fillRect(10, 3, 6, 11, ',');
  builder.fillRect(3, 9, 20, 2, ',');
  builder.fillRect(11, 3, 4, 3, ',');
  builder.fillRect(0, 3, 1, 12, '#');
  builder.fillRect(25, 3, 1, 12, '#');
  builder.fillRect(0, 14, 26, 1, '#');

  return builder.finish({
    id: 'exterior',
    name: 'Entrada de la escuela',
    spawn: { x: 12.5, y: 12.5 },
    props: [
      { kind: 'bench', x: 8.5, y: 10.5, solid: true },
      { kind: 'bench', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'carlitos', x: 10.8, y: 7.8 },
      { npcId: 'betty', x: 15.6, y: 7.0 },
    ],
    points: [
      {
        id: 'ext-door-patio',
        kind: 'door',
        x: 13,
        y: 6.4,
        label: 'Entrar a la escuela',
        targetZone: 'patio',
        targetSpawn: { x: 14.5, y: 14.5 },
        hideDoorSprite: true,
      },
      {
        id: 'ext-door-cancha',
        kind: 'door',
        x: 2.85,
        y: 6.8,
        label: 'Entrar a la cancha',
        targetZone: 'cancha',
        targetSpawn: { x: 14, y: 13.5 },
        hideDoorSprite: true,
      },
      {
        id: 'ext-sign',
        kind: 'info',
        x: 17.5,
        y: 6.35,
        label: 'Leer el letrero',
        message:
          'Escuela Modelo · Aventura Modelo. La puerta azul te lleva al patio; el portón de la izquierda, a la cancha de deportes.',
        icon: 'sign',
      },
    ],
  });
}

function buildPatio(): GameMap {
  const builder = new MapBuilder(28, 17, 'b');
  builder.border('#');
  builder.fillRect(0, 0, 28, 3, '#');
  builder.set(13, 2, 'd');
  builder.set(14, 2, 'd');
  builder.set(13, 16, 'd');
  builder.set(14, 16, 'd');
  builder.fillRect(1, 3, 2, 13, '.');
  builder.fillRect(25, 3, 2, 13, '.');

  return builder.finish({
    id: 'patio',
    name: 'Patio de juegos · Planta baja',
    spawn: { x: 14.5, y: 14.5 },
    props: [
      { kind: 'playhouse', x: 21.8, y: 10.8, solid: true },
      { kind: 'stairs-sign', x: 25.2, y: 8.6 },
    ],
    npcs: [
      { npcId: 'ceci', x: 14.5, y: 9.5 },
      { npcId: 'alumno-2', x: 10.5, y: 14.5 },
    ],
    points: [
      {
        id: 'patio-stairs-piso1',
        kind: 'door',
        x: 26,
        y: 7.9,
        label: 'Subir al primer piso',
        targetZone: 'piso1',
        targetSpawn: { x: 14, y: 10.5 },
        hideDoorSprite: true,
      },
      {
        id: 'patio-door-ext',
        kind: 'door',
        x: 14,
        y: 16.2,
        label: 'Salir al jardín',
        targetZone: 'exterior',
        targetSpawn: { x: 13, y: 7.2 },
      },
      {
        id: 'patio-door-artes',
        kind: 'door',
        x: 9.2,
        y: 7.9,
        label: 'Entrar al salón de artes',
        targetZone: 'artes',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'patio-door-huerto',
        kind: 'door',
        x: 23.5,
        y: 7.9,
        label: 'Entrar al huerto',
        targetZone: 'huerto',
        targetSpawn: { x: 11, y: 3.2 },
        hideDoorSprite: true,
      },
      {
        id: 'patio-door-primero',
        kind: 'door',
        x: 16.8,
        y: 7.9,
        label: 'Entrar a 1.º de kínder',
        targetZone: 'salon-primero',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'patio-math',
        kind: 'activity',
        x: 6.5,
        y: 11.5,
        label: 'Jardín Matemático',
        activityIds: [
          'mate-conteo',
          'mate-cantidad',
          'mate-comparar',
          'mate-patrones',
          'mate-detective-patrones',
          'mate-figuras',
          'mate-figuras-construccion',
          'mate-sumas',
          'mate-sumas-movimiento',
          'mate-restas',
          'mate-restas-movimiento',
          'mate-clasificar',
          'mate-medir',
          'mate-medir-mundo',
          'mate-mercado',
          'mate-constructor',
        ],
        icon: 'math',
      },
      {
        id: 'patio-bubbles',
        kind: 'game',
        x: 20.2,
        y: 13.6,
        label: 'Burbujas mágicas',
        gameId: 'pt-burbujas',
        icon: 'bubble',
      },
      {
        id: 'patio-race',
        kind: 'game',
        x: 11.6,
        y: 11.8,
        label: 'Carrera de obstáculos',
        gameId: 'pt-carrera',
        icon: 'run',
      },
      {
        id: 'patio-ball',
        kind: 'game',
        x: 17.4,
        y: 12.4,
        label: 'La pelota viajera',
        gameId: 'pt-pelota',
        icon: 'ball',
      },
      {
        id: 'patio-hopscotch',
        kind: 'game',
        x: 14.6,
        y: 12.2,
        label: 'Rayuela mágica',
        gameId: 'pt-rayuela',
        icon: 'hopscotch',
      },
      {
        id: 'patio-tower',
        kind: 'game',
        x: 18.6,
        y: 10.6,
        label: 'La torre más alta',
        gameId: 'pt-torre',
        icon: 'tower',
      },
      {
        id: 'patio-hide',
        kind: 'game',
        x: 9.0,
        y: 13.4,
        label: 'El escondite',
        gameId: 'pt-escondite',
        icon: 'search',
      },
      {
        id: 'patio-sign',
        kind: 'info',
        x: 19.5,
        y: 7.85,
        label: 'Leer el letrero',
        message:
          'Planta baja: patio de juegos, salón de 1.º de kínder, salón de artes y huerto.',
        icon: 'sign',
      },
    ],
  });
}

function buildPiso1(): GameMap {
  const builder = new MapBuilder(28, 13, 'f');
  builder.border('#');
  builder.set(13, 12, 'd');
  builder.set(14, 12, 'd');

  return builder.finish({
    id: 'piso1',
    name: 'Pasillo · Primer piso',
    spawn: { x: 14, y: 10.5 },
    props: [{ kind: 'stairs', x: 14, y: 11.75, scale: 1.6 }],
    npcs: [],
    points: [
      {
        id: 'piso1-door-patio',
        kind: 'door',
        x: 14,
        y: 12.2,
        label: 'Bajar al patio',
        targetZone: 'patio',
        targetSpawn: { x: 25.8, y: 8.6 },
      },
      {
        id: 'piso1-door-salon1',
        kind: 'door',
        x: 2.35,
        y: 5.7,
        label: 'Entrar al salón 2.º C · lectura',
        targetZone: 'salon1',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'piso1-door-salon2',
        kind: 'door',
        x: 10,
        y: 5.7,
        label: 'Entrar al salón 2.º B · números',
        targetZone: 'salon2',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'piso1-door-salon3',
        kind: 'door',
        x: 15.1,
        y: 5.7,
        label: 'Entrar a 3.º de kínder',
        targetZone: 'salon3',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'piso1-door-english',
        kind: 'door',
        x: 21.4,
        y: 5.7,
        label: 'Entrar al English corner',
        targetZone: 'salon-ingles',
        targetSpawn: { x: 9.5, y: 9.5 },
        hideDoorSprite: true,
      },
      {
        id: 'piso1-sign',
        kind: 'info',
        x: 18.5,
        y: 5.65,
        label: 'Leer el letrero',
        message: 'Primer piso: salón 2.º C de lectura, salón 2.º B de números, salón de 3.º de kínder, English corner y escaleras a la planta baja.',
        icon: 'sign',
      },
    ],
  });
}

function buildSalonPrimero(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'salon-primero',
    name: 'Salón de 1.º de kínder',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'bookshelf', x: 3.5, y: 6, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 6, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'fer', x: 12.2, y: 6.9 },
      { npcId: 'yuyi', x: 16.5, y: 6.9 },
      { npcId: 'alumno-6', x: 7.6, y: 6.9 },
    ],
    points: [
      {
        id: 'primero-reading',
        kind: 'activity',
        x: 15.5,
        y: 9.8,
        label: 'Rincón de letras',
        activityIds: ['lectura-vocales', 'lectura-sonidos', 'lectura-imagenes'],
        icon: 'letters',
      },
      {
        id: 'primero-math',
        kind: 'activity',
        x: 4.5,
        y: 9.8,
        label: 'Rincón de números',
        activityIds: ['mate-conteo', 'mate-cantidad', 'mate-comparar'],
        icon: 'math',
      },
      {
        // Easter egg: el taller de cuentos solo se descubre al acercarse.
        id: 'primero-story',
        kind: 'story',
        x: 3.5,
        y: 6.9,
        label: 'Cuentacuentos',
        icon: 'journal',
        mode: 'workshop',
        hidden: true,
      },
      {
        id: 'primero-classics',
        kind: 'story',
        x: 15.5,
        y: 6.9,
        label: 'Cuentos clásicos',
        icon: 'book',
        mode: 'classics',
        hideLabel: true,
      },
      {
        id: 'primero-door-patio',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al patio',
        targetZone: 'patio',
        targetSpawn: { x: 16.8, y: 8.6 },
      },
    ],
  });
}

function buildSalon1(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'salon1',
    name: 'Salón 2.º C · lectura',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'bookshelf', x: 3.5, y: 3.6, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 3.6, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'wendy', x: 13.5, y: 5.5 },
      { npcId: 'karlita', x: 16.5, y: 5.5 },
      { npcId: 'alumno-4', x: 6.5, y: 5.5 },
    ],
    points: [
      {
        id: 'salon1-reading',
        kind: 'activity',
        x: 10.5,
        y: 4.5,
        label: 'Rincón de lectura',
        activityIds: [
          'lectura-vocales',
          'lectura-sonidos',
          'lectura-imagenes',
          'lectura-biblioteca',
          'lectura-rimas',
          'lectura-silabas',
        ],
        icon: 'book',
      },
      {
        id: 'salon1-words',
        kind: 'activity',
        x: 4.5,
        y: 9.2,
        label: 'Taller de palabras',
        activityIds: [
          'lectura-construye',
          'lectura-historia',
          'lectura-mensaje',
          'lectura-escribir',
          'lectura-intencion',
          'lectura-detective',
        ],
        icon: 'edit',
      },
      {
        // Easter egg: el taller de cuentos solo se descubre al acercarse.
        id: 'salon1-story',
        kind: 'story',
        x: 3.5,
        y: 4.5,
        label: 'Cuentacuentos',
        icon: 'journal',
        mode: 'workshop',
        hidden: true,
      },
      {
        id: 'salon1-classics',
        kind: 'story',
        x: 15.5,
        y: 4.5,
        label: 'Cuentos clásicos',
        icon: 'book',
        mode: 'classics',
        hideLabel: true,
      },
      {
        id: 'salon1-door-piso1',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 2.35, y: 6.4 },
      },
    ],
  });
}

function buildSalon2(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'salon2',
    name: 'Salón 2.º B · números',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'bookshelf', x: 3.5, y: 5.85, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 5.85, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'vale', x: 12.2, y: 6.7 },
      { npcId: 'jesi', x: 16.5, y: 6.7 },
      { npcId: 'alumno-5', x: 7.6, y: 6.7 },
    ],
    points: [
      {
        id: 'salon2-math',
        kind: 'activity',
        x: 10.5,
        y: 5.85,
        label: 'Rincón de números',
        activityIds: [
          'mate-conteo',
          'mate-cantidad',
          'mate-comparar',
          'mate-patrones',
          'mate-figuras',
          'mate-sumas',
          'mate-sumas-movimiento',
          'mate-medir-mundo',
        ],
        icon: 'math',
      },
      {
        id: 'salon2-challenges',
        kind: 'activity',
        x: 4.5,
        y: 9.8,
        label: 'Mesa de retos',
        activityIds: [
          'mate-restas',
          'mate-restas-movimiento',
          'mate-clasificar',
          'mate-medir',
          'mate-mercado',
          'mate-constructor',
          'mate-detective-patrones',
          'mate-figuras-construccion',
        ],
        icon: 'math',
      },
      {
        // Easter egg: el taller de cuentos solo se descubre al acercarse.
        id: 'salon2-story',
        kind: 'story',
        x: 3.5,
        y: 6.75,
        label: 'Cuentacuentos',
        icon: 'journal',
        mode: 'workshop',
        hidden: true,
      },
      {
        id: 'salon2-classics',
        kind: 'story',
        x: 15.5,
        y: 6.75,
        label: 'Cuentos clásicos',
        icon: 'book',
        mode: 'classics',
        hideLabel: true,
      },
      {
        id: 'salon2-door-piso1',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 10, y: 6.4 },
      },
    ],
  });
}

function buildSalon3(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'salon3',
    name: 'Salón de 3.º de kínder',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'bookshelf', x: 3.5, y: 5.9, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 5.9, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [{ npcId: 'diane', x: 12.2, y: 6.75 }],
    points: [
      {
        id: 'salon3-reading',
        kind: 'activity',
        x: 10.5,
        y: 5.9,
        label: 'Rincón de cuentos',
        activityIds: [
          'lectura-biblioteca',
          'lectura-historia',
          'lectura-mensaje',
          'lectura-intencion',
          'lectura-detective',
        ],
        icon: 'book',
      },
      {
        id: 'salon3-numbers',
        kind: 'activity',
        x: 4.5,
        y: 9.8,
        label: 'Números y formas',
        activityIds: [
          'mate-patrones',
          'mate-figuras',
          'mate-figuras-construccion',
          'mate-clasificar',
          'mate-clasificar-fabrica',
          'mate-medir',
          'mate-medir-mundo',
          'mate-constructor',
        ],
        icon: 'math',
      },
      {
        // Easter egg: el taller de cuentos solo se descubre al acercarse.
        id: 'salon3-story',
        kind: 'story',
        x: 3.5,
        y: 6.8,
        label: 'Cuentacuentos',
        icon: 'journal',
        mode: 'workshop',
        hidden: true,
      },
      {
        id: 'salon3-classics',
        kind: 'story',
        x: 15.5,
        y: 6.8,
        label: 'Cuentos clásicos',
        icon: 'book',
        mode: 'classics',
        hideLabel: true,
      },
      {
        id: 'salon3-door-piso1',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 15.1, y: 6.4 },
      },
    ],
  });
}

function buildArtes(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'artes',
    name: 'Salón de artes',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'desk', x: 6.5, y: 6.5, solid: true },
      { kind: 'desk', x: 13.5, y: 6.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'aranza', x: 7.5, y: 5.0 },
      { npcId: 'julia', x: 11.8, y: 5.0 },
      { npcId: 'alumno-1', x: 14.5, y: 8.5 },
    ],
    points: [
      {
        id: 'artes-shapes',
        kind: 'activity',
        x: 3.5,
        y: 4.7,
        label: 'Formas y patrones',
        activityIds: [
          'mate-figuras',
          'mate-figuras-construccion',
          'mate-patrones',
          'mate-detective-patrones',
          'mate-clasificar',
          'mate-clasificar-fabrica',
          'mate-reloj',
        ],
        icon: 'math',
      },
      {
        id: 'artes-stories',
        kind: 'activity',
        x: 16.5,
        y: 4.7,
        label: 'Cuentos ilustrados',
        activityIds: ['lectura-imagenes', 'lectura-historia', 'lectura-biblioteca'],
        icon: 'book',
      },
      {
        id: 'artes-mural',
        kind: 'info',
        x: 10.5,
        y: 4.5,
        label: 'Ver el mural de arte',
        message: 'Aquí pintamos, recortamos y mezclamos colores. ¡La imaginación no tiene límites!',
        icon: 'palette',
      },
      {
        id: 'artes-door-patio',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al patio',
        targetZone: 'patio',
        targetSpawn: { x: 9.2, y: 8.6 },
      },
    ],
  });
}

function buildHuerto(): GameMap {
  const builder = new MapBuilder(22, 14, '.');
  builder.border('#');
  builder.fillRect(1, 7, 20, 3, ',');
  builder.fillRect(4, 3, 15, 8, '.');

  return builder.finish({
    id: 'huerto',
    name: 'Huerto escolar · Planta baja',
    spawn: { x: 11, y: 4.6 },
    props: [],
    npcs: [{ npcId: 'alumno-3', x: 10.5, y: 10.3 }],
    points: [
      {
        id: 'huerto-count',
        kind: 'activity',
        x: 10.5,
        y: 7.5,
        label: 'Huerto de conteo',
        activityIds: ['mate-conteo', 'mate-cantidad'],
        icon: 'sprout',
      },
      {
        id: 'huerto-door-patio',
        kind: 'door',
        x: 11,
        y: 3,
        label: 'Volver al patio',
        targetZone: 'patio',
        targetSpawn: { x: 23.5, y: 8.6 },
        hideDoorSprite: true,
      },
    ],
  });
}

function buildSalonIngles(): GameMap {
  const builder = new MapBuilder(20, 12, 'f');
  builder.border('#');
  builder.set(9, 11, 'd');
  builder.set(10, 11, 'd');

  return builder.finish({
    id: 'salon-ingles',
    name: 'English corner · Primer piso',
    spawn: { x: 9.5, y: 9.5 },
    props: [
      { kind: 'bookshelf', x: 3.5, y: 4.1, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 4.1, solid: true },
      { kind: 'desk', x: 12.5, y: 5.5, solid: true },
      { kind: 'desk', x: 12.5, y: 9.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'miss-nat', x: 13.5, y: 7.5 },
      { npcId: 'cristy', x: 17.4, y: 8.3 },
    ],
    points: [
      {
        id: 'ingles-hello',
        kind: 'activity',
        x: 10.5,
        y: 4.5,
        label: 'Saludos y números',
        activityIds: ['ingles-saludos', 'ingles-instrucciones', 'ingles-numeros'],
        icon: 'chat',
      },
      {
        id: 'ingles-words',
        kind: 'activity',
        x: 4.5,
        y: 6.8,
        label: 'Palabras y colores',
        activityIds: ['ingles-colores', 'ingles-animales', 'ingles-objetos', 'ingles-utiles'],
        icon: 'palette',
      },
      {
        id: 'ingles-home',
        kind: 'activity',
        x: 16.5,
        y: 4.6,
        label: 'Sentidos y mi casa',
        activityIds: ['ingles-sentidos', 'ingles-acciones', 'ingles-casa'],
        icon: 'home',
      },
      {
        id: 'ingles-door-piso1',
        kind: 'door',
        showDoorSprite: true,
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 21.4, y: 6.4 },
      },
    ],
  });
}

function buildCancha(): GameMap {
  const builder = new MapBuilder(28, 16, '.');
  builder.border('#');
  builder.set(13, 15, 'd');
  builder.set(14, 15, 'd');

  return builder.finish({
    id: 'cancha',
    name: 'Cancha de deportes',
    spawn: { x: 14, y: 13.5 },
    props: [],
    npcs: [
      { npcId: 'rigo', x: 9.5, y: 8.6 },
      { npcId: 'alumno-7', x: 20.5, y: 8.6 },
    ],
    points: [
      {
        id: 'cancha-mapa',
        kind: 'activity',
        x: 14,
        y: 9.6,
        label: 'Mapa matemático',
        activityIds: [
          'mate-mapa',
          'mate-figuras-construccion',
          'mate-detective-patrones',
          'mate-medir-mundo',
          'mate-clasificar',
        ],
        icon: 'compass',
      },
      {
        id: 'cancha-movimiento',
        kind: 'activity',
        x: 6.5,
        y: 12.2,
        label: 'Retos en movimiento',
        activityIds: [
          'mate-sumas-movimiento',
          'mate-restas-movimiento',
          'mate-sumas',
          'mate-restas',
          'mate-conteo',
          'mate-cantidad',
        ],
        icon: 'toy',
      },
      {
        id: 'cancha-numeros',
        kind: 'activity',
        x: 21.5,
        y: 12.2,
        label: 'Números en la cancha',
        activityIds: [
          'mate-mercado',
          'mate-constructor',
          'mate-comparar',
          'mate-patrones',
          'mate-figuras',
          'mate-medir',
          'mate-clasificar-fabrica',
          'mate-reloj',
        ],
        icon: 'math',
      },
      {
        id: 'cancha-sign',
        kind: 'info',
        x: 17.5,
        y: 7.5,
        label: 'Leer el cartel',
        message:
          'Cancha de deportes: aquí el maestro Rigo enseña a seguir caminos, contar y moverse.',
        icon: 'sign',
      },
      {
        id: 'cancha-door-ext',
        kind: 'door',
        x: 14,
        y: 15.2,
        label: 'Salir a la entrada',
        targetZone: 'exterior',
        targetSpawn: { x: 2.85, y: 7.8 },
      },
    ],
  });
}

export const MAPS: Record<ZoneId, GameMap> = {
  exterior: buildExterior(),
  patio: buildPatio(),
  salon1: buildSalon1(),
  salon2: buildSalon2(),
  salon3: buildSalon3(),
  'salon-primero': buildSalonPrimero(),
  artes: buildArtes(),
  huerto: buildHuerto(),
  cancha: buildCancha(),
  piso1: buildPiso1(),
  'salon-ingles': buildSalonIngles(),
};

export const START_ZONE: ZoneId = 'exterior';

export const MAP_LIST = Object.values(MAPS);

export function isSolidTileChar(tile: TileChar): boolean {
  return tile === '#';
}

export function tileAt(map: GameMap, x: number, y: number): TileChar | undefined {
  const col = Math.floor(x);
  const row = Math.floor(y);
  if (col < 0 || row < 0 || col >= map.width || row >= map.height) return undefined;
  return map.tiles[row][col];
}
