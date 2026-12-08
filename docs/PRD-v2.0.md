# PRD — Aventura Modelo 2.0

**Producto:** Aventura Modelo, videojuego educativo de exploración para kínder (4 a 6 años).
**Versión del documento:** 2.0 definitiva.
**Fecha:** 5 de diciembre de 2026.
**Estado:** Propuesta para aprobación e inicio de implementación.
**Alcance:** mejoras visuales, biblioteca de cuentos con IA, sincronización familiar multidispositivo y pulido de audio/UX.

---

## 1. Resumen ejecutivo

Aventura Modelo ya funciona de punta a punta: 10 zonas explorables, 9 actividades educativas, 19 personajes, perfiles locales, panel parental, audio grabado, modo offline y una Asset Factory que genera y valida recursos. La versión 2.0 no busca multiplicar minijuegos: busca que lo que ya existe se sienta como un producto terminado y agregar una experiencia nueva de alto valor: **crear cuentos personalizados en la biblioteca de la escuela**.

La v2.0 tiene cuatro apuestas:

1. **Calidad visual y sonora.** Fondos ilustrados por IA para cada zona, decoración coherente, retratos de personajes y un acabado de libro infantil. Nada de arte genérico ni de pantallas saturadas.
2. **Biblioteca de cuentos.** Al interactuar con un librero se abre un taller donde el niño elige un tema y crea un cuento de 5 a 7 páginas. El cuento se ilustra con imágenes generadas por IA y el personaje del jugador aparece dentro de las ilustraciones.
3. **Cuentos con IA segura.** Texto, portada y narración se generan con IA a través de un proxy del lado del servidor. Las claves nunca viven en el navegador. Si la IA falla o no hay internet, el cuento se arma con plantillas y un banco de escenas ya ilustradas.
4. **Continuidad entre dispositivos.** Un código familiar permite enlazar teléfonos, tabletas y computadoras. Los avances, estrellas y cuentos viajan cifrados de extremo a extremo; el servidor no puede leerlos. Cualquier familia puede usar la app sin cuenta obligatoria.

La medida de éxito no es “más contenido”, sino: el niño termina sus actividades, vuelve a leer sus cuentos, la familia conserva su progreso al cambiar de dispositivo y nada de eso depende de que la IA responda en el momento.

---

## 2. Contexto y estado actual

### 2.1 Lo que ya existe

| Área | Estado actual |
|---|---|
| Mundo | 10 zonas: exterior, patio, piso 1, salones 2.º C, 2.º B, 3.º, 1.º de kínder, artes, huerto y English corner |
| Actividades | 9: lectura (letras, sonidos, palabras), matemáticas (conteo, cantidad, comparación) e inglés (colores, animales, objetos) |
| Personajes | 19 NPC con diálogos por audio: Ceci, Fer, Yuyi, Diane, Karlita, Jesi, Wendy, Vale, Miss Nat, Cristy, Aranza, Julia y 6 alumnos |
| Audio | 187 recursos en el paquete; 36 diálogos nuevos generados con ElevenLabs; respaldo de voz del navegador |
| Progreso | Perfiles locales, estrellas, habilidades, misiones, intentos, inventario y tiempo de juego |
| Panel parental | PIN, progreso, actividad, perfiles, ajustes, respaldo y restauración JSON |
| Persistencia | Dexie/IndexedDB, exportación e importación de respaldo |
| Offline | PWA con service worker v10 y paquete de audio separado |
| Asset Factory | Catálogo, proveedores (ElevenLabs, Gemini, Scenario, PixelLab, Pollinations, Cloudflare), validación, versiones, exportación |
| Proxy IA | Worker de Cloudflare para imágenes (`workers/cloudflare-ai-image`) con binding `AI` y token opcional |
| Pruebas | Typecheck, 77 pruebas, builds y recorridos E2E; el recorrido ya no usa voz del navegador |

### 2.2 Limitaciones actuales

- El mundo se dibuja con texturas procedurales: correcto y ligero, pero visualmente plano.
- Los libreros son decoración sólida; no se pueden tocar.
- No hay cuentos, biblioteca ni contenido generado en tiempo de ejecución.
- No hay sincronización: cambiar de dispositivo exige exportar e importar un JSON.
- Las claves de IA viven solo en la Factory de escritorio; el juego no puede pedir IA directamente.
- El paquete de audio es grande para redes lentas; hay que vigilar el presupuesto de carga.

### 2.3 Lo que no se hará en esta versión

La propuesta extensa de 2.0 incluía más de 100 minijuegos, patio recreativo con 18 juegos, misiones de temporada y colecciones. **No entran en esta versión.** El principio sigue siendo el que se acordó: diseño sencillo, poco contenido pero bien hecho. La lista completa queda como backlog P2 para futuras versiones.

---

## 3. Objetivos y no objetivos

### 3.1 Objetivos

1. Elevar la calidad percibida del juego a nivel de producto comercial infantil, sin perder el tono cálido y legible.
2. Agregar una experiencia de creación de cuentos que combine lectura, imaginación y el personaje del jugador.
3. Garantizar seguridad infantil: sin texto libre, sin cuentas de menores, sin claves en el cliente y con contenido moderado.
4. Permitir que la misma familia continúe su progreso en varios dispositivos y que otras familias usen la app sin compartir datos.
5. Mantener el modo offline y un costo operativo controlado.

### 3.2 No objetivos

- Galería pública, redes sociales o cuentos compartidos entre familias.
- Chat libre con IA o entrada de texto libre por parte del niño.
- Video, voz clonada del niño o avatares fotorrealistas.
- Multijugador en tiempo real.
- Cuentas con correo, contraseña o datos personales de menores.
- Monetización, suscripciones o publicidad.
- Reemplazar los 9 minijuegos actuales por un catálogo masivo.

---

## 4. Usuarios y escenarios

### 4.1 Personas

- **Niña o niño de 4 a 6 años.** Juega con toques grandes, escucha instrucciones, no lee con fluidez. Necesita autonomía, feedback inmediato y nada de callejones sin salida.
- **Madre, padre o cuidador.** Instala la app, crea perfiles, protege ajustes con PIN, revisa progreso y quiere continuidad entre dispositivos.
- **Maestra o familia extendida.** Usa la app en otro dispositivo con el mismo código familiar, sin acceso a la configuración sensible.

### 4.2 Escenarios principales

1. El niño entra al salón de lectura, toca un librero y crea “un cuento de animales” con su personaje.
2. La familia lee el cuento en la tablet y luego lo vuelve a abrir sin internet.
3. La mamá revisa en su teléfono los avances y el cuento creado en la tablet.
4. La IA no responde o no hay red: el niño crea un cuento con una plantilla y sigue jugando.
5. Un adulto quiere empezar de cero en otro dispositivo sin perder los cuentos de la familia.

---

## 5. Alcance de la versión 2.0

### 5.1 Prioridades

| Prioridad | Alcance |
|---|---|
| **P0** | Fondos y decoración visual; taller de cuentos con plantillas; lector y biblioteca; cuentos con IA (texto, escenas y portada); narración; sincronización familiar; panel parental de cuentos y sincronización; offline |
| **P1** | Retratos ilustrados de NPC; decoración experimental con PixelLab; pregunta de comprensión al final del cuento; resaltado de palabras durante la narración |
| **P2** | Ilustración única por página con IA en modo “Estudio”; más temas; colecciones; minijuegos del backlog original |

