# Biblia visual de Aventura Modelo

Documento vivo de la dirección de arte y de las reglas que el código hace cumplir.
Fuente única de verdad para color, tipografía, radios, espacios y sombras:
`packages/design-tokens/src/index.ts` (TypeScript) y
`packages/design-tokens/src/tokens.css` (variables CSS). El test
`packages/design-tokens/src/tokens.test.ts` falla si ambos se desincronizan.

## 1. Principios

- **Cartoon HD cálido y táctil**: formas redondeadas, contornos del mismo tono
  (nunca negro puro), sombras suaves y luz desde arriba-izquierda.
- **Fondos claros, texto oscuro**: crema y cielo para superficies; marino para
  texto y overlays. El azul marino no se usa como fondo de pantalla completa.
- **Legible para kínder**: textos grandes, botones amplios, iconos propios.
- **Offline-first y costo $0 MXN**: fuentes e iconos self-hosted, sin CDN.
- **Español de México** en toda la interfaz y el contenido.

## 2. Paleta oficial

Los nombres son los tokens; usa `COLOR.nombre` en TypeScript y
`var(--am-nombre)` en CSS. Para Phaser usa `COLOR_HEX.nombre`.

### Texto y tinta

| Token | HEX | Uso |
|---|---|---|
| `ink` | `#14324e` | Texto principal |
| `inkDeep` | `#16334f` | Títulos y texto sobre fondos claros |
| `inkSoft` | `#31506d` | Texto secundario |
| `inkMuted` | `#55708a` | Texto secundario del panel de adultos |
| `inkBody` | `#1f3a52` | Cuerpo de diálogos |
| `inkModal` | `#26445e` | Cuerpo de modales |
| `inkForm` | `#143452` | Texto de campos de formulario |
| `muted` | `#5c7387` | Texto de apoyo (contraste ≥ 4.5:1) |
| `mutedSoft` | `#5a7590` | Texto de apoyo alterno |

### Superficies

| Token | HEX | Uso |
|---|---|---|
| `cream` | `#fff9ec` | Relleno de paneles y diálogos |
| `page` | `#fff8ec` | Fondo de página y canvas |
| `paper` | `#fffdf8` | Papel del panel de adultos |
| `creamDeep` | `#f4efe3` | Fondo cálido del panel |
| `paperWarm` | `#fff8ea` | Panel de apodo |
| `creamLight` | `#fff5e1` | Texto sobre fondo marino |

### Azules

| Token | HEX | Uso |
|---|---|---|
| `navy` | `#0d2440` | Overlays, toasts, fondo de error |
| `blue` | `#1d6fd1` | Acción primaria |
| `blueDark` | `#15579f` | Azul profundo de marca |
| `blueDeep` | `#123a5c` | Texto azul profundo |
| `sky` | `#cfe6fb` | Cielo suave / gradientes |
| `skySoft` | `#bfe6ff` | Cielo claro |

### Amarillos y acentos

| Token | HEX | Uso |
|---|---|---|
| `yellow` | `#ffd15c` | Botón principal, estrellas, foco |
| `gold` | `#f2c14e` | Bordes y insignias |
| `yellowDeep` | `#7a520e` | Texto sobre amarillo (contraste ≥ 4.5:1) |
| `yellowSoft` | `#fff3c4` | Borde suave del botón Jugar |
| `yellowPale` | `#ffe9a8` | Texto del nombre en vista previa |
| `green` | `#3fa66a` | Correcto / lectura |
| `greenDark` | `#2f8453` | Correcto oscuro |
| `greenAccessible` | `#2f8f63` | Verde del panel de adultos |
| `red` | `#e05b5b` | Error / incorrecto |
| `danger` | `#b93e36` | Error de formulario |
| `redPale` | `#ffb3b3` | Mensaje de error suave |
| `purple` | `#9b6ad6` | Lectura |
| `orange` | `#e9933b` | Inglés |
| `white` | `#ffffff` | Superficie blanca |
| `shadow` | `#071a2e` | Sombra proyectada |
| `line` | `#b9d0e6` | Bordes de campos |
| `disabled` | `#f0f0f0` | Texto deshabilitado |

