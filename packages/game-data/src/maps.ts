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
  | 'stairs';

export interface MapProp {
  kind: PropKind;
  x: number;
  y: number;
  solid?: boolean;
  scale?: number;
}

export interface MapPoint {
  id: string;
  kind: 'door' | 'activity' | 'info';
  x: number;
  y: number;
  label: string;
  activityIds?: string[];
  targetZone?: ZoneId;
  targetSpawn?: { x: number; y: number };
  message?: string;
  icon?: UiIconId;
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
    name: 'Entrada y jardines',
    spawn: { x: 12.5, y: 12.5 },
    props: [
      { kind: 'tree', x: 4.5, y: 4.5, solid: true },
      { kind: 'tree', x: 21.5, y: 4.5, solid: true },
      { kind: 'tree', x: 4.5, y: 12.5, solid: true },
      { kind: 'tree', x: 21.5, y: 12.5, solid: true },
      { kind: 'planter', x: 8.5, y: 3.5, solid: true },
      { kind: 'planter', x: 17.5, y: 3.5, solid: true },
      { kind: 'bench', x: 6.5, y: 8.5, solid: true },
      { kind: 'bench', x: 19.5, y: 8.5, solid: true },
      { kind: 'fountain', x: 5.5, y: 6.5, solid: true },
      { kind: 'sign', x: 16.5, y: 4.5, solid: true },
    ],
    npcs: [{ npcId: 'juanito', x: 9.5, y: 7.5 }],
    points: [
      {
        id: 'ext-door-patio',
        kind: 'door',
        x: 13,
        y: 2.5,
        label: 'Entrar a la escuela',
        targetZone: 'patio',
        targetSpawn: { x: 14.5, y: 14.5 },
      },
      {
        id: 'ext-sign',
        kind: 'info',
        x: 16.5,
        y: 4.5,
        label: 'Leer el letrero',
        message: 'Escuela Modelo · Aventura Modelo. La puerta azul te lleva al patio.',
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
  builder.set(0, 10, 'd');
  builder.set(0, 4, 'd');
  builder.set(27, 8, 'd');
  builder.fillRect(1, 3, 2, 13, '.');
  builder.fillRect(25, 3, 2, 13, '.');

  return builder.finish({
    id: 'patio',
    name: 'Patio de juegos · Planta baja',
    spawn: { x: 14.5, y: 14.5 },
    props: [
      { kind: 'slide', x: 5.5, y: 7.5, solid: true, scale: 1.2 },
      { kind: 'swings', x: 22.5, y: 7.5, solid: true, scale: 1.2 },
      { kind: 'planter', x: 3.5, y: 4.5, solid: true },
      { kind: 'planter', x: 24.5, y: 4.5, solid: true },
      { kind: 'tree', x: 2.5, y: 13.5, solid: true },
      { kind: 'tree', x: 25.5, y: 13.5, solid: true },
      { kind: 'bench', x: 9.5, y: 5.5, solid: true },
      { kind: 'bench', x: 18.5, y: 5.5, solid: true },
      { kind: 'fountain', x: 8.5, y: 11.5, solid: true },
      { kind: 'stairs', x: 14, y: 3.2 },
    ],
    npcs: [
      { npcId: 'ceci', x: 14.5, y: 7.5 },
      { npcId: 'alumno-1', x: 20.5, y: 11.5 },
      { npcId: 'alumno-2', x: 6.5, y: 13.5 },
    ],
    points: [
      {
        id: 'patio-stairs-piso1',
        kind: 'door',
        x: 14,
        y: 2.5,
        label: 'Subir al primer piso',
        targetZone: 'piso1',
        targetSpawn: { x: 14, y: 10.5 },
      },
      {
        id: 'patio-door-ext',
        kind: 'door',
        x: 14,
        y: 16.2,
        label: 'Salir al jardín',
        targetZone: 'exterior',
        targetSpawn: { x: 13, y: 3.5 },
      },
      {
        id: 'patio-door-artes',
        kind: 'door',
        x: 0.4,
        y: 10.5,
        label: 'Entrar al salón de artes',
        targetZone: 'artes',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'patio-door-huerto',
        kind: 'door',
        x: 27.6,
        y: 8.5,
        label: 'Entrar al huerto',
        targetZone: 'huerto',
        targetSpawn: { x: 2.5, y: 8.5 },
      },
      {
        id: 'patio-door-primero',
        kind: 'door',
        x: 0.4,
        y: 4.5,
        label: 'Entrar a 1.º de kínder',
        targetZone: 'salon-primero',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'patio-math',
        kind: 'activity',
        x: 6.5,
        y: 10.5,
        label: 'Jardín Matemático',
        activityIds: ['mate-conteo', 'mate-cantidad', 'mate-comparar'],
        icon: 'math',
      },
      {
        id: 'patio-sign',
        kind: 'info',
        x: 17.5,
        y: 4.5,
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
  builder.set(0, 1, 'd');
  builder.set(0, 4, 'd');
  builder.set(0, 8, 'd');
  builder.set(27, 6, 'd');

  return builder.finish({
    id: 'piso1',
    name: 'Pasillo · Primer piso',
    spawn: { x: 14, y: 10.5 },
    props: [
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 5.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 6.5, y: 2.5, solid: true },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 25.5, y: 10.5, solid: true },
      { kind: 'bench', x: 19.5, y: 9.5, solid: true },
      { kind: 'stairs', x: 14, y: 12.0 },
    ],
    npcs: [{ npcId: 'alumno-3', x: 9.5, y: 8.5 }],
    points: [
      {
        id: 'piso1-door-patio',
        kind: 'door',
        x: 14,
        y: 12.2,
        label: 'Bajar al patio',
        targetZone: 'patio',
        targetSpawn: { x: 14.5, y: 3.5 },
      },
      {
        id: 'piso1-door-salon1',
        kind: 'door',
        x: 0.4,
        y: 1.5,
        label: 'Entrar al salón 2.º C · lectura',
        targetZone: 'salon1',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'piso1-door-salon2',
        kind: 'door',
        x: 0.4,
        y: 4.5,
        label: 'Entrar al salón 2.º B · números',
        targetZone: 'salon2',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'piso1-door-salon3',
        kind: 'door',
        x: 0.4,
        y: 8.5,
        label: 'Entrar a 3.º de kínder',
        targetZone: 'salon3',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'piso1-door-english',
        kind: 'door',
        x: 27.6,
        y: 6.5,
        label: 'Entrar al English corner',
        targetZone: 'salon-ingles',
        targetSpawn: { x: 9.5, y: 9.5 },
      },
      {
        id: 'piso1-sign',
        kind: 'info',
        x: 18.5,
        y: 2.5,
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 2.5, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'fer', x: 13.5, y: 5.5 },
      { npcId: 'yuyi', x: 16.5, y: 5.5 },
      { npcId: 'alumno-6', x: 6.5, y: 5.5 },
    ],
    points: [
      {
        id: 'primero-door-patio',
        kind: 'door',
        x: 9.5,
        y: 11.2,
        label: 'Salir al patio',
        targetZone: 'patio',
        targetSpawn: { x: 2.5, y: 4.5 },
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 5.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 16.5, y: 2.5, solid: true },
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
        activityIds: ['lectura-vocales', 'lectura-sonidos', 'lectura-imagenes'],
        icon: 'book',
      },
      {
        id: 'salon1-door-piso1',
        kind: 'door',
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 1.5, y: 1.5 },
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 2.5, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'vale', x: 13.5, y: 5.5 },
      { npcId: 'jesi', x: 16.5, y: 5.5 },
      { npcId: 'alumno-5', x: 6.5, y: 5.5 },
    ],
    points: [
      {
        id: 'salon2-math',
        kind: 'activity',
        x: 10.5,
        y: 4.5,
        label: 'Rincón de números',
        activityIds: ['mate-conteo', 'mate-cantidad', 'mate-comparar'],
        icon: 'math',
      },
      {
        id: 'salon2-door-piso1',
        kind: 'door',
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 2.5, y: 4.5 },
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 2.5, solid: true },
      { kind: 'desk', x: 5.5, y: 7.5, solid: true },
      { kind: 'desk', x: 6.5, y: 7.5, solid: true },
      { kind: 'desk', x: 13.5, y: 7.5, solid: true },
      { kind: 'desk', x: 14.5, y: 7.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'diane', x: 14.5, y: 5.5 },
      { npcId: 'alumno-6', x: 6.5, y: 5.5 },
    ],
    points: [
      {
        id: 'salon3-reading',
        kind: 'activity',
        x: 10.5,
        y: 4.5,
        label: 'Rincón de cuentos',
        activityIds: ['lectura-vocales', 'lectura-sonidos', 'lectura-imagenes'],
        icon: 'book',
      },
      {
        id: 'salon3-door-piso1',
        kind: 'door',
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 2.5, y: 8.5 },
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 16.5, y: 2.5, solid: true },
      { kind: 'desk', x: 6.5, y: 6.5, solid: true },
      { kind: 'desk', x: 13.5, y: 6.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'aranza', x: 7.5, y: 5.0 },
      { npcId: 'julia', x: 13.5, y: 5.0 },
      { npcId: 'alumno-1', x: 14.5, y: 8.5 },
    ],
    points: [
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
        x: 9.5,
        y: 11.2,
        label: 'Salir al patio',
        targetZone: 'patio',
        targetSpawn: { x: 2.5, y: 10.5 },
      },
    ],
  });
}