### 5.2 Mejoras visuales

**Objetivo:** que cada zona parezca un escenario de libro infantil, manteniendo la legibilidad y el rendimiento.

- **Fondos por zona.** 10 fondos ilustrados (exterior, patio, piso 1, salón 2.º C, salón 2.º B, salón 3.º, salón 1.º, artes, huerto, English corner). Formato 1440×810 (1.5× del lienzo de 960×540), WebP de calidad 80, sin texto ni personajes.
- **Capas.** Fondo atmosférico + piso transitable + props + personajes. Los props conservan colisión y profundidad; el fondo nunca sustituye la lógica del mapa.
- **Decoración.** Entre 6 y 10 props nuevos por zona: plantas, carteles, alfombras, libros, juguetes, mobiliario. Generados y curados en la Factory; fondo transparente, sombra coherente y escala respecto a personajes.
- **PixelLab (evaluación).** Se prueba en una sola zona como piloto de decoración pixel-art. Solo se adopta si supera la prueba de estilo (paleta, silueta, escala y sombra) y no compite con el gouache. Si no pasa, la decoración se genera con Scenario/Gemini. PixelLab no se usa para fondos.
- **Retratos de diálogo (P1).** 19 retratos 512×512 con fondo transparente para el cuadro de diálogo. Los personajes del jugador siguen siendo procedurales para respetar su personalización.
- **Pulido de UI.** Transiciones suaves, profundidad, sombras, estados de foco, iconos consistentes, áreas táctiles de al menos 44 px, botones de cerrar fuera del texto y una jerarquía visual más limpia.
- **Movimiento.** Animaciones ambientales discretas (hojas, luz, mascota) con opción de movimiento reducido. Nada que compita con la lectura.
- **Regla de la biblia visual actualizada.** La regla “no generar escenarios completos” se mantiene para el mundo explorable modular; se permite un fondo de pantalla completa por zona y escenas completas para las páginas de cuento, siempre sin texto y con zonas seguras reservadas.

### 5.3 Biblioteca de cuentos

**Punto de entrada:** todos los libreros de los salones de lectura (y un librero destacado en la biblioteca) se vuelven interactuables. Al acercarse aparece “Crear un cuento”. El toque abre el **Taller de cuentos**.

**Taller de cuentos**

- Encabezado con audio: “¿Qué cuento quieres crear?”
- **Tema** con 6 tarjetas ilustradas: Animales del jardín, Una aventura espacial, Bajo el mar, La selva, En mi escuela, Mis emociones.
- **Compañero** opcional: uno de los seis alumnos, o “Solo yo”.
- **Aprendizaje** opcional: letras, números, colores, inglés o “solo imaginar”.
- **Duración:** “Corto” (5 páginas) o “Un poco más largo” (7 páginas).
- Botón grande **Crear mi cuento**. No hay campo de texto libre para el niño.
- El personaje del jugador se usa automáticamente como protagonista, con su ropa, cabello y tono de piel actuales.

**Generación**

- Pantalla de progreso con la mascota animada y cuatro pasos: Imaginando, Dibujando, Escribiendo, Poniendo voces.
- Objetivo: 10 a 25 segundos en modo IA; si se supera el tiempo o falla, se ofrece el cuento de plantilla sin bloquear.
- El cuento se guarda automáticamente en “Mis cuentos” al terminar.

**Lector**

- Una página por pantalla en tablet y teléfono; dos páginas en horizontal si el espacio lo permite.
- Ilustración grande, texto breve, narración automática y botón de repetir.
- Navegación con flechas grandes; portada, páginas y página final.
- Acciones: “Leer otra vez”, “Crear otro cuento”, “Guardar” (ya guardado) y “Volver a la escuela”.
- Al terminar se otorgan estrellas una sola vez por cuento y se registra la evidencia de lectura.

**Biblioteca**

- Cada perfil tiene “Mis cuentos”, ordenados por fecha.
- Se pueden releer sin internet.
- El adulto puede borrar cuentos desde el panel parental con confirmación.
- Los cuentos son privados de la familia; no hay enlaces públicos.

### 5.4 Cuentos con IA

**Texto**

- El texto se genera del lado del servidor con un esquema estricto y un validador.
- Longitud: 5 o 7 páginas; 12 a 30 palabras por página; 80 a 180 palabras en total; 2 a 4 minutos con narración.
- Español de México, presente, frases cortas, vocabulario de kínder, estructura repetitiva y final feliz.
- Sin violencia, miedo, marcas, datos personales ni temas adultos.
- El nombre real del perfil no se envía al modelo: el servidor usa los marcadores `{{protagonist}}` y `{{companion}}`, y el cliente los sustituye solo al mostrar y narrar. La imagen de referencia del personaje no contiene datos personales.

**Ilustraciones**

La estrategia recomendada es un **banco de escenas ilustradas con IA + mascota compuesta**:

- La Factory genera y cura 30 escenas base (6 temas × 5 escenas), sin texto, con zonas seguras para colocar al personaje.
- El servidor elige una secuencia de escenas del banco y escribe el texto para que coincida con ellas.
- En cada página, el juego compone al personaje del jugador (PNG transparente 512×512, poses idle/feliz/caminando) sobre la escena, con sombra y grano de papel para integrarlo.
- La **portada** se genera con IA en tiempo real usando la referencia visual del personaje (Cloudflare FLUX.2 dev como primario, con respaldo `gemini-nano-banana-2.1` y `gemini-3.1-flash-image`). Es una sola imagen por cuento, se guarda en caché y se reutiliza al releer.
- Modo “Estudio” (P2): ilustración única por página con IA y referencia del personaje. Se ofrece como opción limitada por costo y latencia, no como camino por defecto.

Esta decisión garantiza tres cosas: el personaje siempre es el del jugador, el cuento abre rápido y el costo por cuento es bajo. La IA sí genera las escenas y la portada; la mascota se integra de forma determinista para no perder su identidad.

**Narración**

- Cada página se narra con ElevenLabs a través del Worker; la clave vive como secreto del servidor.
- El audio se genera al crear el cuento, se guarda localmente y se reutiliza al releer.
- Caché por hash de texto + voz para no volver a cobrar la misma frase.
- Si no hay red o falla el TTS, se usa la voz del navegador como respaldo, igual que hoy.
- Las instrucciones del taller y del lector también tienen audio grabado; nada depende solo de leer.

**Plantillas de respaldo**

- 12 cuentos escritos a mano (2 por tema) con ranuras para protagonista y compañero.
- Ilustraciones del mismo banco de escenas y audio pregenerado en la Factory.
- Funcionan 100% offline y son la red de seguridad de la experiencia.

**Límites de uso**

- 1 cuento generado con IA por perfil y día natural.
- 5 cuentos generados con IA por perfil y semana, de lunes a domingo.
- El calendario se evalúa en `America/Mexico_City`; el servidor aplica la cuota antes de llamar al proveedor y devuelve `429` con `Retry-After`.
- Los cuentos de plantilla no consumen la cuota de IA.
- La cuota se comparte entre dispositivos enlazados a la misma familia mediante los eventos registrados en el Worker.

### 5.5 Sincronización familiar y uso por otras familias

**Modelo**