Los colores de arte procedural (césped, madera, piel, cabello, uniformes) viven
en `apps/game/src/game/art/` y en `packages/game-data/src/visual.ts`; no son
tokens de interfaz.

## 3. Tipografía

- **Fredoka** (`TYPE.family.display`): títulos, botones y nombres.
- **Nunito** (`TYPE.family.body`): cuerpo, diálogos y panel de adultos.
- Escala: `xs 13`, `sm 14`, `base 15`, `md 17`, `lg 20`, `xl 22`, `xxl 24`,
  `title 30`, `display 46`, `hero 64` px.
- Pesos: `regular 400`, `semibold 600`, `bold 700`.
- Interlineado: `tight 1.1`, `normal 1.35`, `relaxed 1.5`.

Las fuentes son self-hosted (`apps/game/public/fonts/`) con licencia OFL.

## 4. Radios, espacios y sombras

- Radios: `xs 8`, `sm 10`, `md 12`, `lg 16`, `xl 18`, `xxl 20`, `panel 22`,
  `pill 999` px.
- Espacios: `xxs 4`, `xs 8`, `sm 12`, `md 16`, `lg 24`, `xl 32`, `xxl 48` px.
- Sombras: `soft`, `panel`, `canvas`, `button` (ver `SHADOW`).

## 5. Componentes

Todo el juego usa el kit de `apps/game/src/game/ui.ts`; no se dibujan botones ni
paneles a mano en las escenas.

- **Botón** (`uiButton`): relleno de acción (`blue`), texto blanco, radio de
  píldora, sombra inferior de 4 px y hover con blanco al 12 %. Acepta
  `iconTexture` + `iconSize` para iconos SVG (nunca emoji en la interfaz).
- **Botón de icono** (`uiIconButton`): círculo blanco con borde `gold` para el
  HUD (sonido, mapa, diario, menú).
- **Píldora** (`uiPill`): icono + texto para contadores (estrellas).
- **Panel** (`addPanel`): relleno `cream`, radio `panel`, sombra `shadow` al 18 %.
- **Diálogo** (`DialogueBox`): panel crema, insignia `gold`, nombre en `ink`,
  cuerpo en `inkBody`, botón Continuar azul. El texto se encoge si no cabe.
- **Modal** (`Modal`): fondo `shadow` al 55 %, panel crema, botón de cierre
  circular blanco arriba a la derecha.
- **Toast** (`Toast`): fondo `navy` al 92 %, borde `yellow`, texto `cream`; se
  oculta al abrir un modal.
- **Texto que se ajusta** (`addText` con `maxHeight`, `fitTextHeight`,
  `fitFontSize`): reduce la letra hasta que el texto cabe en su espacio, para
  que nunca tape un botón ni se salga de una tarjeta.
- **Audio**: las voces se generan con Piper local (es_MX / en_US) desde la
  Factory y los efectos con el sintetizador local; todo es $0 MXN. El paquete
  guarda los WAV como archivos en `apps/game/public/assets/audio/...` y el
  `manifest.json` solo lleva metadatos y la ruta, para que el arranque no
  descargue 8 MB. El juego resuelve data URIs y rutas por igual, el service
  worker los precarga y reproduce la voz del navegador solo como respaldo.
- **Iconos**: `apps/game/public/icons/ui/*.svg`, cargados en `BootScene`. Los
  hay en tinta (`#16334f`), blancos para fondos de color y la estrella dorada.
  Los datos de actividades, misiones, habilidades, insignias, puntos del mapa y
  personajes usan ids semánticos (`UiIconId`), nunca emoji. Los emoji de las
  preguntas siguen siendo contenido didáctico (abeja, casa, etc.).
- **Portada**: fondo ilustrado `assets/backgrounds/titulo-escuela.webp`
  (entrada de la escuela en azul institucional `#052148`, sin rojos), título y
  subtítulo con contorno crema, y botón Jugar con pulso y un brillo que lo
  recorre. El pulso y el brillo respetan «Menos movimiento».