function buildHuerto(): GameMap {
  const builder = new MapBuilder(22, 14, '.');
  builder.border('#');
  builder.set(0, 8, 'd');
  builder.fillRect(1, 7, 20, 3, ',');
  builder.fillRect(4, 3, 15, 8, '.');

  return builder.finish({
    id: 'huerto',
    name: 'Huerto escolar · Planta baja',
    spawn: { x: 2.5, y: 8.5 },
    props: [
      { kind: 'planter', x: 5.5, y: 4.5, solid: true },
      { kind: 'planter', x: 8.5, y: 4.5, solid: true },
      { kind: 'planter', x: 11.5, y: 4.5, solid: true },
      { kind: 'planter', x: 14.5, y: 4.5, solid: true },
      { kind: 'planter', x: 5.5, y: 9.5, solid: true },
      { kind: 'planter', x: 8.5, y: 9.5, solid: true },
      { kind: 'planter', x: 14.5, y: 9.5, solid: true },
      { kind: 'tree', x: 19.5, y: 3.5, solid: true },
      { kind: 'tree', x: 19.5, y: 11.5, solid: true },
      { kind: 'bench', x: 17.5, y: 7.5, solid: true },
      { kind: 'fountain', x: 3.5, y: 11.5, solid: true },
    ],
    npcs: [
      { npcId: 'alumno-2', x: 12.5, y: 11.5 },
      { npcId: 'alumno-3', x: 17.5, y: 5.5 },
    ],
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
        x: 0.4,
        y: 8.5,
        label: 'Volver al patio',
        targetZone: 'patio',
        targetSpawn: { x: 26, y: 8.5 },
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
      { kind: 'bookshelf', x: 3.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 4.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 15.5, y: 2.5, solid: true },
      { kind: 'bookshelf', x: 16.5, y: 2.5, solid: true },
      { kind: 'desk', x: 12.5, y: 5.5, solid: true },
      { kind: 'desk', x: 12.5, y: 9.5, solid: true },
      { kind: 'rug', x: 10.5, y: 7.5 },
      { kind: 'planter', x: 2.5, y: 10.5, solid: true },
      { kind: 'planter', x: 17.5, y: 10.5, solid: true },
    ],
    npcs: [
      { npcId: 'miss-nat', x: 13.5, y: 7.5 },
      { npcId: 'cristy', x: 16.5, y: 7.5 },
    ],
    points: [
      {
        id: 'ingles-station',
        kind: 'activity',
        x: 10.5,
        y: 4.5,
        label: 'English corner',
        activityIds: ['ingles-colores', 'ingles-animales', 'ingles-objetos'],
        icon: 'globe',
      },
      {
        id: 'ingles-door-piso1',
        kind: 'door',
        x: 9.5,
        y: 11.2,
        label: 'Salir al pasillo',
        targetZone: 'piso1',
        targetSpawn: { x: 25.5, y: 6.5 },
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