- La app sigue siendo local-first. Sin código familiar, todo funciona en el dispositivo.
- Un adulto crea un **código familiar** de alta entropía (6 palabras + 4 dígitos) desde el panel parental.
- Otro dispositivo ingresa el código y queda enlazado.
- Los datos se cifran en el cliente con AES-GCM; la clave se deriva del código con PBKDF2. El servidor solo guarda ciphertext y metadatos mínimos.
- No hay correo, contraseña ni datos de menores en el servidor.

**Qué se sincroniza**

- Perfiles, estrellas, habilidades, intentos, misiones, inventario.
- Cuentos: texto, tema, escenas, portada, audio narrado y fecha.
- No se sincronizan ajustes de volumen ni preferencias del dispositivo.

**Cómo se resuelve un conflicto**

- Cada registro tiene `updatedAt` y una marca de borrado.
- Gana el registro más reciente; los intentos son append-only y se deduplican por ID.
- Los cuentos son inmutables una vez creados: si se editan, se crea una versión nueva.
- El panel muestra “Última sincronización” y un botón “Sincronizar ahora”.

**Límites y privacidad**

- Límite inicial por familia: 50 MB de medios sincronizados; los cuentos usan escenas del paquete, así que el peso real es bajo.
- El servidor no puede leer cuentos, nombres ni avances.
- El código se puede rotar; al rotarlo se vuelve a cifrar y se revoca el anterior.
- Si el código se pierde, queda la exportación JSON como respaldo de recuperación.

**Acceso público**

- Cualquier persona puede abrir la app y usarla localmente.
- Cada familia tiene su propio espacio aislado; no hay directorio público de usuarios.
- El panel parental sigue protegido por PIN.

### 5.6 Panel parental 2.0

Se agregan dos secciones:

- **Cuentos:** lista de cuentos por perfil, fecha, tema y tamaño; reproducir, exportar y borrar.
- **Sincronización:** crear código, mostrar QR, enlazar dispositivo, última sincronización, rotar código y cerrar sesión del dispositivo.

Se conserva todo lo actual: perfiles, progreso, actividad, ajustes, respaldo y restauración.

---

## 6. Requisitos funcionales

### 6.1 Visual

| ID | Requisito | Prioridad |
|---|---|---|
| VR-01 | Cada zona tiene un fondo ilustrado 1440×810 sin texto ni personajes | P0 |
| VR-02 | Los props mantienen colisión, profundidad y escala | P0 |
| VR-03 | La decoración nueva no tapa puntos de interacción ni textos | P0 |
| VR-04 | Todos los fondos y props pasan contraste, layout y presupuesto de peso | P0 |
| VR-05 | PixelLab se evalúa en una zona y se adopta solo si supera la prueba de estilo | P1 |
| VR-06 | Los NPC muestran retrato en el diálogo | P1 |
| VR-07 | Movimiento reducido desactiva animaciones ambientales | P0 |

### 6.2 Biblioteca de cuentos

| ID | Requisito | Prioridad |
|---|---|---|
| ST-01 | Los libreros son interactuables y abren el taller | P0 |
| ST-02 | El taller ofrece 6 temas, compañero, aprendizaje y duración | P0 |
| ST-03 | El protagonista es el personaje del perfil activo | P0 |
| ST-04 | El cuento se guarda automáticamente en “Mis cuentos” | P0 |
| ST-05 | El lector narra cada página y permite repetir | P0 |
| ST-06 | Los cuentos se releen sin internet | P0 |
| ST-07 | El adulto puede borrar cuentos con confirmación | P0 |
| ST-08 | Las plantillas funcionan si la IA o la red fallan | P0 |
| ST-09 | La portada usa la referencia del personaje | P0 |
| ST-10 | La mascota aparece en todas las páginas | P0 |
| ST-11 | Pregunta de comprensión al final | P1 |
| ST-12 | Resaltado de palabras durante la narración | P2 |

### 6.3 IA y seguridad

| ID | Requisito | Prioridad |
|---|---|---|
| AI-01 | Ninguna clave de IA se envía al cliente | P0 |
| AI-02 | El texto se valida contra esquema, longitud, tema y lista de bloqueo | P0 |
| AI-03 | El servidor aplica rate limit por dispositivo y familia | P0 |
| AI-04 | Si la IA falla, el cuento cae a plantilla sin error visible | P0 |
| AI-05 | Los prompts no incluyen nombres reales ni datos del menor | P0 |
| AI-06 | Las imágenes se generan sin texto y con prompts curados | P0 |
| AI-07 | El audio TTS se cachea por hash | P0 |
| AI-08 | El costo por cuento se registra y se limita | P0 |

### 6.4 Sincronización

| ID | Requisito | Prioridad |
|---|---|---|
| SY-01 | Crear código familiar desde el panel parental | P0 |
| SY-02 | Enlazar un segundo dispositivo con el código | P0 |
| SY-03 | Cifrar en cliente y no exponer contenido al servidor | P0 |
| SY-04 | Sincronizar perfiles, progreso y cuentos | P0 |
| SY-05 | Resolver conflictos por `updatedAt` y tombstones | P0 |
| SY-06 | Funcionar offline y reintentar al volver la red | P0 |
| SY-07 | Rotar el código y revocar dispositivos | P0 |
| SY-08 | Mostrar última sincronización y errores claros | P0 |

---

## 7. Arquitectura técnica

### 7.1 Vista general

```
Juego (Phaser + React overlay)
  ├── Dexie/IndexedDB: perfiles, progreso, cuentos, medios, cola de sync
  ├── Service Worker: app shell, manifest, audio, fondos, escenas
  └── Capa DOM (React): taller de cuentos, lector, panel parental

Worker API (Cloudflare)
  ├── /v1/story/generate     texto con esquema y moderación
  ├── /v1/story/cover        portada con referencia del personaje
  ├── /v1/tts                narración ElevenLabs con caché
  ├── /v1/family/create      creación de familia y código
  ├── /v1/family/link        enlace de un dispositivo
  ├── /v1/sync/push          subida cifrada
  └── /v1/sync/pull          bajada cifrada

Almacenamiento servidor
  ├── D1: familias, dispositivos, metadatos y registros cifrados
  └── R2: medios cifrados (portadas y audio) con cuota por familia

Asset Factory (escritorio)
  ├── fondos, decoración, escenas de cuento, retratos y audio de plantillas
  ├── validación visual y de audio
  └── exportación versionada al paquete del juego
```

El Worker de imágenes existente (`workers/cloudflare-ai-image`) se conserva; el nuevo Worker de producto puede ser un segundo servicio o una ampliación con rutas separadas. La recomendación es un Worker nuevo `workers/aventura-api` para no mezclar la herramienta de autoría con el tráfico de niños.

### 7.2 Cliente

- **Phaser 4** para el mundo y las actividades; se mantiene.
- **React 19** montado en `#dom-layer` para el taller, el lector y overlays ricos. Ya existe React en el proyecto y el contenedor DOM.
- **Dexie 4** para persistencia local. Se agregan tablas `stories`, `storyMedia` y `syncQueue`.
- **WebCrypto** para cifrado y derivación de clave.
- **Service Worker** con versión nueva (`v11` o superior) y precache de fondos/escenas; los cuentos y medios se cachean en IndexedDB.
- **AudioService** existente para SFX, música y reproducción; se extiende para narración dinámica con audio en caché.