- **Movimiento** (`MOTION` en design tokens y `motion.ts`): duraciones
  (`fast 120`, `enter/exit 220`, `banner 700`, `bob 1400`, `ambient 9000` ms) y
  curvas `Sine`/`Quad`. Las transiciones usan el color `navy`. El ajuste
  «Menos movimiento» y la preferencia del sistema eliminan las animaciones
  ambientales y dejan las transiciones instantáneas.

El campo de nombre es HTML (`.nickname-panel`) y se ancla a la esquina inferior
izquierda para no tapar el título ni los controles del lienzo.

### Reglas de Fase 2

- **Contraste**: todo texto normal supera 4.5:1 y el texto grande 3:1. Por eso
  `muted` y `yellowDeep` se oscurecieron ligeramente en esta fase;
  `verify-contrast` lo comprueba sobre los tokens y sobre las cuatro pestañas
  del panel de adultos.
- **Foco**: todo control HTML muestra un borde de foco visible al navegar con Tab.
- **Objetivos táctiles**: ningún botón del juego mide menos de 44 px en su área
  de interacción, aunque su dibujo sea más pequeño (por ejemplo las flechas de
  personalización). `verify-layout` lo audita junto con la superposición de
  textos.
- **Panel de adultos en teléfono/PWA**: el juego se disfruta en horizontal, pero
  el panel de adultos se abre en vertical (`orientation: any` en el manifiesto y
  preferencia `portrait` con Screen Orientation API en `parent.html`). En
  pantallas de hasta 640 px de ancho o 520 px de alto, las pestañas son una barra
  horizontal desplazable fija arriba, los textos informativos no bajan de
  12 px, los controles táctiles miden al menos 40 px y las tarjetas respetan
  las safe areas sin desbordar a 360 px.

## 6. Uniforme escolar (regla obligatoria)

Los **alumnos** solo pueden vestir:

- **Parte de abajo**: short azul o falda short azul.
- **Parte de arriba**: blusa azul, playera azul, blusa blanca o playera blanca.
- **Moños y ligas del cabello**: solo azul o blanco, igual que el uniforme.
- **No se permiten** otros colores, vestidos, suéteres ni prendas ajenas al
  uniforme.

Las **maestras** usan vestido o blusa profesional; no uniforme de alumno.

Esta regla se hace cumplir en:

- `packages/shared-types/src/index.ts`: `ShirtColorIdSchema` solo acepta
  `blanco` y `azul`.
- `packages/game-data/src/visual.ts`: `SHIRT_COLORS` solo tiene blanco y azul;
  los alumnos usan `studentLook()`.
- `apps/game/src/game/art/characters.ts`: el moño y las ligas toman el color
  contrastante del uniforme (azul sobre blusa blanca, blanco sobre playera azul).
- `packages/game-data/src/data.test.ts`: test que recorre personajes y alumnos.
- `packages/asset-contracts/src/index.ts`: regla `vis-uniform` de la biblia de
  la Factory y plantilla de prompt de personaje.
- `packages/asset-contracts/src/bible.test.ts`: test de la regla.
- `packages/asset-contracts/src/uniform-assets.test.ts`: decodifica los PNG del
  paquete publicado y valida el uniforme.

Si un retrato o animación generada no cumple el uniforme, se regenera con la
plantilla actualizada antes de publicarlo. Los perfiles guardados con colores
antiguos se reparan a `azul` mediante `repairCustomization()`.

El paquete actual ya se regeneró: `personaje-nina` (blusa blanca, cuello y moño
azul, falda short azul), `personaje-nino` (playera y short azules) y
`animacion-nina-caminar` (playera azul). Los retratos de avatar se usan en las
tarjetas del personalizador. `pnpm assets:uniform` reproduce el proceso de
forma idempotente y deja vistas previas en `.verify-visual/`.