### 7.3 Modelo de datos

```ts
type StoryTheme = 'animales' | 'espacio' | 'mar' | 'selva' | 'escuela' | 'emociones';
type StoryLesson = 'letras' | 'numeros' | 'colores' | 'ingles' | 'ninguna';

interface StoryPage {
  index: number;
  text: string;
  sceneId: string;          // escena del banco aprobado
  audioKey?: string;        // hash del audio narrado
}

interface StoryRecord {
  id: string;
  profileId: string;
  title: string;
  theme: StoryTheme;
  lesson: StoryLesson;
  companionId: string | null;
  mascot: {
    characterId: string;
    customization: unknown; // snapshot del perfil al crear el cuento
  };
  pages: StoryPage[];
  coverKey: string | null;
  source: 'ai' | 'template';
  model: string | null;
  moderation: 'ok' | 'fallback';
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface StoryMedia {
  id: string;               // hash
  storyId: string;
  kind: 'image' | 'audio';
  pageIndex: number | null;
  blob: Blob;
  mime: string;
  createdAt: number;
}

interface SyncState {
  id: 'family';
  familyId: string | null;
  deviceId: string;
  lastPulledAt: number;
  lastPushedAt: number;
  codeHash: string | null;
}
```

### 7.4 Contratos del Worker

**Texto de cuento**

```http
POST /v1/story/generate
Authorization: Bearer <device-token>
Content-Type: application/json

{
  "theme": "animales",
  "lesson": "letras",
  "companionId": "alumno-1",
  "protagonist": "nina",
  "length": "corta",
  "sceneIds": ["jardin-flores", "sendero-arboles", "fuente-patitos", "colina-conejos", "atardecer-animales"],
  "profileKey": "<clave aleatoria del perfil>",
  "familyId": null
}
```

Respuesta:

```json
{
  "storyId": "story-...",
  "title": "{{protagonist}} y el jardín de las letras",
  "pages": [
    { "index": 0, "text": "... {{protagonist}} ... {{companion}} ...", "sceneId": "jardin-flores" }
  ],
  "model": "gemini-4-hydrogen",
  "source": "ai",
  "moderation": "ok",
  "quota": { "allowed": true, "reason": "ok", "today": 1, "week": 3, "perDay": 1, "perWeek": 5 }
}
```

**Portada**

```http
POST /v1/story/cover
{ "storyId": "...", "sceneId": "...", "mascotRef": "<base64 PNG>", "theme": "animales" }
```

**Narración**

```http
POST /v1/tts
{ "text": "...", "voiceId": "pFZP5JQG7iQjIQuC4Bku", "lang": "es-MX", "storyId": "..." }
```

**Sincronización**

```http
POST /v1/sync/push
{ "familyId": "...", "deviceId": "...", "records": [{ "entity": "profiles", "id": "...", "updatedAt": 0, "deleted": false, "ciphertext": "..." }] }

GET /v1/sync/pull?since=...
```

**Familia**

```http
POST /v1/family/create  -> { "code": "...", "familyId": "...", "deviceToken": "..." }
POST /v1/family/link    -> { "familyId": "...", "deviceToken": "..." }
```

Reglas comunes: CORS con origen permitido, límite de cuerpo, validación con Zod, rate limit, idempotencia y errores sin detalles internos.

### 7.5 Proveedores

| Necesidad | Cadena de proveedores | Notas |
|---|---|---|
| Texto de cuento | Gemini `gemini-4-hydrogen` → Gemini `gemini-3.8-flash` → Cloudflare `@cf/meta/llama-4-scout-17b-16e-instruct` → Groq `openai/gpt-oss-120b` | Salida JSON estricta; validar siempre; si todo falla, plantilla |
| Escenas de cuento | Factory con Scenario o Gemini → Cloudflare FLUX / Pollinations | Se generan y curan antes de publicar; no en runtime |
| Portada con mascota | Cloudflare `@cf/black-forest-labs/flux-2-dev` → Gemini `gemini-nano-banana-2.1` → `gemini-3.1-flash-image` | Una imagen por cuento; caché |
| Decoración del mundo | Scenario/Gemini → PixelLab (piloto) | PixelLab solo si pasa la prueba de estilo |
| Fondos de zona | Scenario/Gemini → Cloudflare | Pre-generados y empaquetados |
| Narración | ElevenLabs `eleven_multilingual_v2` → voz del navegador | Clave en Worker; caché por hash |
| Imágenes del mundo | Factory existente | Pipeline actual |

### 7.6 Seguridad y privacidad

- Claves solo en secretos del Worker o en la Factory de escritorio; nunca en `localStorage` del juego ni en el repositorio.
- El panel parental y la sincronización exigen PIN o confirmación de adulto.
- Sin datos personales de menores: solo apodo local; el nombre no se envía al modelo.
- Cifrado de extremo a extremo para sync; el servidor no lee contenido.
- Lista de bloqueo y moderación de salida; si falla, plantilla.
- Sin texto libre infantil; selecciones cerradas y prompts curados.
- Rate limit y presupuesto por familia; alertas de costo.
- Logs sin prompts, sin nombres y sin imágenes.
- Política de retención: medios sincronizados se conservan mientras la familia exista; borrado definitivo a petición.

### 7.7 Offline

- Todo el contenido base (mundo, actividades, plantillas, escenas) se empaqueta y cachea.
- Los cuentos creados con IA guardan texto, portada y audio localmente para releer sin red.
- La cola de sincronización se vacía al recuperar conexión.
- Si la app está offline y no hay portada generada, se usa una portada compuesta localmente.
- El botón “Crear cuento” detecta offline y ofrece directamente el modo plantilla.

### 7.8 Presupuesto de rendimiento

| Métrica | Objetivo |
|---|---|
| Carga inicial en 4G | ≤ 4 s |
| Carga inicial en 3G lenta | ≤ 10 s, con esqueleto y audio diferido |
| Peso total del paquete | ≤ 24 MB (audio, fondos, escenas y personajes) |
| Apertura de cuento guardado | ≤ 300 ms |
| Cambio de página | ≤ 100 ms |
| Generación de cuento con IA | p95 ≤ 25 s |
| Portada con IA | p95 ≤ 20 s |
| Memoria en tablet | ≤ 250 MB |
| Cuadros por segundo | 60 fps estables en el mundo |

---

## 8. Contenido y pedagogía

### 8.1 Estructura del cuento

- 5 páginas (corto) o 7 (largo).
- Página 1: presentación del protagonista y el lugar.
- Páginas intermedias: un problema pequeño, dos intentos y ayuda de un amigo.
- Última página: solución, aprendizaje y cierre feliz.
- Repetición de una frase o sonido para apoyar la lectura.
- Vocabulario conectado al aprendizaje elegido: letras, números, colores o inglés.
- Sin moraleja adulta; el aprendizaje se muestra con la acción.

### 8.2 Vínculo con el motor educativo

- Crear un cuento registra una evidencia de lectura/narración sin otorgar estrellas ilimitadas.
- Leer el cuento completo otorga estrellas una vez.
- La pregunta de comprensión (P1) suma una evidencia de comprensión con dos opciones ilustradas.
- El panel parental muestra cuentos creados, leídos y tiempo de lectura.

### 8.3 Audio

- Instrucciones del taller y del lector grabadas con las voces existentes.
- Narración del cuento con ElevenLabs; una voz cálida y consistente.
- Botón de repetir página; silencio y volumen desde ajustes.
- Nada de texto sin audio en la experiencia infantil.

### 8.4 Accesibilidad

- Contraste mínimo 4.5:1 en textos.
- Áreas táctiles de 44 px o más.
- Navegación por teclado en el overlay de adultos y en el lector.
- Movimiento reducido: transición por fundido en lugar de volteo de página.
- Etiquetas ARIA en el overlay React; el canvas mantiene su etiqueta de aplicación.

---

## 9. Dirección de arte

### 9.1 Principios

- Gouache cálido de libro infantil mexicano, ya definido en la biblia visual.
- Fondos claros, texto oscuro, formas redondeadas y luz dorada.
- Nada de 3D, plástico, neón, clipart ni texto dentro de las imágenes.
- La legibilidad manda: los fondos no compiten con personajes, textos ni botones.

### 9.2 Fondos

- 1440×810, composición con zona central despejada para el juego.
- Sin puertas, letreros ni objetos interactivos horneados; esos siguen siendo props con colisión.
- Variación de luz por zona, pero misma hora dorada.
- Validación con una captura del juego real encima del fondo, no solo la imagen suelta.

### 9.3 Decoración y PixelLab

- Props con fondo transparente, contorno cálido y sombra suave.
- Escala coherente con personajes de 64×88 px en el mundo.
- PixelLab se prueba con 5 props en una zona. Criterios de adopción:
  - La paleta no se sale de los tokens.
  - La silueta se lee a 48 px.
  - La sombra y la luz coinciden.
  - Un adulto y un niño reconocen el objeto.
  - La nota visual es 4/5 o más.
- Si falla, se descarta sin afectar el resto del arte.

### 9.4 Mascota en los cuentos

- Render determinista del personaje personalizado en 512×512, poses idle, feliz y caminando.
- Composición sobre la escena con sombra suave y grano de papel.
- La portada puede redibujarse con IA usando la referencia del personaje; si la semejanza no es buena, se usa la composición local.
- El niño siempre debe reconocerse; la identidad visual importa más que el detalle pictórico.

---

## 10. Plan de implementación

### Fase 0 — Decisiones y contratos (1 semana) — Completada el 2026-12-05

- PRD definitivo con proveedores, cuota y alcance aprobados.
- Paquete `@aventura/story-contracts` con esquemas Zod de cuento, escenas, cuota, familia, sync, portada y TTS.
- Banco de 30 escenas curadas (6 temas × 5) con zonas seguras y prompts sin texto.
- Validador de cuentos generados y lista de bloqueo.
- Worker base `workers/aventura-api` con CORS, validación, cuota D1, salud y rutas conectadas.
- Migración D1 inicial (`families`, `family_devices`, `story_events`, `story_media`, `sync_records`).
- 31 pruebas de contratos, cuota, escenas y Worker; typecheck y pruebas del monorepo en verde.
- Criterio de salida cumplido: contratos congelados y pruebas de esquema.

### Fase 1 — Mejoras visuales (2 a 3 semanas) — En curso

Completado el 2026-12-05:

- 10 fondos gouache generados y recortados al tamaño exacto de cada mapa (2.93 MB en WebP), repintados con las fotos reales de la escuela: entrada con explanada pavimentada, portón azul y escudo; patio con piso de caucho azul marino, celosías amarillas, juegos y casita de plástico; pasillo con muros curvos y duelas de madera; aulas con zócalo gris-verde, carteles y piso de terrazo; huerto con muro encalado y vegetación abundante.
- Capa pintada como fondo (depth -20), colisiones invisibles alineadas al muro pintado y barrera superior por zona; los props, puertas y apariciones se recolocaron a la base del muro.
- Puertas de aula alineadas con los vanos pintados del pasillo y del patio (sin prop encima); las salidas del borde inferior se marcan con un tapete «Salida» en vez de una puerta flotante; las escaleras del patio llevan un señalamiento con flecha y su etiqueta de interacción.
- Los tapetes de las aulas son decales del piso (depth 2): se camina sobre ellos sin quedar debajo y ya no tapan el nombre del rincón.
- Fondos con carga por zona (solo una pintura viva a la vez); carga inicial de la aplicación en ~0.55 MB.
- Retratos de busto en el cuadro de diálogo para todos los NPC, generados desde el sprite procedural.
- Auditorías en verde: layout, contraste, movimiento, e2e, offline y peso; `public` ~20.3 MB (presupuesto 24 MB).
- Capturas antes/después en `.verify-before/` y `.verify-zones/`.

Pendiente:

- Biblioteca de 60 props pixel-art dedicados (hoy los objetos se apoyan en los props procedurales existentes).
- Repaso fino de props flotantes o solapados detectados en capturas de zonas.

Alcance original:

- Generar y curar 10 fondos y 60 props.
- Integrar capas, profundidad y colisiones.
- Retratos de NPC (P1).
- Ajustes de UI, movimiento reducido y contraste.
- Criterio de salida: capturas antes/después, pruebas de layout/contraste y peso dentro del presupuesto.

### Fase 2 — Biblioteca de cuentos con plantillas (2 a 3 semanas) — Completado el 2026-12-05

Completado:

- Libreros interactuables en los cuatro salones de lectura; el toque abre el taller de cuentos dentro del juego (overlay React sobre Phaser, escena en pausa).
- 12 plantillas escritas a mano (2 por tema: animales, espacio, mar, selva, escuela y emociones), cada una con versión corta de 5 y larga de 7 páginas; 30 escenas gouache 16:9 con zona central despejada.
- Taller con tema, acompañante (Sofía, Diego, Valeria, Mateo, Camila o Leo, o «Solo»), lección y duración. El protagonista es siempre el personaje del perfil y el texto se guarda con marcadores (`{{protagonist}}`, `{{companion}}`, `{{learning}}`) para no persistir nombres.
- Lector con portada, página a página, ilustración con el personaje compuesto, repetición de narración y pantalla final.
- Biblioteca «Mis cuentos» con tarjetas, lectura, borrado con confirmación y persistencia en Dexie v2 (`stories`, `storyMedia`, `storyEvents`).
- 3 estrellas la primera vez que se termina un cuento; las relecturas no entregan estrellas extra. Los respaldos exportan e importan cuentos y eventos.
- Panel parental «Cuentos»: conteos por perfil, tarjetas con portada y estado de lectura, vista previa con texto resuelto, exportación JSON y borrado con confirmación. Borrar un perfil borra también sus cuentos.
- 30 escenas WebP 1152×648 (4.5 MB); `public` queda en ~20.3 MB. El service worker sube a `v16`: precachea las escenas, ignora el caché HTTP al instalar y busca actualizaciones al volver a la app, verificado sin red.
- Pruebas nuevas: plantillas (12/2 por tema, longitudes, conteos de palabras, marcadores), creación de cuentos, contratos y escenas. Typecheck, 120 pruebas, build, e2e, layout y offline en verde.

Narración:

- Los cuentos de plantilla usan la voz del navegador (TTS) de forma definitiva: la idea es que los niños lean, y el audio queda como apoyo opcional. No se pregrabarán clips para estas plantillas. Solo si más adelante se agregan cuentos generados por IA (Fase 4) se evaluará TTS en el Worker con caché por hash.