Los dos personajes base se llaman **Niña** y **Niño** de forma provisional:
son marcadores genéricos que se personalizan (nombre, rostro y uniforme) cuando
se generen los protagonistas definitivos. Los perfiles y respaldos guardados con
los identificadores anteriores (`lua` y `teo`) se migran a `nina` y `nino` con
`repairCharacterId()`.

La Factory también quedó alineada: el simulador local dibuja a los alumnos con
blusa o playera blanca/azul y short o falda short azul, así que cualquier
regeneración futura nace cumpliendo la regla. Cada vez que se reemplaza
`manifest.json` se sube el sufijo `v` de `PACK_URL` en
`apps/game/src/game/assetPack.ts` y la `VERSION` de
`apps/game/public/sw.js`: el service worker precarga el paquete bajo su ruta
canónica y responde sin conexión aunque el sufijo cambie.

## 7. Cómo usar los tokens

TypeScript / Phaser:

```ts
import { COLOR, COLOR_HEX, RADIUS, SPACE, TYPE } from '@aventura/design-tokens';

graphics.fillStyle(COLOR_HEX.cream, 1);
graphics.fillRoundedRect(0, 0, 320, 180, RADIUS.panel);
text.setColor(COLOR.ink);
```

CSS:

```css
.panel {
  background: var(--am-cream);
  border-radius: var(--am-radius-panel);
  box-shadow: var(--am-shadow-panel);
  color: var(--am-ink);
  font-family: var(--am-font-body);
}
```

## 8. Fondos pintados y retratos

La portada usa `apps/game/public/assets/backgrounds/titulo-escuela.webp`
(1280×720, WebP, 0.24 MiB, 960×540 en pantalla): la entrada de la escuela
repintada en cartoon HD con el azul institucional `#052148` del logo, sin
rojos, cargada en `BootScene`.

Cada zona tiene una pintura gouache en `apps/game/public/assets/backgrounds/`
(WebP, 0.9 de calidad, 2.93 MB en total), repintada a partir de las fotos reales
de la escuela: entrada con explanada pavimentada y solo jardines mínimos junto a
los muros; patio con piso de caucho azul marino, celosías amarillas, juegos y una
casita de plástico; pasillo con muros curvos; aulas con zócalo gris-verde,
carteles y terrazo; huerto con vegetación abundante. Se genera con
`node scripts/prepare-backgrounds.mjs` (o `pnpm assets:backgrounds`), que
recorta la fuente a la proporción exacta del mapa y alinea la base del muro con
`wallBase`/`wallFraction` por zona.

Reglas de integración (`apps/game/src/game/art/backgrounds.ts`):

- La pintura se dibuja a `depth -20` y sustituye el suelo y los muros procedurales.
- Los props, puertas y NPC se conservan; los libreros se apoyan en la base pintada.
- La física bloquea las filas de muro con una barrera invisible por zona
  (`topBarrierTiles`), medida sobre la base del muro de cada pintura.
- Las puertas y escaleras ya pintadas no llevan prop encima (`hideDoorSprite`);
  el prop solo se dibuja cuando el mapa no incluye la puerta en la pintura.
- Las salidas del borde inferior se marcan con un tapete «Salida» en vez de una
  puerta flotante. Las escaleras del patio llevan un señalamiento con flecha
  arriba para indicar que se sube al primer piso.
- Los tapetes (`rug`) son decales del piso: se dibujan a `depth 2`, debajo de
  props, NPC y jugador, para caminar sobre ellos sin quedar escondido y sin
  tapar los nombres de los rincones.
- Invariante de aparición: cada `targetSpawn` de puerta queda debajo de la
  barrera de su zona destino y sobre una baldosa caminable (no `#`); lo cubre
  `backgrounds.test.ts`.
- El fondo se carga en `WorldScene.preload()` y se libera al cambiar de zona: solo
  una pintura vive a la vez y la primera carga no descarga las diez.

Los retratos del diálogo se generan desde el mismo sprite procedural
(`portraitTexture` en `art/characters.ts`): recorte de cabeza y hombros en un
lienzo redondeado de 96 px dentro del marco dorado del cuadro de diálogo.