Criterio de salida cumplido: un niño puede crear, leer y releer un cuento sin internet (plantillas, escenas y textos viven en el paquete local).

### Fase 3 — Sincronización familiar (2 semanas) — Completada el 2026-12-06

Completado:

- Worker `aventura-api` desplegado en `https://aventura-api.lopezapp.workers.dev` con CORS restringido a `https://aventura-modelo.pages.dev` y los orígenes locales de desarrollo.
- Base D1 `aventura` (`770547f2-10b1-470b-af05-4ad57d02f726`, binding `DB`) con las migraciones `0001_init.sql` y `0002_sync_sequence.sql` aplicadas en remoto: tablas `families`, `family_devices`, `story_events`, `story_media` y `sync_records`, más `families.sync_seq`.
- Rutas `/v1/family/create`, `/link`, `/rotate` y `/leave`, y `/v1/sync/push` y `/pull`. La autenticación usa un token de dispositivo de 32 bytes; el servidor solo guarda su SHA-256.
- Cifrado en cliente en `packages/data-store/src/sync.ts`: código de 6 palabras en español + 4 dígitos (~61 bits), PBKDF2-SHA256 120k iteraciones con sal `aventura-family-v1` hacia AES-GCM-256; cada registro se guarda como base64(iv12 ‖ ciphertext). El servidor recibe únicamente el SHA-256 del código y el ciphertext.
- Cola offline en Dexie v3 (`syncQueue`, `syncState`, `syncMeta`): cada escritura local encola el registro con su marca de tiempo intrínseca; la sincronización automática corre al volver a la app, al recuperar conexión y al terminar un cuento, con throttle de 15 s y sin bloquear el juego.
- Push por lotes de hasta 200 registros con upsert LWW (`excluded.updated_at >= sync_records.updated_at`). El Worker reserva `server_at` de forma atómica por familia con `families.sync_seq`, así el cursor de pull es contiguo y no se pierden registros concurrentes.
- Pull paginado de 500 en 500 por cursor `since` con `hasMore`; los borrados viajan como tombstones y los intentos son append-only deduplicados por ID.
- Panel parental «Familia»: crear familia, mostrar y copiar el código, QR generado localmente (sin servicios externos) y descargable, enlace por código o enlace profundo `?familia=`, estado de cambios pendientes, última sincronización y última recepción, «Sincronizar ahora», rotación de código y desvinculación del dispositivo.
- Pruebas: ida y vuelta de cifrado (contenido oculto, IV único, clave incorrecta rechazada), contratos de código familiar y Worker (16 comprobaciones de integración contra D1: crear, enlazar, push/pull, LWW, desajuste de dispositivo, rotación, salida y CORS). Typecheck, 129 pruebas, build, e2e, layout, contraste, movimiento y offline en verde.

Notas:

- Al rotar el código se vuelve a cifrar todo y se revoca el anterior; los demás dispositivos deben volver a enlazarse con el código nuevo.
- Los datos de prueba creados durante la validación se borraron de D1.

Criterio de salida cumplido: dos dispositivos comparten perfiles, progreso y cuentos; el servidor solo ve ciphertext.

### Fase 4 — Cuentos con IA (completada el 2026-12-06; validación de campo pendiente)

Completado:

- Worker de texto con la cadena Gemini 4 Hydrogen → Gemini 3.8 Flash → Cloudflare Llama 4 Scout → Groq GPT-OSS 120B. Cada intento se valida contra esquema, escenas, longitud (30–75 palabras por página, 150–550 en total), marcadores y lista de bloqueo; si todos fallan, el Worker responde una plantilla larga (`source: "template"`, `model: "template-fallback"`).
- Banco de 30 escenas conectado al generador. El cliente elige 5 o 7 escenas sin repetir y el texto debe respetar ese orden.
- Cuota de 1 cuento por día y 5 por semana en `America/Mexico_City`, aplicada antes del proveedor, con `429` y `Retry-After`. Los eventos registran proveedor, modelo y estado, nunca el contenido.
- Cuentos ocultos como easter egg: el librero izquierdo de cada salón abre el taller sin mostrar letrero ni burbuja; solo aparece la acción al acercarse.
- Librero derecho visible con letrero «Cuentos clásicos»: abre 5 libros de dominio público por salón (4 compartidos + 1 exclusivo), sin llamar al generador.
- 8 clásicos escritos a mano (`caperucita`, `pedro-lobo`, `musicos`, `ricitos`, `patito-feo`, `liebre`, `gato-botas`, `pulgarcito`), 7 páginas cada uno, con texto largo para lectura compartida.
- Las 12 plantillas se ampliaron a 30–75 palabras por página. El lector usa texto desplazable y tipografía adaptada.
- Mascota generada con PixelLab (`/v1/mascot/generate`, 192×192, fondo transparente) desde el menú Editar. El PNG se guarda en el perfil y se usa en la portada, páginas y cierre de los cuentos; si la personalización cambia, la mascota se invalida y se puede regenerar.
- Se eliminaron las puertas azules de planta baja y primer piso; se usan las puertas pintadas en los fondos. Los seis salones conservan su salida con una puerta azul y marco de crema sobre el borde inferior del aula.
- Secretos solo en el Worker: `GEMINI_API_KEY`, `GROQ_API_KEY`, `PIXELLAB_API_KEY` y `ELEVENLABS_API_KEY`; `.dev.vars` y `.env*` están ignorados por git.

Pendiente:

- TTS con ElevenLabs en el Worker; la voz del navegador sigue siendo la narración definitiva.
- Validación de campo: 50 cuentos generados y revisados, 0 salidas inseguras y p95 dentro del objetivo.

Portadas (2026-12-06): el Worker pinta la portada con la cadena Cloudflare FLUX.2 dev (primario) → Gemini Nano Banana 2.1 → Gemini 3.1 Flash Image. FLUX.2 recibe el avatar como imagen de referencia (`input_image_0`) y conserva su ropa y cabello en estilo gouache (~11 s); la cuota de Gemini Image del plan actual responde 429. La portada se guarda como data URL en IndexedDB (`storyMedia`) y se lee sin conexión; si falla, el lector mantiene la portada compuesta con escena y avatar.

Criterio de salida: 50 cuentos generados y revisados; 0 salidas inseguras; p95 dentro de objetivo.

### Fase 5 — Calidad y piloto (2 semanas) — verificación automática completada el 2026-12-06

Completado:

- Suite automática en verde: 140 pruebas unitarias, typecheck completo, build, `verify:e2e`, `verify:offline` (55 escenas de cuento sin red), `verify:layout` (todas las pantallas, 0 problemas), `verify:contrast` (51 comprobaciones, 0 incidencias), `verify:audio`, `verify:motion` y `verify:icons`; sin errores de consola en el recorrido completo.
- Peso bajo presupuesto: audio 11.98 MB, fondos 1.85 MB (re-codificados a calidad 0.82) y 55 escenas de cuento a 960 px con calidad 0.74 (5.17 MB); paquete total 21.39 MB frente al límite de 24 MB. Primera carga del juego: ~661 KB transferidos.
- Seguridad: sin claves en el bundle ni en el almacenamiento; los secretos viven solo en el Worker. Cuotas 1/día y 5/semana y sincronización cifrada ya cubiertas por pruebas.
- Personajes: se evaluó PixelLab (4 direcciones consistentes y caminata de 6 cuadros) mediante una ruta temporal del Worker. No se adopta: la generación por perfil con 1 trabajo concurrente tarda minutos, choca con el arranque offline y exigiría pre-generar variantes por peinado/accesorio. Se conserva el arte procedural actual.
- Salidas de los salones dibujadas y verificadas en el juego real; FLUX.2 dev queda como proveedor primario de portadas.

Pendiente (requiere personas, no código):

- Piloto con 5 familias.
- Ajustes de contenido, costos y UX derivados del piloto.
- Validación de campo de 50 cuentos con presupuesto aprobado.

Criterio de salida: métricas mínimas y lista de verificación completa.

### Fase 6 — Minijuegos de matemáticas visuales — completado el 2026-12-07

Decisiones:

- De los 63 minijuegos del PRD 2.0 se prioriza el paquete de matemáticas visuales, porque reutiliza el motor de actividades y el arte existentes. El resto queda como packs futuros (patio de juegos, lenguaje y ciencia/socioemocional) sobre el mismo marco.
- PixelLab se adopta de forma híbrida, no por perfil en tiempo de ejecución: reparto fijo pre-generado (docentes y NPC clave), galería de 8 avatares predefinidos y personalización opcional con advertencia de espera y límite de 1 generación por familia. La generación personalizada vivirá en el Worker con cola y caché.

Completado:

- Seis actividades nuevas de matemáticas visuales, además de las tres existentes: `mate-patrones` (secuencia de figuras), `mate-figuras` (reconocer círculo, cuadrado, triángulo, rectángulo y estrella), `mate-sumas` (grupos de objetos con suma), `mate-restas` (quitar objetos, con el grupo retirado atenuado), `mate-clasificar` (el que no pertenece) y `mate-medir` (torres de bloques, más alta/más baja).
- Nuevas habilidades `mat-patrones`, `mat-figuras`, `mat-suma`, `mat-resta`, `mat-clasificar` y `mat-medir`; las dos estaciones de matemáticas del mapa sirven las nueve actividades.
- Generadores por nivel 1–4 con opciones numéricas o de figura, voz de respaldo para las 11 instrucciones nuevas y render propio de secuencias, ecuaciones y torres. El selector de actividades pagina de 3 en 3 cuando hay más de seis tarjetas.
- Reparto fijo de PixelLab pre-generado y conectado: Mía y Gael con caminata de 6 cuadros en tres direcciones, y 19 NPC con rotaciones estáticas (los NPC del mundo no caminan): Ceci, Carlitos, Vale, Miss Nat, Miss Cristy, Fer, Yuyi, Wendy, Karlita, Jesi, Diane, Aranza, Julia y los alumnos Sofía, Diego, Valeria, Mateo, Camila y Leo. Cada personaje se creó a 128×128 con `create-character-v3`, se normalizó a celdas de 128×176 (altura 166 px, pies en la fila 170) y se empaquetó en una hoja 768×528; las 21 hojas suman 1.07 MB. `BootScene` precarga y corta cada hoja en 18 texturas y `ensureCharacterTextures` usa el preset de PixelLab cuando la personalización coincide, con el arte procedural como respaldo.
- Leo (`alumno-6`, salón de 1.º) cierra el reparto y Jesi se regenera robusta: la API de Retro Diffusion rechaza generaciones por saldo en USD (las 50 créditos gratuitas solo se usan en la web), y a PixelLab le quedaba 1 generación (una hoja cuesta 3). Ambas hojas se generaron con ImageGen local, con el fondo magenta retirado y reducidas 8× en bloque (`scripts/prepare-imagegen-sprites.mjs`) antes de pasar por `scripts/pixellab-sheets.mjs`. El resultado conserva la geometría exacta de las hojas; el trazo queda muy cercano pero no idéntico al de PixelLab. `scripts/retrodiffusion-cast.mjs` queda listo para regenerarlas cuando la cuenta tenga saldo.
- La apariencia de Mía y Gael queda atada al `characterId` del perfil, no a la personalización guardada: aunque el perfil tenga otro color de cabello o camiseta, el jugador usa su hoja de PixelLab. El editor oculta los controles de peinado y ropa para esos dos y muestra una nota de «Diseño oficial» hasta que vuelva la galería de avatares.
- Se corrigieron las identidades del resto de las docentes en los datos visuales: Diane con piel morena clara y cabello castaño; Cristy con cabello castaño y complexión un poco robusta; Fer rubia; Julia con piel morena clara. El reparto PixelLab nuevo se describe en `scripts/pixellab-cast.mjs` con esos rasgos.
- El huerto deja de tener personajes sobre los bancales: Valeria (`alumno-3`) se movió al camino central bajo el punto de conteo y el punto de aparición pasó al camino junto a la puerta del patio.
- Consumo: con la primera key trial se usaron 38 de 40 generaciones; con una key nueva se usaron 39 de 40 (3 por creación, 3 por caminata, una dirección por llamada), con trabajos de 40 s a 3 min. Miss Nat se regeneró una vez para corregir el tono rubio de su identidad.
- Verificación: 144 pruebas unitarias, typecheck, build, e2e, offline, layout, contraste, movimiento, audio e iconos en verde; sin errores de consola, NPC verificados en salón de 1.º, 2.º C, 2.º B, 3.º, artes, patio, huerto y English corner, y paquete en 23.55 MB bajo el presupuesto de 24 MB.

Pendiente:

- Regenerar Leo y Jesi con Retro Diffusion (o PixelLab) cuando haya saldo: requieren 3 generaciones por hoja y el trazo quedaría uniforme con el resto del reparto.
- Galería de 8 avatares y personalización opcional: requiere ampliar el plan de PixelLab o usar otro proveedor antes de generar el resto.
- Cola de generación personalizada en el Worker con rate limit 1 por familia, caché por hash de personalización y aviso de espera de 5–10 minutos.

**Duración estimada:** 12 a 14 semanas con un desarrollador apoyado por IA, sujeta a la disponibilidad de claves y cuentas de proveedores.

---

## 11. Criterios de aceptación

### 11.1 Visual

- Las 10 zonas tienen fondo ilustrado y se ven coherentes entre sí.
- Ningún prop nuevo tapa un punto de interacción, texto o botón.
- `verify-layout`, `verify-contrast` y las capturas visuales pasan.
- El paquete total no supera 24 MB.
- El modo de movimiento reducido elimina animaciones ambientales.

### 11.2 Cuento

- Un librero abre el taller con audio.
- El niño puede crear un cuento de 5 páginas en menos de 30 segundos en modo plantilla.
- El protagonista coincide con el personaje del perfil.
- La mascota aparece en todas las páginas.
- El cuento se guarda y se relee sin internet.
- El adulto puede borrarlo con confirmación.
- La IA falla y el cuento sigue siendo utilizable con plantilla.

### 11.3 IA y seguridad

- No hay claves en el bundle ni en el almacenamiento del juego.
- El 100% de los cuentos de la muestra pasa el validador y la moderación.
- El rate limit y el presupuesto por familia funcionan.
- La cuota permite 1 cuento por día y bloquea el segundo con `429`; también bloquea el sexto de la semana.
- Si un proveedor de texto falla, la cadena pasa al siguiente; si todos fallan, se entrega una plantilla.
- Los prompts no incluyen nombres reales.
- El TTS se reutiliza desde caché en una segunda lectura.