## 9. Verificación

```bash
pnpm typecheck
pnpm test
pnpm build
node scripts/visual-check.mjs
node scripts/verify-flow.mjs
node scripts/verify-layout.mjs
node scripts/verify-contrast.mjs
node scripts/verify-motion.mjs
node scripts/verify-icons.mjs
node scripts/measure-weight.mjs
node scripts/verify-audio-fallback.mjs
node scripts/verify-offline.mjs
node scripts/verify-factory.mjs
node scripts/verify-factory-characters.mjs
```

### Paquete de audio

```bash
# 1. Genera los clips faltantes con la Factory (perfil persistente, reanudable)
node scripts/generate-audio-batch.mjs
# 2. Exporta el manifest desde la Factory
node scripts/export-audio-pack.mjs
# 3. Reduce a la mitad el peso de los WAV (22 050 → 11 025 Hz)
node scripts/optimize-audio-pack.mjs
# 4. Conserva las imágenes del paquete anterior y separa los audios a archivos
node scripts/merge-pack.mjs
node scripts/split-audio-pack.mjs
```

El resultado: 148 clips (voces de alumnos, maestras, directora, Carlitos y
sonidos), 7.9 MB en archivos y un `manifest.json` de ~90 KB. Tras cambiar el
paquete sube el sufijo `v` de `PACK_URL` y la `VERSION` del service worker.

## Escenas de cuentos

Las 30 escenas de la biblioteca siguen la misma dirección que los fondos:
gouache cálido sobre papel texturizado, formas redondeadas y paleta mexicana
(terracota, verde hoja, mostaza, coral). Cada escena es 16:9, sin personas ni
texto, y deja libre la zona central declarada en `safeArea`; ahí se compone el
personaje del perfil como PNG con la misma proporción que el sprite procedural.

```bash
# Fuentes en .art-source/story/<escena>.png (no versionadas)
node scripts/prepare-story-scenes.mjs            # todas
node scripts/prepare-story-scenes.mjs luna-estrellas
```

La salida va a `apps/game/public/assets/story/<id>.webp` (1152×648, calidad
0.82, ~4.5 MB en total) con `report.json` de pesos. Al cambiarlas sube la
`VERSION` del service worker; `verify-offline.mjs` comprueba que las 30 escenas
respondan desde caché sin red.


(`apps/game/src/game/text-fit.test.ts`). Los scripts de verificación requieren el
dev server (`pnpm dev` en 5173, `pnpm dev:factory` en 5174) o el preview
(`pnpm preview` en 4173); `verify-factory-characters.mjs` usa el simulador local
para regenerar a la niña, el niño y la hoja de caminar, y comprueba que no
aparezcan amarillo ni verde en el torso.

`verify-layout.mjs` recorre título, perfiles, personalización, actividad,
resultados, mundo y sus modales, y falla si un texto se sale del lienzo de
960×540, si un botón o panel lo tapa, si dos textos se enciman o si un botón
tiene un área táctil menor de 44 px. Acepta `LAYOUT_VIEWPORT=740x420` para
repetir la revisión en una pantalla pequeña. `verify-contrast.mjs` revisa pares
de tokens y el panel de adultos desbloqueado. `verify-audio-fallback.mjs`
comprueba que una frase sin clip use la voz del navegador y que esa voz se
desactive al apagarla o silenciar el juego; es un puente temporal hasta que se
generen todos los audios y se puede apagar en «Ajustes y datos».
`verify-motion.mjs` comprueba que el título tiene animaciones ambientales, que
«Menos movimiento» y `prefers-reduced-motion` las eliminan, y que las
transiciones entre escenas siguen funcionando en ambos modos.
`verify-icons.mjs` valida que cada `UiIconId` tenga SVG y textura Phaser, y que
los iconos del panel de adultos carguen sin emoji de respaldo.
`measure-weight.mjs` mide el peso transferido y los tiempos de carga del juego y
del panel de adultos (requiere `pnpm preview` en 4173).