### 11.4 Sincronización

- Crear código y enlazar un segundo dispositivo funciona.
- Perfiles, estrellas, intentos y cuentos aparecen en ambos.
- El servidor no puede leer el contenido (prueba con ciphertext).
- Un dispositivo offline sincroniza al volver la red.
- Rotar el código revoca el acceso anterior.

### 11.5 Calidad general

- Typecheck, pruebas, builds y E2E pasan.
- El recorrido infantil no usa voz del navegador en contenido grabado.
- La app funciona offline después de la primera carga.
- No hay errores de consola en el flujo completo.

---

## 12. Métricas

### 12.1 Producto

- Cuentos creados por perfil activo por semana.
- Porcentaje de cuentos que llegan a la última página.
- Relecturas por cuento.
- Uso del modo plantilla frente al modo IA.
- Familias con dos o más dispositivos enlazados.

### 12.2 Educación

- Actividades completadas después de leer un cuento.
- Avance de habilidades de lectura y comprensión.
- Tiempo de lectura por sesión.
- Preguntas de comprensión respondidas correctamente (P1).

### 12.3 Técnicas

- Carga inicial y peso transferido.
- p95 de generación de cuento y portada.
- Tasa de fallback a plantilla.
- Éxito de sincronización.
- Crash-free sessions.
- Costo por cuento y por familia.

### 12.4 Seguridad

- Salidas bloqueadas o reemplazadas por moderación.
- Incidentes de contenido reportados.
- Accesos no autorizados a sync.
- Claves expuestas: objetivo cero.

---

## 13. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La IA produce texto inseguro o incoherente | Alto | Selecciones cerradas, esquema, moderación, plantilla y revisión de muestra |
| La mascota generada no se parece al personaje | Alto | Composición determinista por defecto; portada con referencia y validación visual |
| La generación tarda demasiado | Medio | Banco de escenas, portada única, caché, timeout y plantilla |
| Costos de IA se disparan | Medio | Límite por familia, caché, proveedor económico y presupuesto mensual |
| El estilo de PixelLab choca con el gouache | Medio | Piloto acotado y criterios de adopción; se descarta si no pasa |
| El paquete crece demasiado | Medio | WebP, escenas reutilizadas, carga diferida y presupuesto medido |
| Conflictos de sync pierden datos | Alto | LWW con tombstones, append-only para intentos, respaldo JSON y pruebas de dos dispositivos |
| El código familiar se filtra | Alto | Alta entropía, cifrado, rotación, rate limit y revocación |
| El servidor cae | Medio | Modo local y plantillas; la app nunca queda inutilizable |
| La app no funciona en tabletas viejas | Medio | Presupuesto de memoria, pruebas en dispositivo real y degradación de efectos |
| Proveedor de IA cambia precios o límites | Medio | Adaptador de proveedor y respaldo; no acoplar el modelo al cliente |

---

## 14. Costos y límites

- **Infraestructura:** Cloudflare Workers + D1 + R2 dentro de las capas gratuitas actuales para el piloto; verificar límites vigentes antes de publicar.
- **Texto:** Gemini 4 Hydrogen como primario, con Gemini 3.8 Flash, Cloudflare Llama 4 Scout y Groq GPT-OSS 120B como respaldos; costo marginal por cuento muy bajo.
- **Imágenes:** las escenas se generan una vez en la Factory y se reutilizan; la portada es la única imagen por cuento. Presupuesto objetivo: menos de 0.10 USD por cuento.
- **Voz:** ElevenLabs con el plan actual; caché por hash y una sola generación por página.
- **Almacenamiento:** 50 MB por familia en el piloto; los medios se comprimen y las escenas no se duplican.
- **Control:** panel de costos en la Factory y contador por familia en el Worker.

Las cifras son objetivos de planificación, no precios garantizados; se ajustan con la factura real del primer mes.

---

## 15. Decisiones tomadas y pendientes

### Tomadas

1. **La IA corre en el servidor.** Ninguna clave en el cliente.
2. **El cuento usa un banco de escenas ilustradas con IA y una portada personalizada.** La mascota se compone de forma determinista en todas las páginas.
3. **Sin texto libre para el niño.** Selecciones cerradas y prompts curados.
4. **Plantillas offline como red de seguridad.**
5. **Sync por código familiar con cifrado de extremo a extremo.** Sin cuentas de menores.
6. **PixelLab es experimental y limitado a decoración.** Los fondos son Scenario/Gemini/Cloudflare.
7. **La v2.0 prioriza calidad sobre cantidad.** El catálogo masivo de minijuegos queda para después.
8. **Proveedor de texto:** Gemini 4 Hydrogen → Gemini 3.8 Flash → Cloudflare Llama 4 Scout → Groq GPT-OSS 120B, en ese orden.
9. **La portada con IA está activa desde el lanzamiento.** Se genera una vez por cuento con Cloudflare FLUX.2 dev y respaldos de Gemini, se cachea y se reutiliza; regenerarla queda como acción posterior (P2).
10. **Cuota de IA:** 1 cuento por día y 5 por semana por perfil, en calendario de `America/Mexico_City`; las plantillas offline no consumen cuota.

### Pendientes de confirmar antes de la Fase 4

- Si se quiere una ilustración única por página en modo “Estudio” desde el lanzamiento o como fase posterior.

---

## 16. Backlog posterior (P2)

Este backlog y el catálogo de expansión se detallan, con análisis de factibilidad y fases, en `docs/PRD-v3.0.md`.

- Ilustración única por página con IA y referencia del personaje.
- Preguntas de comprensión con voz y opciones ilustradas.
- Más temas y escenas; cuentos de temporada.
- Colecciones y álbum de descubrimientos.
- Cuentos compartidos dentro de la misma familia.
- Minijuegos del patio y del catálogo original, uno por uno y con el mismo estándar de calidad.
- Exportación de cuentos a PDF o imagen para imprimir.
- Sincronización con cuentas de adulto si el producto crece.

---

## 17. Definición de terminado

Una entrega se considera terminada cuando:

- Cumple los criterios de aceptación de su fase.
- Tiene pruebas unitarias, de integración y E2E del flujo nuevo.
- Pasa typecheck, pruebas, builds y verificación visual.
- Funciona offline en el flujo infantil.
- No expone claves ni datos personales.
- La documentación de la biblia visual y del pipeline de assets está actualizada.
- El costo por cuento está medido y dentro del presupuesto.
- Un adulto y un niño pudieron completar el flujo sin ayuda de texto.

---

## 18. Anexo: ejemplo de cuento

**Tema:** animales · **Aprendizaje:** letras · **Duración:** corta.

| Página | Texto | Escena |
|---|---|---|
| 1 | El protagonista llega al jardín y saluda a una mariposa. | jardín-flores |
| 2 | La mariposa busca la letra M entre las flores. | jardín-letras |
| 3 | El protagonista y su amigo encuentran una M en una hoja. | sendero-árboles |
| 4 | La mariposa vuela feliz y repite: “M de mariposa”. | fuente |
| 5 | Todos celebran y el protagonista sonríe. | atardecer |

El nombre real se sustituye solo en pantalla; el servidor nunca lo recibe.

---

**Fin del documento.**
