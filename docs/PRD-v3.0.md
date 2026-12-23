# PRD — Aventura Modelo 3.0

**Producto:** Aventura Modelo, videojuego educativo de exploración para kínder (4 a 6 años).
**Versión del documento:** 3.0.
**Fecha:** 8 de diciembre de 2026.
**Estado:** Propuesta para aprobación e inicio de implementación.
**Última actualización:** 22 de diciembre de 2026 (pantalla inicial ilustrada y galería de 50 diseños §4.10; control de tiempo de juego §4.9; decisión de espacio, nube y personalización §4.7 y Fase 10.5).
**Dependencia:** PRD 2.0 (`docs/PRD-v2.0.md`, fases 0–6 completadas) y el anexo de expansión educativa "aventura-modelo_v2" (58 minijuegos y 8 características generales).
**Alcance:** roadmap de la siguiente etapa: motor de minijuegos, paquetes de contenido, lenguaje y matemáticas ampliados, ciencia, naturaleza y comunidad, patio recreativo, colecciones y publicaciones.

---

## 1. Resumen ejecutivo

La versión 2.0 cumplió su promesa: calidad visual, biblioteca de cuentos con IA segura, sincronización familiar y el paquete de matemáticas visuales. Hoy el juego está publicado, verificado y con un reparto de personajes completo.

La v3.0 toma el catálogo propuesto en el anexo de expansión —58 minijuegos educativos y recreativos, ocho características generales y un motor adaptativo ampliado— y lo convierte en un roadmap ejecutable. El análisis concluye que **el catálogo es viable**, pero no de golpe:

1. **58 minijuegos no caben en el paquete actual.** El build ya pesa 23.55 MB de un presupuesto de 24 MB (audio 11.98 MB, cuentos 5.17 MB, fondos 1.85 MB, personajes 1.07 MB). La v3.0 introduce **paquetes de contenido descargables** con caché offline, para que el núcleo no crezca y cada área se instale a demanda.
2. **La mayoría del catálogo reutiliza lo que ya existe.** 22 de los 58 juegos se resuelven con los 15 tipos de pregunta actuales más contenido nuevo; 28 requieren un renderizador nuevo pero comparten el marco de actividades; solo 8 exigen una escena propia (principalmente el patio recreativo).
3. **El patio recreativo es la apuesta nueva de mayor valor.** Es la única zona que no depende de completar actividades educativas y equilibra la experiencia, tal como pidió el anexo.
4. **La producción de arte cambia de estrategia.** PixelLab quedó sin generaciones y Retro Diffusion exige saldo en USD; la v3.0 estandariza el pipeline de fondo magenta → recorte → hoja 768×528 con ImageGen local y, desde 2026-12-22, con ediciones de imagen de Pollinations sobre sprites propios. Con ese pipeline la **galería curada** creció de 8 a **50 avatares** (25 niñas y 25 niños) con uniforme institucional, disponible desde el personalizador, y la **pantalla inicial** estrenó una ilustración de la entrada de la escuela en azul institucional.

El resultado esperado: una versión 3.0 que duplica la variedad educativa, abre el juego libre en el patio y mantiene el paquete base bajo el presupuesto, con el mismo estándar de verificación que las fases anteriores.

---

## 2. Estado actual verificado (2026-12-08)

| Área | Estado |
|---|---|
| Mundo | 10 zonas: exterior, patio, piso 1, salones 2.º C, 2.º B, 3.º, 1.º de kínder, artes, huerto y English corner |
| Actividades | 15: lectura (letras, sonidos, imágenes), matemáticas (conteo, cantidad, comparación, patrones, figuras, sumas, restas, clasificación, medición) e inglés (colores, animales, objetos) |
| Tipos de pregunta | 15 renderizadores en `ActivityScene` (selección de letra, sonido inicial, palabra-imagen, conteo, cantidad, comparación, patrón, figura, suma, resta, clasificación, altura, color, animales, vocabulario) |
| Habilidades | 18 en `skills.ts`; estados `descubrir` / `practica` / `dominada`, puntaje de dominio y repaso espaciado (`nextReviewAt`) ya implementados |
| Personajes | 21 hojas PixelLab, reparto fijo completo (Mía, Gael, 19 NPC); Leo y Jesi robusta generados con ImageGen local |
| Avatares | Personalización completa activa: 6 peinados (incluido rizos), 7 colores de cabello, 2 prendas, 2 colores de ropa institucionales (azul y blanco), 3 partes de abajo, 4 tonos de piel y 5 accesorios con personaje procedural animado y reglas de uniforme; el diseño oficial de Niña y Niño (hojas PixelLab) se usa solo con el look intacto, hay retratos ImageGen para las tarjetas y una **galería de 50 diseños** (25 niñas y 25 niños) con hojas propias, pestañas y paginación en el personalizador |
| Cuentos | Taller de cuentos con plantillas, 55 recursos de historia offline, ilustraciones y narración con TTS del navegador |
| Sincronización | Código familiar, D1 + AES-GCM, respaldo/restauración JSON |
| Panel parental | PIN, perfiles, progreso por habilidad, actividad, ajustes y respaldo |
| PWA | Service worker v74, precarga de `offline-manifest.json`, navegación network-first, manifiesto `orientation: any`; el juego pide horizontal y el panel de adultos pide vertical |
| Verificación | 146 pruebas, typecheck, build, e2e, offline, layout, contraste, movimiento, audio e iconos en verde |
| Paquete | 23.55 MB: audio 11.98, cuentos 5.17, fondos 1.85, personajes 1.07, código 2.2, resto 1.3 |
| Navegación | Corrección entregada: la salida «Bajar al patio» del pasillo se marca con una escalera descendente (peldaños, hueco de planta baja y flecha); el marcador vive en el piso (depth 2) y el personaje camina por encima sin quedar tapado |

### 2.1 Restricciones vigentes

- **Presupuesto:** 24 MiB para el paquete base instalado. Tras ejecutar la Fase 10.5 (2026-12-18) el build pesaba **8.85 MiB**; con el control de tiempo (§4.9) quedó en 8.87 MiB, con los 17 audios faltantes (§4.10) en 9.09 MiB, con las 20 variantes nuevas de galería (§4.10, 2026-12-21) en 10.24 MiB, con los 20 diseños nuevos de Pollinations (§4.10, 2026-12-22) en 11.51 MiB y con el fondo ilustrado de la pantalla inicial (§4.10, 2026-12-22) está en **11.74 MiB** con **12.26 MiB** de margen (audio Opus 2.16 MiB, cuentos fuera a pack de 2.95 MiB, personajes 4.27 MiB, fondos 2.50 MiB, resto 2.76 MiB, avatares 0.05 MiB). El CI sigue bloqueando cualquier crecimiento por encima de 24 MiB.
- **Proveedores:** PixelLab sin generaciones disponibles (HTTP 402 inmediato), Retro Diffusion con `balance: 0` (créditos gratuitos solo web), Layer.ai con saldo `0.0` Creative Units (no genera) y Pollinations con saldo USD 0.288 tras los 20 diseños de galería y USD 0.233 tras las propuestas de portada (key en `.dev.vars`, nunca versionada). ImageGen local y Pollinations son los respaldos operativos; la galería actual es curada y estática.
- **Audio:** narración de cuentos por TTS del navegador es decisión final; no se producirán clips narrados de cuentos. Los diálogos y reacciones siguen siendo clips grabados.
- **Seguridad infantil:** sin cuentas de menores, sin chat, sin cámara ni micrófono, sin compras, sin publicidad y sin IA generativa en tiempo de ejecución del juego.
- **Plataformas:** web instalable (PWA) hoy; Android y Windows empaquetados siguen en el roadmap de distribución.

---

## 3. Análisis de factibilidad del catálogo propuesto

### 3.1 Resumen

De los 58 minijuegos del anexo:

| Veredicto | Cantidad | Significado |
|---|---|---|
| **Directo** | 22 | Reutiliza un tipo de pregunta existente con banco de contenido nuevo (días, no semanas) |
| **Adaptación** | 28 | Requiere un renderizador nuevo dentro del marco de actividades; comparte introducción, feedback, resultados y audio |
| **Escena nueva** | 8 | Requiere una escena propia fuera de `ActivityScene` (física, música, construcción o mundo abierto) |
| **Con revisión externa** | 7 de los anteriores | Contenido cultural, fauna regional o socioemocional que exige validación pedagógica antes de publicar (cruza con los otros veredictos) |

**Recorte vigente (2026-12-15):** de los 38 juegos propuestos para las categorías pendientes (CI 7, NS 7, HC 6, PT 18) se conservan los **16 más importantes** y se retiran 22. Ciencia y exploración queda con 4 (CI-01, CI-03, CI-04, CI-07), Ética, Naturaleza y Sociedades con 3 (NS-01, NS-04, NS-05), De lo Humano y lo Comunitario con 3 (HC-01, HC-05, HC-06) y el Patio recreativo con 6 (PT-01, PT-03, PT-04, PT-06, PT-07, PT-16). El detalle y los criterios están en la «Decisión» al final de la Fase 9 y en las notas de §3.4–§3.7.

### 3.2 Lenguajes (LM)

| ID | Juego | Base reutilizable | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| LM-01 | Detective de sonidos | `initial-sound` + banco de palabras y pistas | Directo | S | 8 |
| LM-02 | Fábrica de sílabas | Nuevo renderizador de sílabas arrastrables | Adaptación | M | 8 |
| LM-03 | Construye la palabra | Nuevo renderizador de letras + palabra objetivo | Adaptación | M | 8 |
| LM-04 | Ordena la historia | Nuevo renderizador de secuencia con escenas del taller | Adaptación | M | 8 |
| LM-05 | Mensaje misterioso | Sistema de diálogo + elección de acción | Adaptación | S | 8 |
| LM-06 | Biblioteca de palabras | `image-word` + categorías y banco ampliado | Directo | S | 8 |
| LM-07 | Escritor de mensajes | Plantillas del taller de cuentos + sellos y letras | Adaptación | M | 8 |
| LM-08 | ¿Qué quiso decir? | Reutiliza LM-05 con instrucciones espaciales | Directo | S | 8 |
| LM-09 | Cuentacuentos | Taller de cuentos ya existente; solo se conecta como estación | Directo | S | 8 |
| LM-10 | Palabras que riman | Nuevo renderizador de parejas con audio | Adaptación | M | 8 |

Notas: LM-02 y LM-03 necesitan banco silábico y de imágenes curado por nivel; LM-04 reutiliza las 55 escenas de historia ya ilustradas; LM-09 no genera texto nuevo, usa plantillas deterministas.

### 3.3 Matemáticas (MT)

| ID | Juego | Base reutilizable | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| MT-01 | Mercado de la escuela | Nuevo renderizador de tienda (contar y entregar) | Adaptación | M | 9 |
| MT-02 | Constructor de números | `number-quantity` + número-símbolo | Directo | S | 9 |
| MT-03 | Sumas en movimiento | `mate-sumas` existente; variante animada | Directo | S | 9 |
| MT-04 | Restas en movimiento | `mate-restas` existente | Directo | S | 9 |
| MT-05 | Detective de patrones | `mate-patrones` existente; más reglas (AAB, ABC) | Directo | S | 9 |
| MT-06 | Figuras en construcción | `find-shape` + composición de figuras | Adaptación | M | 9 |
| MT-07 | Medimos el mundo | `compare-height` + peso y capacidad simulados | Adaptación | M | 9 |
| MT-08 | Mapa matemático | Nuevo renderizador de recorridos con flechas | Adaptación | M | 9 |
| MT-09 | Fábrica de clasificaciones | `classify-odd` + canastas por criterio | Adaptación | M | 9 |
| MT-10 | Reloj de actividades | Nuevo renderizador de secuencia temporal | Adaptación | S | 9 |

Notas: el mercado no introduce dinero real; usa trueques y cantidades. MT-07 evita instrumentos de medición convencionales en esta fase.

### 3.4 Ciencia y exploración (CI)

| ID | Juego | Base reutilizable | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| CI-01 | Laboratorio de colores | Simulación simple de mezcla con predicción | Adaptación | M | 9 |
| CI-03 | Flota o se hunde | Simulación de predicción y resultado | Adaptación | M | 9 |
| CI-04 | El clima de hoy | Clasificación + vestir personaje | Adaptación | M | 9 |
| CI-07 | Cadena de la naturaleza | Parejas de animales y hábitats | Directo | S | 9 |

Recorte (2026-12-15): quedan CI-01, CI-03, CI-04 y CI-07. Se retiran CI-02 «¿Qué material es?» (clasificación de materiales, se solapa con `mate-clasificar`), CI-05 «Pequeños investigadores» (su marco de predicción ya lo cubre CI-03) y CI-06 «Construye una máquina» (constructor pesado que se solapa con la construcción del patio).

Notas: todas las simulaciones son lúdicas y no representan experimentos peligrosos; usan la voz del navegador (sin clips nuevos) y sus opciones se muestran con emoji y texto.

### 3.5 Ética, Naturaleza y Sociedades (NS)

| ID | Juego | Base reutilizable | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| NS-01 | Guardianes del jardín | Clasificación de residuos + riego simulado | Adaptación | M | 11 |
| NS-04 | Mi comunidad | Asociación de oficios y lugares | Directo | S | 11 |
| NS-05 | Todos somos diferentes | Diálogo con elecciones respetuosas | Directo | S | 11 |

Recorte (2026-12-15): quedan NS-01, NS-04 y NS-05. Se retiran NS-02 «Animales regionales», NS-03 «Exploradores de Yucatán» y NS-07 «Historia de mi comunidad» (fauna, cultura maya e historia local: exigían revisión cultural externa y arte nuevo; la fauna ya está en CI-07) y NS-06 «La ciudad limpia» (se solapa con NS-01).

Revisión: NS-05 conserva una revisión pedagógica ligera del lenguaje; ya no quedan juegos con fauna o historia local pendientes de validación externa.

### 3.6 De lo Humano y lo Comunitario (HC)

| ID | Juego | Base reutilizable | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| HC-01 | Mapa de las emociones | Asociación situación-emoción con caras | Adaptación | M | 11 |
| HC-05 | Cuido de mí | Secuencia de rutinas (reutiliza el display `routine` de MT-10) | Directo | S | 11 |
| HC-06 | Aprendo a pedir ayuda | Diálogo con elecciones seguras | Directo | S | 11 |

Recorte (2026-12-15): quedan HC-01, HC-05 y HC-06. Se retiran HC-02 «¿Qué harías?» (se solapa con HC-06), HC-03 «Trabajamos juntos» (cooperación por turnos: depende de la característica 7.1 y se posterga) y HC-04 «Mi cuerpo en movimiento» (las posturas y el movimiento quedan en el patio).

Revisión externa obligatoria: HC-05 y HC-06 (lenguaje claro, no alarmista, apropiado para la edad).

### 3.7 Patio recreativo (PT)

| ID | Juego | Naturaleza técnica | Veredicto | Esfuerzo | Fase |
|---|---|---|---|---|---|
| PT-01 | Carrera de obstáculos | Escena con física arcade y circuito | Escena nueva | L | 10 |
| PT-03 | La pelota viajera | Lanzamiento con apuntado simple | Escena nueva | M–L | 10 |
| PT-04 | Rayuela mágica | Rejilla + saltos por turno | Escena nueva | M | 10 |
| PT-06 | El escondite | Objetos ocultos en zonas (exploración) | Adaptación | M | 10 |
| PT-07 | Burbujas mágicas | Generador y reventado sin fracaso | Escena nueva | S–M | 10 |
| PT-16 | La torre más alta | Apilado con física o reglas | Escena nueva | M | 10 |

Recorte (2026-12-15): quedan PT-01, PT-03, PT-04, PT-06, PT-07 y PT-16 (6 juegos, uno por estación). Se retiran PT-02 «Carrera de relevos», PT-05 «Baile de colores», PT-08 «Construye tu castillo», PT-09 «Búsqueda del tesoro» (se solapa con PT-06), PT-10 «Estatuas», PT-11 «Circuito de bicicletas», PT-12 «Jardineros por diversión», PT-13 «Música en el patio», PT-14 «Escenario de talentos», PT-15 «Juego de persecución», PT-17 «Carrera de animales» y PT-18 «El mundo de arena».

La fase 10 entrega **6 juegos** en estaciones del patio (movimiento, pelotas, tradicionales, exploración, burbujas y construcción); empieza por PT-07 «Burbujas mágicas» como piloto de la escena recreativa procedural (sin assets nuevos) y sigue con PT-01, PT-03, PT-04, PT-16 y PT-06.

### 3.8 Características generales

| Característica | Veredicto | Esfuerzo | Notas |
|---|---|---|---|
| 7.1 Actividades de dos jugadores | Viable con turnos alternos primero; luego dos punteros | M–L | Sin comparar hermanos; cooperación, no competencia |
| 7.2 Sistema de colección | Viable; extiende `playerInventory` existente | M | Categorías con datos, no solo estrellas |
| 7.3 Álbum de descubrimientos | Viable; requiere fichas ilustradas y audio | M–L | Comparte ficha con el banco de palabras y fauna |
| 7.4 Diario de aventuras | Viable; el diario actual se amplía | M | Reutiliza datos de misiones, zonas y cuentos |
| 7.5 Personalización ampliada | Galería de 50 avatares (25 niñas y 25 niños) con reglas de uniforme, pestañas y paginación; incluye `gal-rizos`/`gal-crespo` y 20 diseños nuevos de Pollinations (2026-12-22); peinado `rizos` también procedural; conjuntos pendientes | L | Los conjuntos de ropa siguen supeditados a proveedor con saldo. Plan 2026-12-18 (§4.7): pack curado de avatares, más opciones procedurales y generación opt-in por familia |
| 7.6 Mascota o compañero | Viable; sprite que sigue al jugador | M | Sin necesidades ni castigos por ausencia |
| 7.7 Fotografía ficticia | Viable; captura de escena con `RenderTexture` | S–M | Galería local en IndexedDB; nunca cámara real |
| 7.8 Editor de dibujos | Viable; lienzo con paleta y guardado local | M–L | Reutilizable por PT-12 y PT-18 |
| Audio contextual y música | Viable pero caro en peso | M–L | Requiere decidir formato comprimido y presupuesto de packs |
| Recomendaciones y repaso | Ya existe la base (`nextReviewAt`, dominio); falta el recomendador | M | Determinista y explicable |
| Panel parental 2.0 | Viable; secciones nuevas sobre datos existentes | M | Sin diagnósticos ni calificaciones |
| Asset Factory 2.0 | Viable por lotes; el pipeline local ya funciona | M–L | Consolidar ImageGen + validación + licencias |

### 3.9 Qué no se hará

- IA de lenguaje en tiempo de ejecución del juego (los cuentos siguen con plantillas + proxy seguro).
- Chat, cuentas de menores, multijugador en red, compras, publicidad, cámara o micrófono.
- Temporizadores coercitivos, vidas, eliminación permanente o comparación entre hermanos.
- Narración grabada de cuentos: se mantiene el TTS del navegador.
- Los 58 juegos en una sola entrega; el catálogo se publica por paquetes.

---

## 4. Decisiones de arquitectura 3.0

### 4.1 Paquetes de contenido descargables

El paquete base conserva: mundo, 16 actividades actuales (incluye el piloto LM-06), reparto, cuentos y audio de instrucciones. El contenido nuevo viaja en packs:

```text
apps/game/public/packs/
  lenguaje-2/        (banco de palabras, sílabas, rimas, escenas)
  mate-2/            (mercado, mapa, reloj, figuras compuestas)
  ciencia/           (laboratorio, materiales, clima, predicción)
  mundo-vivo/        (fauna, comunidad, emociones, álbum)
  patio/             (circuitos, pelota, rayuela, burbujas, construcción)
```

Cada pack incluye `pack.json` (versión, peso, hash, recursos, audio, licencias) y sus assets. El `ServiceWorker` los guarda al descargarse y los sirve offline; el panel de adultos muestra el estado de cada pack y permite descargarlo o actualizarlo. El paquete base no supera los 24 MB.

### 4.2 Framework de minijuegos

Contrato único inspirado en el anexo, adaptado a lo que ya existe:

```typescript
interface MinigameDefinition {
  id: string;
  title: string;
  category: 'educational' | 'recreational';
  area: Area | 'recreacion';
  skills: string[];
  renderer: QuestionKind | 'scene';
  sceneKey?: string;
  pack?: string;
  levels: 1 | 2 | 3 | 4;
  assets: string[];
  audio: string[];
}
```

- Los minijuegos educativos se resuelven como tipos de pregunta dentro de `ActivityScene` (introducción, instrucción sonora opcional, ronda, feedback, salida y resultados ya existen).
- Los recreativos usan escenas propias registradas en el catálogo, con salida simple y sin condición de fracaso.
- Cada sesión guarda resultado por habilidad (`SkillEvidence`) con el mismo motor actual.

### 4.3 Progresión 2.0

El estado actual tiene tres estados. La v3.0 adopta cinco (no explorada, introducida, en práctica, en consolidación, dominada) **mapeando los datos existentes** sin perder progreso:

| Actual | Nuevo |
|---|---|
| `descubrir` | no explorada / introducida según intentos |
| `practica` | en práctica / en consolidación según dominio y variedad |
| `dominada` | dominada |

El criterio de dominio exige evidencias en actividades distintas y en sesiones diferentes, como pide el anexo; repetir la misma pregunta no domina.

### 4.4 Persistencia nueva (Dexie)

- `minigameSessions` (jugador, minijuego, inicio, fin, resultado, configuración).
- `discoveries` (tipo, referencia, fecha).
- `collectionItems` sobre `playerInventory`.
- `creations` (dibujos, fotos ficticias, castillos) con blob local.
- `packState` (packs descargados, versión, tamaño).

### 4.5 Audio y peso

- Instrucciones nuevas: clips cortos grabados solo para lo esencial; el resto usa el respaldo de voz del navegador ya existente.
- Música del patio: piezas cortas y en bucle, en formato comprimido; presupuesto por pack.
- Se evaluará comprimir el audio de voz actual (WAV) a un formato con soporte en Chromium y Firefox; si la calidad o compatibilidad falla, se mantiene WAV y se recorta el alcance. Decisión 2026-12-18 (§4.7): es la primera palanca de espacio (184 WAV de 16 kHz mono, 11.98 MiB → ~1.2–2.4 MiB en Opus), con prueba de calidad y respaldo AAC/M4A si iOS lo requiere.
- Nunca se precargan packs no usados en la primera visita.

### 4.6 Arte

- Reparto fijo cerrado; nuevas poses o animales usan el pipeline ImageGen → magenta → bloque → hoja, con revisión visual 2.5×.
- Galería de 50 avatares (25 niñas y 25 niños; §4.10): 8 iniciales con ImageGen, `gal-rizos` y `gal-crespo` con PixelLab (2026-12-18), 20 variantes conformes con `scripts/generate-gallery-variants.mjs` y 20 diseños nuevos con Pollinations (2026-12-22). Los 8 iniciales usaron ImageGen y pipeline estándar; `gal-rizos` (niña de piel bronce, rizos negros, blusa blanca y falda azul) y `gal-crespo` (niño de piel bronce, rizos castaños, playera blanca y short azul) se generaron con PixelLab `create-image-pixflux` (128×128, una generación cada uno) y se normalizaron con `scripts/pixellab-sheets.mjs` a hojas 768×528. Cada diseño es un look completo con uniforme institucional, se elige desde el botón «Galería» del personalizador y usa su propia hoja. Son estáticos (sin caminata propia): al cambiar cualquier opción se vuelve al personaje procedural. El peinado `rizos` también se añadió al personalizador procedural (6 peinados) y a `HairStyleSchema`. La ropa sigue siendo la del uniforme institucional: blusa o playera en azul o blanco, y falda, short o pantalón azul. Los conjuntos de ropa adicionales siguen supeditados a un proveedor con saldo. La pantalla de inicio ya no muestra la mascota flotante de Mía; el personaje aparece solo dentro del flujo de perfiles y del mundo.
- **Generación de imágenes desde el agente:** el pipeline de ImageGen local también puede ejecutarse con la herramienta de generación de imágenes del agente (`generate_image`). El flujo es el mismo: pedir la ilustración sobre fondo magenta plano, guardar la fuente en `.art-source/<área>/` (no versionada) y procesarla con los scripts del proyecto (`scripts/prepare-imagegen-sprites.mjs` para hojas de personajes o `scripts/prepare-english-icons.mjs` y equivalentes por área) para publicar WebP con transparencia; después se valida el peso con `verify:budget` y la apariencia con revisión visual. Estado (2026-12-17): la herramienta está disponible en el agente, pero el proveedor configurado respondió con saldo vacío al intentar generar una nueva fuente; hasta recargar saldo o recibir fuentes externas, el arte nuevo del patio se mantiene procedural y sin bitmaps.
- Cada pack declara sus recursos y licencias en `pack.json`.

### 4.7 Espacio, nube y personalización para nuevas familias (decisión 2026-12-18)

Esta sección nace al cerrar la Fase 10 con el paquete base en **23.96 MiB / 24 MiB (0.04 MiB libres)** y ante la próxima presentación del juego a otras familias, que necesitarán personalización más allá de la galería actual de 8 diseños.

#### 4.7.1 Diagnóstico de espacio del paquete base

*(Fotografía previa a la ejecución de la Fase 10.5, 2026-12-17; resultado final en el avance de la Fase 10.5: base 8.85 MiB.)*

| Categoría | Peso actual | Qué contiene | Palanca propuesta | Ahorro estimado en base |
|---|---:|---|---|---:|
| Audio | 11.98 MiB | 184 clips WAV mono 16 kHz/16 bits (~6.5 min en total) | Convertir voz a Opus (WebM/Ogg) 24–48 kbps mono; música/ambiente a Opus ~96 kbps; conservar WAV solo si una plataforma lo exige | **9.6–10.8 MiB** |
| Cuentos | 5.17 MiB | 55 WebP de escenas + report | Sacar a pack descargable `cuentos` (o carga por cuento) y dejar en base solo portada/miniaturas; alternativa: re-codificar a ≤768 px y calidad ~70 | **4.7–5.17 MiB** en base (o ~2–2.5 MiB re-codificando) |
| Fondos | 2.27 MiB | 12 WebP; casos outliers `huerto.webp` 673 KB y `cancha.webp` 409 KB | Re-codificar outliers y limitar ancho; o dejar de precargar todas las zonas y cachear en runtime solo la activa (ya se carga una a la vez) | **0.8–1.2 MiB** recomprimiendo; **~2.2 MiB** fuera del precache |
| Personajes | 1.77 MiB | 32 hojas PNG 768×528 (6×3), incluye 8 de galería | Precargar solo jugador y reparto de la zona activa (caché runtime) o pasar a pack `reparto`; opcional WebP/paleta PNG | **1.3–1.4 MiB** fuera del precache (u **0.4–0.8 MiB** recomprimiendo) |
| Avatares | 0.05 MiB | Retratos `nina.png`/`nino.png` | Se queda en base; las 8 hojas `gal-*.png` (~0.52 MiB) viven en Personajes y se moverían al pack `avatares` | 0 (mover galería a pack) |
| Resto | 2.72 MiB | Phaser 1.39, pwa 0.52, juego 0.22, vendor 0.09, parent 0.07, manifiestos, iconos, fuentes | Mantener en base; ya está troceado. Optimizar Phaser o dividir más es bajo retorno y alto riesgo | ~0 (bajo retorno) |

**Conclusión de espacio:** el problema no exige una base de datos externa; es un problema de formato y de qué se precarga. Solo con comprimir el audio (sin tocar contenido) el base bajaría a **~13–14 MiB**; sumando el pack de cuentos y la carga por zona/pack del arte de mundo, el base puede quedar en **~6–9 MiB** (margen de 15–18 MiB para crecer con seguridad). El total instalado con packs seguiría dentro de la meta de ~40 MB y la primera carga se vuelve mucho más ligera para familias nuevas.

Orden recomendado (P0 antes de seguir metiendo contenido en base):
1. **Audio Opus** con script de conversión por lotes, actualización de `assets/manifest.json`, respaldo de voz y pruebas de audio/offline en Chromium y Firefox (y verificación en iOS; si falla, pista AAC/M4A alternativa).
2. **Pack `cuentos`** (tope 3.5 MiB; los 55 WebP caben re-codificados o se divide por tandas) con descarga desde Ajustes/panel y caché del SW; el taller conserva portadas en base.
3. **Carga de arte por zona**: quitar fondos y hojas de reparto no usadas del `offline-manifest` y cachearlas al entrar a la zona (o llevarlas a pack), manteniendo offline lo ya visitado.
4. **Recompresión de outliers** (huerto/cancha y hojas grandes) y luego **pack `avatares`**.
5. No meter contenido nuevo de Fase 11 al base hasta completar P0; los juegos NS/HC nuevos van a pack `mundo-vivo` o a un pack temático con su propio tope.

#### 4.7.2 ¿Conviene usar Neon para guardar algo?

Estado actual de la arquitectura: la PWA vive en Cloudflare Pages; el Worker `aventura-api` usa **D1** (`families`, `devices`, `sync_records` cifrados con AES-GCM del lado del cliente) y tiene el binding **R2** (`MEDIA`) ya declarado en comentario para medios cifrados. Hoy **no hay Neon** en el proyecto.

- **Para assets del juego (audio, cuentos, fondos, personajes, packs): no conviene Neon.** Postgres/Neon no es una CDN; guardar binarios en filas/TOAST no reduce la descarga inicial (el cliente tendría que bajarlos igual), añade latencia y egress, complica el service worker y la caché offline, y pierde el versionado estático por hash/URL que ya usa el pipeline de packs. El ahorro de espacio se logra sacando contenido del precache o comprimiéndolo, no cambiando dónde vive el servidor.
- **Dónde sí podría aportar Neon (opcional, no bloqueante):** datos estructurados y relacionales si la plataforma crece a varias familias/instituciones: catálogo remoto de packs y versiones, panel administrativo multi-institución, analítica agregada anónima, cola/registro de generaciones de avatares, consentimientos y auditoría. Si se adopta, debe hacerse desde el Worker (driver HTTP de Neon o Hyperdrive) y con una sola fuente de verdad (no duplicar D1 y Neon sin plan de migración). Para el lanzamiento actual D1 + R2 + archivos estáticos es suficiente.
- **Recomendación de almacenamiento:**
  - **Assets curados y packs:** archivos estáticos inmutables con hash en Cloudflare Pages/R2; `pack.json` con versión, peso, hash y licencias; el SW los cachea tras descarga. El catálogo remoto (si existe) puede vivir en D1 o Neon, pero el binario nunca.
  - **Medios generados por familia** (retratos/avatares IA, portadas de cuentos, fotos ficticias): binarios comprimidos WebP/AVIF pequeños (~5–25 KB) en **R2** (binding `MEDIA`) o almacenamiento de objetos equivalente, con clave aleatoria no adivinable y acceso mediado por token familiar; metadatos e índice en D1/Neon. Alternativa de máxima privacidad: el blob se queda en IndexedDB local y solo se sincroniza cifrado a R2 si la familia lo activa.
  - **Perfiles y sincronización:** guardar solo referencias (`assetId`, versión, hash), nunca base64 grande. El campo `mascotImage` actual acepta data URLs PNG de hasta **1.5 MB** (cerca del límite de 2 MB por registro cifrado de sync y del respaldo JSON): debe migrarse a WebP ≤256 px (~5–15 KB) o a blob en R2/IndexedDB antes de abrir a muchas familias; esto también reduce el tamaño de D1, respaldos y tiempos de sincronización.

#### 4.7.3 Personalización para nuevas familias

Estado actual verificado:
- Hay perfiles múltiples por dispositivo (IndexedDB), pero la personalización del jugador se limita a: 2 diseños oficiales (`mia`/`gael`) solo con look intacto; un personaje **procedural animado** (6 peinados —incluido `rizos` desde 2026-12-18—, 7 colores de cabello, 2 prendas, 2 colores de uniforme, 3 partes de abajo, 4 tonos de piel, 5 accesorios) dibujado por código; una **galería de 50 diseños estáticos** (`gal-*.png`, ~60–75 KB cada uno, 25 niñas y 25 niños; los 20 últimos generados con Pollinations el 2026-12-22) que no tienen caminata propia; y un botón «Avatar con IA» que llama a `/v1/mascot/generate` (PixelLab) y guarda un PNG base64 en `mascotImage` solo para cuentos.
- Brecha para otras familias: no hay un avatar único por niño que se parezca más a él/ella con el acabado ilustrado actual; la galería es compartida y estática; el generador con IA depende de PixelLab (sin saldo) y no sirve como sprite animado del mundo; además el PNG base64 infla el perfil.

Opciones evaluadas:

| Opción | Cómo funciona | Pros | Contras | Veredicto |
|---|---|---|---|---|
| **A. Galería curada en pack `avatares`** | Generar 16–24 looks completos con ImageGen local (fondo magenta → scripts → hoja 768×528), revisar y publicar como pack descargable (tope 3.5 MB; ~1.1–1.6 MiB de hojas) | Estilo controlado y revisado; sin IA en runtime; sin datos de menores; offline por familia; cabe en un pack; rápido de publicar | Estáticos como los actuales y set finito (se cubre con más variedad y opciones procedurales) | **Recomendada para la salida a otras familias** |
| **B. Generación personalizada opt-in** | Desde el panel de adultos (PIN + código familiar) se eligen opciones (sin fotos reales) y el Worker pide una ilustración a ImageGen/PixelLab con prompt curado; se guarda WebP en R2/IndexedDB y solo la referencia en el perfil; cuota por familia y revisión de seguridad | Avatar único con el estilo del juego; sirve para retrato/cuentos y, si el proveedor da rotaciones, para sprite del mundo | Requiere saldo/créditos del proveedor, cola, moderación y pruebas; más costo y complejidad; no debe bloquear el lanzamiento | **Fase posterior, opt-in y con fallback procedural** |
| **C. Ampliar el personalizador procedural** | Más peinados/texturas (rizado, afro, trenzas), accesorios y prendas dibujadas por canvas; combinar con la galería | Cero peso de assets, infinitas combinaciones, animado 3 direcciones, offline total | Acabado más simple que una hoja ilustrada; el código crece poco a poco | **Complemento inmediato de bajo costo** |

Proveedores de arte para avatares:
- **ImageGen local** (herramienta `generate_image` del agente u otro modelo/proveedor con saldo): sirve para fuentes estáticas con fondo magenta y el pipeline existente (`prepare-imagegen-sprites.mjs` / `prepare-*.mjs`); la herramienta está disponible pero el proveedor configurado respondió saldo vacío el 2026-12-17. Se puede usar otro modelo de imagen o recargar saldo; el resultado se revisa y se hornea en hojas/WebP, sin IA en runtime.
- **PixelLab:** es el único que da rotaciones/caminata coherentes (hojas 6×3); cuesta ~3 generaciones por hoja y sigue sin saldo/créditos. Úsalo solo si se quiere animar un look estrella o la generación opt-in del mundo; no es requisito para el pack curado.
- **Retro Diffusion:** sesgado a pixel art y con `balance: 0` en USD; no encaja con el estilo gouache/cartoon actual; solo respaldo.

Recomendación híbrida (2026-12-18):
1. **Ya, sin proveedor:** ampliar el personalizador procedural con opciones de bajo peso (texturas de cabello y accesorios) y añadir el acceso al pack `avatares` desde Ajustes/panel.
2. **Pack `avatares`:** 16–24 diseños curados con diversidad de tonos de piel, texturas de cabello y accesorios; generar las fuentes con ImageGen (u otro modelo de imagen con saldo) y procesarlas con el pipeline existente; licencias en `pack.json`; si más adelante hay créditos PixelLab, animar solo los diseños más pedidos.
3. **Estudio opt-in:** mejorar el flujo «Avatar con IA» existente para que sea seguro y barato: solo opciones (nunca fotos/cámara), PIN parental, cuota por familia, WebP ≤256 px en R2/IndexedDB con referencia en el perfil, caché offline y fallback al procedural si no hay saldo o red. Empezar por retrato/cuentos; el sprite animado del mundo queda para cuando el proveedor entregue rotaciones consistentes.
4. **Privacidad y seguridad:** sin cuentas de menores, sin nombres reales en prompts, sin URLs públicas enumerables, borrado desde el panel y revisión visual antes de publicar cualquier lote.

### 4.8 Distribución del patio recreativo (decisión 2026-12-18)

Al cerrar PT-06 el patio acumulaba **7 marcadores de juego** (Jardín Matemático + 6 juegos recreativos) más NPCs, puertas y el letrero en un mapa de 28×17; las etiquetas de Carrera, Pelota, Rayuela, Torre, Burbujas y Escondite se amontonaban en el centro y competían con el jugador y los NPCs. Nueva estrategia aplicada: **dos rincones temáticos con selector**, sin quitar ningún juego ni depender de actividades educativas.

- **Rincón de movimiento** (`patio-move`, 11.2, 11.8; icono `run`): abre un selector con **Carrera de obstáculos**, **La pelota viajera** y **Rayuela mágica**.
- **Rincón de juegos tranquilos** (`patio-quiet`, 18.8, 12.4; icono `toy`): abre un selector con **La torre más alta**, **Burbujas mágicas** y **El escondite**.
- El **Jardín Matemático** (6.5, 11.5) se conserva igual; el patio queda con **3 marcadores** claramente separados (matemáticas, movimiento y juegos tranquilos).
- El selector es el `Modal` existente: título del rincón, tres botones con icono y nombre (el layout del modal se ajustó para que 3 botones quepan dentro del panel), cierre con la X/fondo/Escape; al elegir un juego de escena se pausa el mundo y se lanza como antes, y «El escondite» inicia la búsqueda en el mundo sin cambiar de escena. `MapPoint.gameIds?: string[]` y `PATIO_GAME_BY_ID` alimentan los rincones; los seis puntos individuales antiguos (`patio-burbujas`, `patio-race`, `patio-ball`, `patio-hopscotch`, `patio-tower`, `patio-hide`) se retiraron y los tests verifican que cada `PATIO_GAME` pertenece exactamente a un rincón caminable. Si en el futuro crece el catálogo, se añade un tercer rincón o se pasa a un submapa del patio.

**Lector de cuentos en móvil (corrección 2026-12-18):** el lector es DOM y no estaba adaptado al teléfono. En vertical el aviso `#rotate-hint` (z-index 20) tapaba todo el overlay; en horizontal (844×390) la ilustración quedaba en ~144 px y el personaje generado en ~48 px. Correcciones: `.story-dom` usa `100dvh` y `overflow:hidden`; `.story-overlay` respeta `env(safe-area-inset-*)`; mientras el overlay está abierto se añade `body.story-open` para ocultar `#rotate-hint` y el lector funciona también en vertical (al cerrarlo vuelve el aviso si sigue en vertical); media query `max-height: 520px` compacta barras/nav/texto y da prioridad a la ilustración (~190 px de alto y personaje ≥76 px en 844×390, ~193 px en 667×375), con texto de 15–18 px y botones de 42 px; en portrait la portada baja el bloque de título para no tapar al personaje. Verificado con cuento generado real en 844×390, 667×375 y 390×844: imagen y personaje cargados, botón «Siguiente» dentro del viewport, sin overflow horizontal, cambio de página y retorno del aviso al cerrar (`.verify-cuentos-movil/`).

**Nuevos cambios de distribución/lector (2026-12-18):** sonda `.verify-rincones/` confirma que los 2 rincones abren los 6 juegos (Carrera, Pelota, Rayuela, Torre, Burbujas y Escondite) y que el Escondite inicia/cierra desde el selector; las sondas antiguas de cada juego se adaptaron al flujo de rincón; el modal compartido coloca hasta 3 acciones dentro del panel; SW v67.

### 4.9 Control de tiempo de juego para padres (decisión 2026-12-18)

**Necesidad:** las familias piden controlar cuánto tiempo juega el niño sin depender de la supervisión constante. Se añade un **límite de tiempo configurable solo desde el panel de adultos (protegido por PIN)**, con un contador que empieza al pulsar «Jugar» y bloquea el juego al agotarse.

**Viabilidad (sí, sin backend ni assets nuevos):** el juego ya es local-first y el panel de adultos comparte origen, IndexedDB y `localStorage` con el juego. El límite se guarda como ajuste global (`Settings.playLimitMinutes`: `null` = sin límite, o entero de 1 a 240 minutos; migración tolerante con `default(null)`), y el estado del contador vive en `localStorage` (`aventura-modelo-play-limit`) para que el juego y el panel se sincronicen por eventos `storage` y sondeo ligero aunque estén en pestañas distintas. No requiere red, cuenta ni cambios en el paquete base.

**Experiencia del panel de adultos (nueva pestaña «Tiempo»):**
- Presets **5, 10, 30 min** y **Personalizado** (campo numérico 1-240 con validación y aviso si está fuera de rango); botón **Quitar límite (sin bloqueo)**.
- Cambiar el límite o pulsar **Reiniciar contador** reinicia el tiempo al máximo, quita el bloqueo y avisa del resultado; si el juego está abierto en otra pestaña, se desbloquea y reanuda sin recargar.
- El panel muestra un **contador en vivo** (`m:ss`) con estado: sin límite, listo para empezar, tiempo restante, o «Tiempo agotado / bloqueado». También explica que el contador solo corre con el juego visible, que el límite aplica a todos los perfiles del dispositivo y que se reinicia desde el panel.
- Restaurar un respaldo que cambie el límite reinicia el contador; borrar todos los datos elimina el límite y el estado guardado.

**Comportamiento para el niño:**
- El contador **no corre en la pantalla de título**; empieza (o se reanuda) al pulsar **«Jugar»**. Si el niño recarga la página, el tiempo restante se conserva y el bloqueo sobrevive a la recarga (la capa de bloqueo aparece desde el arranque y «Jugar» no avanza).
- Solo cuenta tiempo con la pestaña del juego **visible y activa** (se pausa al cambiar de pestaña, minimizar o abrir el panel); se persiste cada ~0.9 s, al ocultar y al cerrar.
- Al quedar **1 minuto** aparece un aviso DOM discreto y no bloqueante («Queda 1 minuto de juego…»); a los 30 s cambia a «Queda poco tiempo de juego».
- Al llegar a **0** se cancela voz/música, se muestra una tarjeta amigable a pantalla completa («Tiempo de juego terminado», con icono de reloj, copy claro y botón **Abrir panel de adultos**), se marca `#app` como `inert`/`aria-hidden` y se duerme el bucle de Phaser (`loop.sleep()`), de modo que el juego queda realmente congelado y bloqueado; el overlay se adapta a móvil horizontal (844×390) y respeta safe areas.
- El desbloqueo solo ocurre al reiniciar/cambiar el límite desde el panel con PIN: si la sesión estaba activa el juego vuelve a correr; si se recargó estando bloqueado, vuelve al título y el contador arranca al pulsar «Jugar».

**Implementación:** `playLimitState.ts` (funciones puras: normalizar, crear, descontar, sincronizar, parsear/sanear, formatear, persistir) con pruebas unitarias; `playLimit.ts` (controlador: temporizador, pausa por visibilidad, aviso, overlay, `inert`, sueño/despertar de Phaser, sincronización entre pestañas, `debugSkip` solo para sondas de desarrollo); `TitleScene`/`main.ts` (arranque y `beginSession` al pulsar Jugar); `App.tsx` + `parent.css` (pestaña Tiempo y manejo de respaldo/borrado); `styles.css` (aviso y tarjeta de bloqueo); `packages/shared-types` (`SettingsSchema`/`DEFAULT_SETTINGS` y test). Sin assets nuevos; icono `clock.svg` reutilizado.

**Límites conocidos y siguientes mejoras:** es un control parental de confianza en el propio dispositivo, no a prueba de un adulto o niño con acceso a borrar datos del navegador/devtools; el límite aplica al dispositivo, no por perfil ni sincronizado entre dispositivos; con varias pestañas del juego abiertas el reloj puede desviarse ligeramente. Mejoras futuras posibles: cuota diaria acumulada con reinicio automático a medianoche, pausa durante recreos/actividades guiadas, registro de uso en el panel y sincronización familia opcional.

**Verificación:** `pnpm test` (244 tests, incluidos estado del límite y esquema), `pnpm typecheck`, `pnpm build`, presupuesto (**8.87 MiB / 24 MiB**, 15.13 MiB de margen), packs, iconos, audio, movimiento, contraste (incluye la pestaña Tiempo), layout, e2e, offline y sonda nueva `.verify-tiempo/` con 31 comprobaciones sobre panel real + juego real: presets 5/10/30, personalizado 7, rechazo de 999, 1 minuto, contador quieto en título, inicio al pulsar Jugar, aviso de 1 minuto, bloqueo con overlay/inert/loop dormido, persistencia tras recargar, vista móvil 844×390, desbloqueo y reinicio desde el panel, y «Quitar límite»; SW v68.

### 4.10 Audios faltantes y galería de diseños (decisión 2026-12-21)

**Audios de personajes e instrucciones:** al auditar las referencias de `NPCS.audioIds`, `ACTIVITY_INSTRUCTION_AUDIO`, `FEEDBACK_AUDIO` y el manifiesto se detectaron **17 clips faltantes**: 9 diálogos de los personajes nuevos del mapa (Maestro Rigo ×3, Maestra Betty ×3 y la alumna Renata/`alumno-7` ×3) y 8 instrucciones de matemáticas (`instruccion-mate-patrones`, `-figuras`, `-sumas`, `-restas`, `-clasificar`, `-medir`, `-mas-alta` y `-mas-baja`). Se generaron con `scripts/generate-missing-audio.mjs` usando ElevenLabs (`eleven_multilingual_v2`) y la clave del perfil local de la Factory (el valor de `.dev.vars` estaba vacío):
- Las **8 instrucciones** usan la voz **«perro»** (`CRJ3W1yQRmEBDQhAx5YD`), la misma que ya usaban los clips de instrucciones existentes, con textos alineados a las preguntas de cada juego: «Mira el patrón y toca la figura que sigue.», «Toca la figura que te pido.», «¿Cuántos hay en total? Toca la respuesta correcta.», «¿Cuántos quedan? Toca la respuesta correcta.», «Toca el que no pertenece al grupo.», «Compara las torres y toca la más alta o la más baja.», «Toca la torre más alta.» y «Toca la torre más baja.».
- Los **9 diálogos** usan voces adecuadas al personaje (Rigo: George, voz masculina; Betty: Lily; Renata: Jessica, voz juvenil). Las voces de biblioteca en español devolvieron HTTP 402/403 en el plan actual, así que el script reintenta automáticamente con las voces gratuitas disponibles.
- Los 17 WAV de 16 kHz mono se convirtieron a **WebM/Opus 32 kbps** con `scripts/convert-audio-to-opus.mjs --remove-wav` (1.52 → **0.21 MiB**, ahorro 1.31 MiB) y se respaldaron en `.art-source/audio-wav`; el manifiesto pasa de 184 a **201 audios** (204 entradas totales). Las 8 instrucciones se sembraron también en `apps/asset-factory/src/data/catalog.ts` para futuras exportaciones y se añadió el test `packages/game-data/src/audio-assets.test.ts` que falla si falta algún audio de NPC, instrucción o reacción. `assetPack.ts` sube el sufijo del manifiesto a `v=12`. La sonda `.verify-audios/` carga y decodifica los 17 clips en el navegador (17/17, duración válida) y `pnpm test` queda en **246 tests**.

**Galería de diseños — visibilidad y selección:** la galería tenía 10 diseños (5 niñas y 5 niños), pero `galleryAvatarsFor(this.characterId)` filtraba por el personaje activo y, como el personalizador abre por defecto en Niña, solo se veían las 5 niñas; los niños quedaban ocultos hasta cambiar de personaje antes de abrir la galería. Ahora el modal tiene pestañas **«Niñas» y «Niños»** siempre visibles, muestra el diseño oficial del personaje de la pestaña y, al elegir un diseño del otro personaje, cambia `characterId` (y el nombre por defecto, tarjetas y vista previa) además de aplicar el look. Se añadió paginación de 5 diseños por página (con el oficial en la primera) y flechas «Anterior»/«Siguiente». La sonda actualizada `.verify-galeria/` confirma las 15 niñas y 15 niños cargados (30 texturas), el cambio de pestaña, la paginación de 3 páginas por personaje y la selección de dos variantes nuevas (`gal-coletas-negras` y `gal-fleco-rojo`) con cambio de personaje.

**Reglas de uniforme escolar (definición 2026-12-21):**
- **Niños:** solo short o pantalón azul. Con pantalón, solo playera blanca. Con short azul, playera blanca o azul. Nunca coletas: peinados permitidos en el personalizador y la galería: corto, flequillo y rizos.
- **Niñas:** solo falda o short azul (nunca pantalón). Prenda superior blanca o azul (blusa o playera del uniforme institucional).
- **Ambos:** tenis azules o zapatos negros.
Estas reglas se codificaron en `packages/game-data/src/visual.ts` con `uniformRuleViolations`, `normalizeUniformCustomization`, `hairStylesFor`, `topStylesFor`, `bottomStylesFor` y `shirtColorsFor`; el personalizador (`CustomizeScene`) normaliza perfiles guardados y limita los ciclos de opciones (un niño no puede elegir coleta/dos-coletas, solo playera, no falda y, con pantalón, el color de ropa queda fijado en blanco). Los tests validan que los 50 diseños de la galería cumplen las reglas y que las combinaciones antiguas se normalizan.

**Reevaluación y galería final (30 diseños conformes):** se retiraron los diseños que rompían las reglas (`gal-lentes` y sus variantes de pantalón, `gal-coleta` y sus variantes de coleta) y se corrigieron las hojas base: `gal-fleco` y `gal-oscuro` pasan a playera blanca con pantalón azul y zapatos negros; `gal-crespo` cambia tenis blancos por tenis azules. `scripts/generate-gallery-variants.mjs` aplica las correcciones base y genera **22 variantes** (11 niñas y 11 niños) sobre las hojas conformes, conservando el trazo pixel art y validando las reglas de ropa y calzado. La galería queda en **15 niñas** (Coletas, Trenzas, Corona, Rizos, Coletas doradas, Coletas negras, Coletas azules, Trenzas claras, Trenzas blancas, Princesa, Corona roja, Reina, Rizos dorados, Rizos azules, Rizos castaños) y **15 niños** (Flequillo, Gorra, Lentes negros, Crespo, Flequillo rubio, Flequillo rojo, Flequillo oscuro, Gorra roja, Gorra amarilla, Lentes claros, Lentes morenos, Crespo rubio, Crespo oscuro, Crespo rojo, Crespo azul), con 3 páginas por pestaña.

**Nuevo intento con PixelLab (2026-12-21 / 2026-12-22 UTC):** se verificó la información de que la cola lenta (slow queue) es automática y no requiere parámetros: se llamó de nuevo con el mismo token de `workers/aventura-api/.dev.vars` a `/v2/balance`, `/v2/create-image-pixflux`, `/v2/create-image-pixflux-background` y `/v2/create-image-pixen`. El resultado siguió siendo **HTTP 402 inmediato** (178–565 ms, no hubo encolamiento): `create-image-pixflux` y `create-image-pixen` responden `Insufficient generations and credits. Generations: 40.0/40.0, Credits: 0.0`; la variante `-background` responde `Insufficient resources. Remaining: 0`. `/v2/balance` devuelve `credits: { usd: 0.0 }` y `subscription: { type: generations, status: trial, plan: null, generations: 0.0, total: 40.0 }`, sin cupo lento visible. La especificación OpenAPI no expone parámetros de cola lenta/prioridad y el backend de esta cuenta/token sigue rechazando la petición en lugar de colocarla en la cola; por tanto, el cupo de «20 restantes hoy» del panel web no está operativo para este token API. Los 20 prompts de `scripts/pixellab-gallery.mjs` quedan listos para cuando la cuenta o el token tengan generaciones disponibles.

**Intento con Layer.ai (2026-12-22 UTC):** la clave `LAYERAI_API_KEY` de `.dev.vars` es válida; `GET /workspaces` devuelve el workspace `Utopian Berserk Hamster` con `balance_creative_units: 0.0` y `available_creative_units: 0.0`. La estimación `POST /workspaces/{id}/inferences/estimate` con `mai-image-2.7-flash` (512×512) cuesta `0.1` CU y responde `has_sufficient_creative_units: false`; no se puede generar hasta que Layer ofrezca saldo gratuito o se recargue otro workspace.

**Ampliación a 50 diseños con Pollinations (2026-12-22 UTC):** la clave `POLLINATIONS_API_KEY` es válida (saldo inicial USD 0.40, plan `paid: 0`, `requestLimit: 5`). La API base es `https://gen.pollinations.ai`; `GET /image/models` autenticado lista los modelos disponibles (por ejemplo `black-forest-labs/flux.1-schnell` a USD 0.002/imagen, `black-forest-labs/flux.2-klein-4b` a USD 0.005 y `microsoft/mai-image-2.7-flash` a USD 0.0075). Los modelos probados no aceptan `background: transparent` (HTTP 400), así que se genera con fondo magenta plano `#FF00FF`. `scripts/pollinations-gallery.mjs` usa `POST /v1/images/edits` con `black-forest-labs/flux.2-klein-4b` sobre una referencia pixel art propia (`gal-coletas` para niñas; `gal-fleco` para niños, extraída automáticamente de su hoja), con prompts conformes a las reglas; luego hace flood fill del magenta desde los bordes, elimina restos magenta en bordes y huecos, recorta, reduce a 128×128 fijo con `imageSmoothingEnabled = false` y escribe las rotaciones en `.pixellab/<id>/Idle/rotations/` para que `scripts/pixellab-sheets.mjs` arme las hojas 768×528. Se generaron **20 diseños nuevos** (10 niñas y 10 niños) en ~4–6 s cada uno, revisados visualmente en `.pixellab/contact-sheet-pollinations.png` y en las vistas previas (sin coletas en niños, niñas con falda o short, pantalón solo con playera blanca y tenis azules o zapatos negros). Saldo final: **USD 0.288**. Ids nuevos — niñas: `gal-ondas`, `gal-mono`, `gal-cinta`, `gal-trenzas-altas`, `gal-bucles`, `gal-coletas-rojas`, `gal-reina-azul`, `gal-melena`, `gal-chispas`, `gal-dorada`; niños: `gal-rizo-corto`, `gal-rubio`, `gal-rizos-cortos`, `gal-lentes-rojos`, `gal-gorra-azul`, `gal-corto-azul`, `gal-ondulado`, `gal-rizos-oscuros`, `gal-rey`, `gal-flequillo-claro`. La galería queda en **25 niñas y 25 niños (50 diseños, 5 páginas por pestaña)**; `GALLERY_AVATAR_IDS`, `GALLERY_AVATARS`, tests y `scripts/probe-galeria.mjs` se actualizaron (la sonda ahora comprueba 50 texturas, las 5 páginas y las selecciones nuevas `gal-corto-azul` y `gal-coletas-rojas`, además de las anteriores).

**Pantalla inicial ilustrada (2026-12-22):** `TitleScene` dejó de dibujar la escuela procedural (bandas de cielo, sol, nubes animadas y fachada con celosía roja) y ahora muestra la ilustración `apps/game/public/assets/backgrounds/titulo-escuela.webp` (1280×720, 0.24 MiB, mostrada a 960×540), precargada en `BootScene`. Se generó con Pollinations (`black-forest-labs/flux.2-klein-4b`, ediciones de imagen sobre la propuesta 5) tomando como referencia la entrada real de la escuela (fachada blanca curva con ventanas de marco amarillo, torres grises con celosía, muro blanco, roca caliza, palmeras y flamboyán); se cambiaron todos los rojos, rosas, naranjas y terracota por el **azul institucional `#052148`** tomado del logo oficial (`https://montejo.modelo.edu.mx/logos/logotipo-escuela-modelo-scp.jpg`) y azules medios complementarios, con alumnos en uniforme conforme y el centro despejado para el título y el botón. La propuesta elegida por el usuario se conserva en `docs/title-proposals/propuesta-6-escuela-azul.jpg`; las variantes descartadas quedan como borradores locales no versionados. En la copia del juego se retocó el muro para quitar el círculo azul liso (quedaba parcialmente tapado y asomaba sobre el botón Jugar). Se conservaron sin cambios de posición el título «Aventura Modelo», el subtítulo «Explora, juega y aprende» (con contorno crema de 4 px para mejor lectura sobre las torres), el botón Jugar con su pulso y brillo animados, el acceso «Panel de adultos», el pie «Escuela Modelo · Mérida, Yucatán» y el botón de sonido. La ilustración entra en `offline-manifest.json` por el plugin de Vite y `sw.js` sube a **v73**.

**Verificación (2026-12-22):** 248 tests, typecheck, build, presupuesto (**11.74 MiB / 24 MiB**, 12.26 MiB de margen; audio 2.16 MiB, personajes 4.27 MiB, fondos 2.50 MiB), packs, iconos, audio, movimiento (2 animaciones ambientales en el título; 0 con «Menos movimiento» o ajuste del sistema), contraste, layout (título con 5 textos y 0 problemas), e2e, offline (incluye `assets/backgrounds/titulo-escuela.webp` en el precache) y `.verify-galeria/` (50 texturas, pestañas, paginación de 5 páginas, diseños nuevos y reglas de uniforme) en verde; SW v73.

**Panel de adultos en PWA, orientación y legibilidad (2026-12-22):** la PWA instalada abría el panel siempre en horizontal porque `apps/game/public/manifest.webmanifest` declaraba `"orientation": "landscape"`, y `parent.html` ni siquiera enlazaba el manifiesto ni usaba `viewport-fit=cover`. El manifiesto pasa a `"orientation": "any"`; `parent.html` enlaza el manifiesto y declara `viewport-fit=cover`, `mobile-web-app-capable` y `apple-mobile-web-app-capable`. Un módulo nuevo `apps/game/src/orientation.ts` usa la Screen Orientation API (ignorando rechazos fuera de PWA o de pantalla completa) para que `main.ts` pida `landscape` en el juego y `src/parent/main.tsx` pida `portrait` en el panel; el aviso `#rotate-hint` del juego sigue igual. En `parent.css`, las pestañas pasan a ser una barra horizontal desplazable y fija arriba en móvil o pantallas bajas (≤640 px de ancho o ≤520 px de alto), con objetivos táctiles de 40–44 px; se elevan los textos informativos (mínimo 12 px, cuerpo 13–14 px), se respetan safe areas (`env(safe-area-inset-*)`) y los grids usan `minmax(min(…, 100%), 1fr)` para no desbordar a 360 px. La sonda `scripts/probe-panel-pwa.mjs` comprueba en 390×844, 360×740 y 844×390 que el panel pide `portrait`, las 7 pestañas no desbordan, no hay textos <12 px ni objetivos <40 px, las pestañas quedan fijas al hacer scroll y el juego pide `landscape` y muestra el aviso vertical. SW sube a **v74**; la suite completa (248 tests, typecheck, build, presupuesto, packs, iconos, audio, movimiento, contraste, layout, e2e, offline y sonda del panel) queda en verde.

---

## 5. Roadmap por fases

Cada fase termina con commit, push a `main`, despliegue automático en Cloudflare Pages y verificación en vivo (SW, bundle, assets), como en las fases anteriores.

### Fase 7 — Framework de minijuegos y paquetes (2 a 3 semanas)

Entregables:

- Contrato `MinigameDefinition`, catálogo ampliado y registro de renderizadores.
- Ciclo de sesión completo: entrada, instrucción, rondas, feedback, salida y resultados.
- Evidencias por habilidad y progresión de cinco estados con migración.
- Pipeline de packs: build, `pack.json`, hash, carga perezosa, caché y estado offline.
- Guardián de presupuesto en CI: el paquete base falla si supera 24 MB; cada pack tiene su tope.
- Plantilla de minijuego de prueba: piloto LM-06 «Biblioteca de palabras» y primer juego de Lenguaje II «Rimas divertidas».

Criterios de aceptación: un minijuego nuevo se agrega sin tocar el núcleo; se puede salir y volver; los resultados se guardan; el juego funciona offline tras descargar el pack; la batería de verificación sigue en verde.

Avance (2026-12-09): contrato `MinigameDefinition` y `PackManifest` en `shared-types`; registro `MINIGAMES` en `game-data` que expone las tareas vivas con su renderizador y `assertMinigameCatalog()` como validador. Sesiones `minigameSessions` en Dexie (v4) con `recordMinigameSession()` y `getRecentMinigameSessions()`; `ActivityScene` registra cada práctica al cerrar y el respaldo las exporta/importa. Piloto LM-06 «Biblioteca de palabras» (`lectura-biblioteca`) publicado con banco de 20 palabras dividido en tres niveles. Progresión de cinco estados publicada: el motor clasifica no explorada → introducida → en práctica → en consolidación → dominada exigiendo actividades distintas y días distintos para el dominio; los registros antiguos de tres estados se migran en lectura, respaldo y sincronización. Pipeline de packs publicado: `scripts/build-pack.mjs` compila `packs-src/<id>/pack.json` con peso y hash, aplica el tope de 3.5 MB por pack y `pnpm verify:packs` falla si el manifiesto publicado está desactualizado; los packs quedan fuera de `offline-manifest.json` y se descargan bajo demanda. Primera entrega real: pack `lenguaje-2` (diez palabras nuevas que amplían el banco de imágenes a 30), cargado en Biblioteca y Prueba divertida, con estado en Dexie (v5 `packState`), descarga manual desde Ajustes y disponibilidad offline verificada. Guardián de presupuesto publicado: `scripts/check-budget.mjs` (`pnpm verify:budget`) mide `dist` sin `packs/` contra 24 MiB, desglosa audio, cuentos, fondos, personajes, avatares y resto, comprueba el tope de 3.5 MB por pack y falla si el precache incluye algún pack; el workflow `.github/workflows/ci.yml` corre tipos, pruebas, build, `verify:packs` y `verify:budget` en cada push a `main` y en cada PR. Base actual: 23.04 MiB (0.96 MiB de margen). Plantilla de minijuego validada con «Rimas divertidas» (`lectura-rimas`, tipo `rhyme-pair`): se agregó un juego nuevo tocando solo datos (tipo, banco de 11 pares, generador, instrucción y estación) y un ajuste mínimo de audio nulo; muestra la palabra objetivo y 3/4 opciones con imagen y texto, usa la voz del navegador al no tener clip, se registra como `mg-lectura-rimas` y comparte habilidades con otras actividades para que el dominio siga siendo alcanzable. Con esto Fase 7 queda cerrada; siguiente corte: Fase 8 (Lenguaje II).

### Fase 8 — Lenguaje II (2 a 3 semanas)

Juegos: LM-01 a LM-10, con prioridad en fábrica de sílabas, construye la palabra, ordena la historia y rimas.

Requiere: banco de palabras por nivel, sílabas, pares de rima, escenas reutilizadas, clips cortos para instrucciones nuevas y revisión de contenido.

Criterios: dificultad configurable, resultados por habilidad, instrucciones accesibles con audio apagado, salida sencilla.

Avance (2026-12-10): LM-10 «Rimas divertidas» (`lectura-rimas`, tipo `rhyme-pair`) publicado en Fase 7. LM-02 «Fábrica de sílabas» (`lectura-silabas`, tipo `syllable-next`) estrena el renderizador de sílabas en modo tocar: banco curado de 25 palabras con separación silábica y emoji, cuatro chips con un hueco por completar, opciones de sílabas sueltas (3 en niveles 1–2 y 4 en 3–4) y distractores únicos tomados del banco; nivel 1 usa palabras de dos sílabas y las de cuatro aparecen desde el nivel 3. Voz del navegador como respaldo de audio. LM-03 «Construye la palabra» (`lectura-construye`, tipo `letter-next`) suma el renderizador de letras: la palabra aparece en chips con una letra oculta, el hueco solo cae en letras únicas para evitar respuestas ambiguas, con 3/4 opciones de letras y voz del navegador; el nivel 1 usa palabras de tres letras y las largas aparecen desde el nivel 3. LM-04 «Ordena la historia» (`lectura-historia`, tipo `story-order`) reutiliza las ilustraciones del taller: banco de 14 secuencias de tres escenas (ocho cuentos clásicos con sus tres láminas y seis historias cotidianas con escenas genéricas), una tira de tres miniaturas con un hueco y opciones con imagen; el hueco cae al final en el nivel 1, al inicio o al final en el 2 y en cualquier posición desde el 3, con 3 opciones en niveles 1–2 y 4 en 3–4. `ActivityScene` carga las texturas de historia bajo demanda (una vez por ruta) y muestra tarjetas de opción con imagen y pie de texto; voz del navegador como respaldo. LM-05 «Mensaje misterioso» (`lectura-mensaje`, tipo `message-choice`) estrena el sistema de diálogo: un personaje habla dentro de una burbuja (emoji, nombre y mensaje) y el niño elige entre 3/4 acciones con emoji y texto; banco curado de 14 mensajes con niveles (peticiones directas en 1, encargos y saludos en 2, mensajes indirectos que exigen inferir en 3 y 4) y distractores propios de cada mensaje. La instrucción se pronuncia con la voz del navegador junto con el mensaje del personaje. LM-07 «Escritor de mensajes» (`lectura-escribir`, tipo `message-compose`) convierte al niño en autor: una tarjeta de mensaje muestra sellos-palabra con un hueco y el niño elige el sello que completa la frase; banco curado de 16 mensajes (saludos, agradecimientos, invitaciones y encargos) con 3 opciones en niveles 1–2 y 4 en 3–4, diseño de una o dos filas de sellos y voz del navegador que lee el mensaje completo. LM-08 «¿Qué quiso decir?» (`lectura-intencion`, tipo `message-choice`) reutiliza el diálogo de LM-05 con instrucciones espaciales: banco de 16 pistas de lugar (arriba, abajo, dentro, debajo, junto a, izquierda, derecha, detrás, entre y encima) en las que el personaje dice dónde está algo o dónde ponerlo y el niño elige la interpretación correcta, con 3 opciones en niveles 1–2 y 4 en 3–4 y voz del navegador. LM-09 «Cuentacuentos» conecta el taller de cuentos como easter egg: el punto existe en los cuatro salones con radio de interacción de 56 px, no dibuja burbuja ni etiqueta y solo se descubre con el aviso «E Cuentacuentos» al acercarse; la E abre el taller. Los libreros de cuentos clásicos muestran solo el libro flotante, sin texto. LM-01 «Detective de sonidos» (`lectura-detective`, tipo `initial-sound`) reutiliza el generador de sonido inicial con un banco propio de 35 pistas: 10 palabras con vocal inicial en el nivel 1, 18 al sumarse M/P/S/L en el 2, 27 al incluir C/G/F/B en el 3 y 35 con todas las letras en el 4. Cada pista describe la palabra sin nombrarla, se muestra en una tarjeta con la palabra entre comillas y se escucha completa («… Es taza. ¿Con qué letra empieza?»), con 3 opciones de letra en el nivel 1, 4 en 2–3 y 5 en el 4; su instrucción propia usa la voz del navegador en lugar del clip de sonido inicial. Con LM-01 se cierra la Fase 8. Siguiente fase: Fase 9 «Matemáticas II y Ciencia I», empezando por MT-01 «Mercado de la escuela».

### Fase 9 — Matemáticas II y Ciencia I (2 a 3 semanas)

Juegos: MT-01 a MT-10 (los diez publicados) y CI-01, CI-03, CI-04 y CI-07 (recorte 2026-12-15). El mercado, el mapa y el reloj son los renderizadores nuevos; el resto reutiliza o adapta.

Criterios: representación visual, predicción y comparación en ciencia, progresión por habilidad, sin contenido peligroso ni dinero real.

Avance (2026-12-11): MT-01 «Mercado de la escuela» (`mate-mercado`, tipo `market-serve`) publica el primer renderizador de mercado: un puesto con toldo a rayas presenta a un cliente emoji con nombre (cuatro clientes) que pide una cantidad de un producto en su burbuja («Quiero 3 aguacates.»), con banco de 11 productos que concuerdan singular y plural; el niño elige entre canastas que muestran el producto repetido (3 en el nivel 1 y 4 desde el 2) y la respuesta se evalúa al tocar, sin botón de confirmar. Los conteos llegan hasta 4/6/8/10 según el nivel, la instrucción se pronuncia con la voz del navegador (sin clips nuevos) y no interviene dinero real. MT-02 «Constructor de números» (`mate-constructor`, tipo `number-quantity`) reutiliza el generador del grupo correcto con un display `numeral`: una tarjeta amarilla muestra la cifra en grande y el niño toca el grupo con esa cantidad de objetos. Los conteos llegan hasta 5/10/12/15 según el nivel, con 3 grupos en niveles 1–2 y 4 en 3–4; la respuesta se evalúa al tocar (sin botón de confirmar) y la instrucción «Toca el grupo que tiene N objetos» usa los clips grabados existentes del grupo correcto. MT-03 «Sumas en movimiento» (`mate-sumas-movimiento`, tipo `sum-objects`) reutiliza las sumas del patio con un display `math` marcado como animado: el primer grupo aparece asentado, junto al signo +, y el segundo grupo llega volando pieza por pieza desde la derecha, escalonado y con rebote, para que el niño vea cómo se forma la suma. Conserva el banco de juguetes, los totales hasta 5/7/10/10 según el nivel (con el grupo repartido en filas equilibradas hasta diez objetos), 3 opciones en el nivel 1 y 4 desde el 2, la instrucción «¿Cuántos hay en total?» con sus clips grabados y la respuesta con un toque; las sumas del patio (`mate-sumas`) siguen sin animación. MT-04 «Restas en movimiento» (`mate-restas-movimiento`, tipo `sub-objects`) es la variante animada de «¿Cuántos quedan?»: el grupo inicial queda fijo y las piezas que se quitan se desprenden del grupo, vuelan a la derecha y quedan atenuadas junto al signo −, para que el niño vea cómo se van. Conserva el banco de juguetes, los inicios hasta 5/8/10/10 según el nivel, 3 opciones en el nivel 1 y 4 desde el 2, la instrucción grabada «¿Cuántos quedan?» y la respuesta con un toque; las restas del patio (`mate-restas`) siguen sin animación. Ninguna actividad queda inalcanzable y las aulas reparten los juegos en dos estaciones de acceso para que el selector (3 tarjetas por página) no obligue a avanzar tantas páginas: 1.º de kínder estrena «Rincón de letras» y «Rincón de números»; 2.º C cubre los doce juegos de lectura entre «Rincón de lectura» y «Taller de palabras»; 2.º B cubre los trece de matemáticas entre «Rincón de números» y «Mesa de retos»; 3.º suma «Rincón de cuentos» y «Números y formas»; y el salón de artes, que no tenía juegos, ofrece «Formas y patrones» y «Cuentos ilustrados». El English corner mantiene sus tres juegos en una sola página y el «Jardín Matemático» del patio conserva el catálogo completo. Tres tests verifican que cada aula tiene dos estaciones de 3 a 7 juegos, que 2.º C y 2.º B cubren su catálogo sin repetir, y que toda actividad del catálogo es alcanzable desde el mapa. MT-05 «Detective de patrones» (`mate-detective-patrones`, tipo `finish-pattern`) reutiliza el renderizador de secuencias con un banco propio de reglas: AB en el nivel 1, AAB/ABB en el 2, ABC en el 3 y ABCD/AABB en el 4, con secuencias de 6 a 9 figuras y las cinco formas (círculo, cuadrado, triángulo, rectángulo y estrella). El hueco cae al final en el nivel 1, al final o penúltimo en el 2 y en una posición interior desde el 3, así que hay figuras antes y después para descubrir la regla; la tarjeta se titula «Detective: descubre la regla», conserva la instrucción grabada del patrón y ofrece 2/3/4 opciones. Se expone en «Mesa de retos» de 2.º B (que queda con siete juegos) y en «Formas y patrones» del salón de artes. MT-06 «Figuras en construcción» (`mate-figuras-construccion`, tipo `find-shape`) reutiliza el reconocimiento de formas con un renderizador de construcción: una tarjeta muestra una figura armada con piezas básicas (cuadrado, círculo, triángulo, rectángulo y estrella) y una de ellas queda como hueco punteado con «?», así que el niño elige la pieza que falta. El banco crece de dos a cinco piezas por nivel: nivel 1 la casa, el barco y el árbol (2 piezas); nivel 2 el carro, el tren y la casa con ventana (3); nivel 3 el carro con cabina, el robot y el barco con cabina (4); nivel 4 la escuela, el tren largo y la flor (5). La pieza que falta se elige al azar en cada figura, la instrucción «¿Qué figura falta para completar…?» se lee con la voz del navegador (sin clips nuevos) y se ofrecen 3 opciones en niveles 1–2 y 4 en 3–4. Se expone en «Mesa de retos» de 2.º B (que pasa a ocho juegos, por eso el test de estaciones admite hasta 8), en «Formas y patrones» del salón de artes, en «Números y formas» de 3.º y en el Jardín Matemático del patio. Siguiente en orden: MT-08 «Mapa matemático».

Avance (2026-12-12): las misiones ahora dicen qué hacer. El HUD del mundo muestra el nombre, el avance y la instrucción de la misión activa en un panel de dos líneas; el diario «Mi diario de aventuras» repite la instrucción de la misión en curso y resume las demás con su avance. El catálogo crece de tres a siete misiones con objetivos anclados a personajes existentes: «Bienvenida a la escuela» (Ceci + una lectura), «El Jardín Matemático» (dos matemáticas), «Hello, friend!» (una de inglés), «Cazador de letras» (tres lecturas), «Reto de números» (Vale + dos números), «El Cuentacuentos escondido» (Wendy, nueva insignia `badge-cuentacuentos`) y «Artista de formas» (Aranza + una actividad); un test valida que cada descripción explica la tarea y que los objetivos `talk` apuntan a NPCs reales. El Cuentacuentos queda oculto como easter egg (`hidden`): no dibuja burbuja ni etiqueta y solo aparece el aviso de interacción al acercarse; los cuentos clásicos conservan el libro flotante sin texto (`hideLabel`). PWA: el manifiesto usa `display_override` `fullscreen` → `standalone` → `minimal-ui` y declara `mobile-web-app-capable`; el aviso de girar se amplía a cualquier pantalla vertical de hasta 900 px (aunque no reporte puntero táctil) y el texto pasa a «Gira el dispositivo». Sonda visual `.verify-misiones/` con HUD, diario, los dos libreros en 2.º B y el aviso vertical; 211 tests, e2e, layout y offline en verde; presupuesto 23.08 MiB; SW v49.

Avance (2026-12-12): ajuste de lienzo, actualización del PWA y patio. El centrado del canvas usa ahora solo el flex de `#game-root`: Phaser pasa de `CENTER_BOTH` a `NO_CENTER`, porque ambos centraban y en horizontal el lienzo quedaba con 113 px a la izquierda y 38 a la derecha (en 844×390); ahora los márgenes son iguales (75/75) y el vertical también queda simétrico. El service worker comprueba actualizaciones en cuanto se registra, además de al volver visible la app y cada 30 minutos. En el patio, `alumno-2` pasa de (6.5, 13.5) a (10.5, 14.5) para no quedar pegado al Jardín Matemático. Sonda `.verify-pwa-patio/` (aviso vertical, horizontal centrado y patio); 213 tests, e2e, layout y offline en verde; presupuesto 23.08 MiB; SW v51.

Avance (2026-12-14): MT-06 «Figuras en construcción» (`mate-figuras-construccion`, tipo `find-shape`) añade el display `construction` y una tarjeta que arma una figura con piezas básicas y deja una pieza como hueco con «?»; el niño elige la forma que falta entre 3 opciones en niveles 1–2 y 4 en 3–4. Banco de figuras por nivel con 2, 3, 4 y 5 piezas (casa, barco y árbol; carro, tren y casa con ventana; carro con cabina, robot y barco con cabina; escuela, tren largo y flor) y pieza faltante aleatoria; la instrucción «¿Qué figura falta para completar…?» usa la voz del navegador en lugar del clip de figuras. Se publica en «Mesa de retos» de 2.º B (ahora 8 juegos; el test de estaciones admite hasta 8), «Formas y patrones» del salón de artes (5 juegos), «Números y formas» de 3.º (6) y el Jardín Matemático del patio (15). Sonda `.verify-construccion/` (estación de artes, nivel 1 real, respuesta correcta, niveles 2–4 y resultados); 215 tests, e2e, layout y offline en verde; presupuesto 23.09 MiB; SW v52.

Avance (2026-12-14): MT-07 «Medimos el mundo» (`mate-medir-mundo`, tipo `compare-height`) añade el display `measure` con tres dimensiones simuladas sin instrumentos convencionales: altura, peso y capacidad. La altura dibuja objetos emoji a escala sobre una línea de base; el peso inclina un sube y baja hacia el lado más pesado; la capacidad llena recipientes con agua azul y borde de color. El nivel 1 muestra 2 objetos y siempre pregunta «más»; el peso mantiene 2 objetos en todos los niveles; altura y capacidad pasan a 3 objetos desde el nivel 2 y desde ahí alternan «más» y «menos» al azar. Banco de 4 grupos de altura, 6 grupos de peso y 6 recipientes con llenados de 18, 42, 68 y 92; las instrucciones («Toca el objeto más alto/bajo», «Toca el objeto que pesa más/menos», «Toca el recipiente con más/menos agua») se leen con la voz del navegador, mientras que las torres de `mate-medir` conservan sus clips grabados. Se publica en «Rincón de números» de 2.º B (ahora 8 juegos; «Mesa de retos» sigue con 8), «Números y formas» de 3.º (ahora 7) y el Jardín Matemático del patio (ahora 16). Sonda `.verify-medir/` (selector de la estación de 3.º, nivel 1 real, respuesta correcta, alturas de 2 y 3, peso más/menos, capacidad de 2 y 3 y resultados); 217 tests, e2e, layout y offline en verde; presupuesto 23.09 MiB; SW v53.

Avance (2026-12-15): MT-08 «Mapa matemático» (`mate-mapa`, tipo `map-route`) estrena el renderizador de recorridos con flechas: una cuadrícula muestra un camino desde «Salida» (🚩) hasta «Meta» (⭐) con una flecha por celda y un hueco punteado con «?» que el niño completa eligiendo la tarjeta de flecha correcta (↑ arriba, ↓ abajo, ← izquierda, → derecha), con 3 opciones en niveles 1–2 y 4 en 3–4 y respuesta al tocar. Los recorridos se generan con caminata aleatoria sin repetir celdas (respaldo serpenteante): nivel 1 en cuadrícula 3×3 de 4 celdas con la última flecha oculta; nivel 2 en 4×3 de 5 celdas con la última o penúltima oculta; nivel 3 en 4×4 de 6 celdas con hueco interior; y nivel 4 en 5×4 de 7 u 8 celdas con hueco interior. La instrucción «Toca la flecha que falta en el camino» usa la voz del navegador (sin clips nuevos) y la habilidad nueva es `mat-espacio` «Recorridos y direcciones». Se estrena la cancha de deportes (`cancha`, 28×16) con fondo pintado propio y acceso desde un portón lateral en el extremo izquierdo del exterior, completamente a la izquierda y lejos de la entrada principal (punto `ext-door-cancha` en (2.85, 6.8) y salida de regreso en (2.85, 7.8)); la cancha reparte los 17 juegos de matemáticas en tres estaciones: «Mapa matemático» (5 juegos, incluido `mate-mapa`), «Retos en movimiento» (6) y «Números en la cancha» (6), más un cartel informativo. Habitan la cancha el maestro Rigo (maestro de educación física, sprite nuevo) y la alumna Renata (`alumno-7`, sprite nuevo); sus líneas se siembran en el catálogo de voces y se leen con la voz del navegador. En la entrada principal recibe la maestra Betty (piel clara, cabello castaño recogido, blusa blanca y pantalón azul, sprite nuevo), con sus líneas también sembradas en el catálogo de voces. Sonda `.verify-mapa/` (portón lateral con aviso, entrada y vista de la cancha, maestro Rigo con diálogo, selector de la estación, nivel 1 real, respuesta correcta, resultados y niveles 2–4 sintéticos); 224 tests, e2e, layout y offline en verde; presupuesto 23.70 MiB; SW v55. Siguiente en orden: MT-09 «Fábrica de clasificaciones».

Avance (2026-12-15): el English corner adopta el temario K2 («English Study guide k2») con diez minijuegos repartidos en cuatro páginas del selector (3 tarjetas por página): «Greetings» (`ingles-saludos`, tipo `greeting-choice`: Hello, Good morning y Goodbye con tres tarjetas emoji+texto y voz en inglés), «Follow the instructions» (`ingles-instrucciones`, tipo `follow-instruction`: Sit down, Stand up y Pick up), «Numbers 1 to 10» (`ingles-numeros`, tipo `number-word`: cinco preguntas que alternan escuchar el número y elegir la cifra con leer la cifra y elegir la palabra en inglés, con 3/4 opciones y distractores cercanos), «Find the color» (los siete colores del temario —red, blue, green, yellow, orange, purple y pink— disponibles desde el nivel 1; café solo en el nivel 4), «Count the animals» y «Match the word» existentes, y cuatro juegos `match-word` con bancos propios: «My school bag» (`ingles-utiles`: book, marker, tape, pencil, journal, backpack y jacket, con ilustración propia `assets/english/tape.png` para tape), «My five senses» (`ingles-sentidos`: see, smell, hear, taste y feel), «Action words» (`ingles-acciones`: swim, read y play) y «My house» (`ingles-casa`: living room, bathroom, bedroom, kitchen y house). Seis habilidades nuevas de inglés (`ing-saludos`, `ing-instrucciones`, `ing-utiles`, `ing-sentidos`, `ing-acciones` y `ing-casa`) reordenan el bloque de inglés antes de las de matemáticas; las 37 frases nuevas se siembran en el catálogo de voces (`pregunta-saludo-*`, `pregunta-instruccion-*`, `pregunta-numero-*` y `pregunta-palabras-*`) y se pronuncian con la voz del navegador en inglés (sin clips nuevos; los cuatro juegos `match-word` nuevos leen su propia frase «Find the picture for …» en lugar del clip genérico de «Match the word»), con instrucciones y respuestas siempre en inglés. La estación `ingles-station` del salón de inglés expone los diez juegos en el orden de la guía; tests nuevos cubren saludos, instrucciones, números, los siete colores y todos los bancos de vocabulario. Sonda `.verify-ingles/` (las cuatro páginas del selector, cada minijuego nuevo con su pregunta real, respuesta correcta, resultados, imagen de la cinta y voz en inglés); 230 tests, e2e, layout y offline en verde; presupuesto 23.71 MiB; SW v56.

Avance (2026-12-15): mejoras del English corner. La estación única `ingles-station` se divide en tres rincones como en los salones: «Saludos y números» (`ingles-hello`, 3 juegos: saludos, instrucciones y números), «Palabras y colores» (`ingles-words`, 4 juegos: colores, animales, objetos y útiles, con selector de dos páginas) y «Sentidos y mi casa» (`ingles-home`, 3 juegos: sentidos, acciones y casa); el temario K2 sigue completo y sin repetir. Los emojis de los minijuegos de inglés se reemplazan por 36 ilustraciones propias generadas con ImageGen (fondo magenta plano que `scripts/prepare-english-icons.mjs` recorta a WebP de 128×128 con transparencia, 187 KB en total; `tape.png` se sustituye por `tape.webp`): el display `emoji`/`group` admite `image` y las opciones de `match-word`, `greeting-choice` y `follow-instruction` muestran dibujo en lugar de emoji (el emoji queda solo como respaldo de datos). Las preguntas de práctica de inglés estrenan un botón «Español» junto a «Hint» que lee en voz alta la pregunta traducida (`speechEs`, voz es-MX) de los diez juegos; la evaluación no lo muestra y las preguntas en español no cambian. Miss Cristy se mueve a (17.4, 8.3) para que su nombre no tape el letrero «Sentidos y mi casa» (con test de respaldo). Sonda `.verify-english-mejoras/` (mapa con los tres rincones, aviso de cada estación, selectores de 3/4/3 juegos con su segunda página, las diez preguntas con sus ilustraciones cargadas, evidencia de voz es-MX al pulsar «Español» y evaluación sin el botón); 231 tests, e2e, layout y offline en verde; presupuesto 23.89 MiB; SW v57.

Avance (2026-12-15): MT-09 «Fábrica de clasificaciones» (`mate-clasificar-fabrica`, tipo `classify-odd`) estrena el display `sort`: una banda transportadora muestra la pieza que llega con su leyenda de criterio y el niño elige la canasta correcta entre 2 y 4 canastas (2 en nivel 1; 3 en niveles 2–3; 4 en nivel 4) con respuesta al tocar. Tres criterios progresivos: grupo (categorías Frutas, Vehículos, Animales, Ropa y Útiles, con una pieza de muestra en cada canasta), color (figuras en rojo, azul, amarillo o verde, con canastas teñidas del color) y forma (círculo, cuadrado, triángulo o estrella con canasta natural); el nivel 1 solo clasifica por grupo, el nivel 2 por grupo o color y los niveles 3–4 por grupo, color o forma. La instrucción «¿En qué canasta va?» se lee con la voz del navegador (es-MX) con pista hablada («Fíjate en lo que es», «en su color», «en su forma») sin clips nuevos, y `mate-clasificar` conserva su clip `instruccion-mate-clasificar`. Las canastas y la banda se dibujan con procedimientos propios de `ActivityScene` y las piezas reutilizan las formas de colores de la app. Se expone en las estaciones con espacio: salón de 3.º «Números y formas» (8 juegos), artes «Formas y patrones» (6) y cancha «Números en la cancha» (7); el total de juegos de matemáticas en el mapa sube a 18. Sonda `.verify-fabrica/` (estaciones de 3.º, artes y cancha con su aviso, selector con «Fábrica de clasificaciones», nivel 1 real por grupo, respuesta correcta, resultados y niveles 2–4 sintéticos por color/forma con 3 y 4 canastas); 233 tests, e2e, layout y offline en verde; presupuesto 23.89 MiB; SW v58. Siguiente en orden: MT-10 «Reloj de actividades».

Avance (2026-12-15): MT-10 «Reloj de actividades» (`mate-reloj`, tipo `routine-order`) estrena el display `routine`: un reloj analógico grande (esfera blanca con 12 marcas, manecillas de hora y minuto, aro y distintivo teñidos según el momento del día —sol de mañana, sol de tarde, luna de noche— y la hora legible de 12 horas debajo) apunta a una tira de 3 o 4 tarjetas de rutina (píldora con la hora, glifo del momento, emoji y etiqueta) donde un paso queda como hueco punteado con «?» que conserva su hora; el niño elige la actividad que falta entre 3 opciones en niveles 1–2 y 4 en 3–4, con respuesta al tocar. La instrucción «¿Qué actividad va antes/después de …?» nombra al vecino conocido: el nivel 1 usa rutinas de 3 pasos con el último oculto (3 opciones); el nivel 2 oculta el primero o el último; el nivel 3 oculta cualquier paso con 4 opciones; y el nivel 4 usa rutinas de 4 pasos con hueco interior o extremo. Banco de 10 rutinas (6 de 3 pasos: mañana, tarde, noche, hora del cuento, día de escuela y sábado en casa; 4 de 4 pasos: mañana completa, día de escuela, noche completa y tarde en casa) con distractores únicos tomados de la misma rutina y de las demás. La instrucción se lee con la voz del navegador (es-MX) sin clips nuevos (`routine-order` no usa clip grabado) y la habilidad nueva es `mat-tiempo` «Secuencias de tiempo». Se estrena el icono propio `clock.svg` en el selector y en el mapa de iconos (`icon-clock`). Se expone en las estaciones con espacio: artes «Formas y patrones» (7 juegos) y cancha «Números en la cancha» (8), con 19 juegos de matemáticas repartidos en el mapa. Sonda `.verify-reloj/` (estaciones de artes y cancha con su aviso, selector con «Reloj de actividades», nivel 1 real con respuesta correcta e incorrecta y resultados, niveles 2–4 sintéticos, casos interiores «antes» y «después», respuesta en cancha y voz es-MX); 235 tests, e2e, layout, iconos y offline en verde; presupuesto 23.9 MiB; SW v59. Siguiente en orden: Fase 10, PT-07 «Burbujas mágicas».

Decisión (2026-12-15): recorte del catálogo pendiente. Después de publicar MT-01 a MT-10, las cuatro categorías pendientes se reducen a los minijuegos de mayor valor para preescolar: Ciencia y exploración pasa de 7 a 4 (CI-01 Laboratorio de colores, CI-03 Flota o se hunde, CI-04 El clima de hoy y CI-07 Cadena de la naturaleza); Ética, Naturaleza y Sociedades de 7 a 3 (NS-01 Guardianes del jardín, NS-04 Mi comunidad y NS-05 Todos somos diferentes); De lo Humano y lo Comunitario de 6 a 3 (HC-01 Mapa de las emociones, HC-05 Cuido de mí y HC-06 Aprendo a pedir ayuda); y el Patio recreativo de 18 a 6 (PT-01 Carrera de obstáculos, PT-03 La pelota viajera, PT-04 Rayuela mágica, PT-06 El escondite, PT-07 Burbujas mágicas y PT-16 La torre más alta). Criterios: valor pedagógico para 4–6 años, evitar solapes con juegos publicados, no depender de revisión cultural externa ni de arte nuevo costoso y caber en el presupuesto base. Quedan fuera del alcance 3.0 los 22 retirados (CI-02, CI-05, CI-06; NS-02, NS-03, NS-06, NS-07; HC-02, HC-03, HC-04; PT-02, PT-05, PT-08 a PT-15, PT-17 y PT-18). El patio se implementa con escenas procedurales sin assets pesados y arranca por PT-07 «Burbujas mágicas» como piloto de la escena recreativa, seguido de PT-01, PT-03, PT-04, PT-16 y PT-06.

### Fase 10 — Patio recreativo v1 (3 a 4 semanas)

Estaciones: movimiento, pelotas, tradicionales, exploración, burbujas y construcción. Juegos: PT-07 (piloto), PT-01, PT-03, PT-04, PT-16 y PT-06 (exploración en el mundo). Recorte 2026-12-15: de los 18 juegos propuestos se conservan estos 6.

Reglas de diseño: sin fracaso, sin eliminación, sin temporizadores obligatorios, recompensas opcionales (decoraciones del patio y accesorios). El acceso no depende de actividades educativas.

Criterios: cada juego se sale con un botón, funciona offline en el pack, no penaliza y no compara jugadores.

Avance (2026-12-15): PT-07 «Burbujas mágicas» (`pt-burbujas`, escena `Bubbles`) estrena el patio recreativo con escena procedural propia, sin assets pesados: el patio suma la estación caminable `patio-bubbles` (icono nuevo `bubble.svg`, tipo de punto `game` con `gameId`) que pausa el mundo y abre la escena con «Salir», contador de burbujas reventadas, «Escuchar» (voz es-MX) y «Más burbujas». Las burbujas suben ondulando y el niño las revienta con un toque; el botón «Más burbujas» y la tecla Espacio lanzan tres burbujas más, hasta un máximo de nueve activas que se reemplazan solas; no hay fracaso, ni eliminación, ni temporizador, y las burbujas que escapan por arriba simplemente desaparecen. El sonido `pop` se sintetiza con Web Audio y cada cinco burbujas suena la estrella. El catálogo gana `PATIO_GAMES` (`packages/game-data/src/patio.ts`) y `RECREATIONAL_MINIGAMES`, que publica los juegos recreativos como `category: 'recreational'`, `area: 'recreacion'` (nueva área de sesiones `MinigameAreaSchema`), `renderer: 'scene'` y `skills: []`; las sesiones se guardan al salir con `gameId: mg-pt-burbujas`, `stars: 0` y sin tocar estrellas ni habilidades del perfil. Sonda `.verify-burbujas/` (estación en el patio con aviso, escena inicial, burbuja reventada, «Más burbujas», «Escuchar» y regreso al patio); 238 tests, e2e, layout, iconos y offline en verde; presupuesto 23.9 MiB; SW v60. Siguiente en orden: PT-01 «Carrera de obstáculos».

Avance (2026-12-17): PT-01 «Carrera de obstáculos» (`pt-carrera`, escena `ObstacleRace`) suma la segunda estación recreativa del patio como escena procedural con física arcade y sin assets nuevos: el patio agrega el punto caminable `patio-race` (11.6, 11.8; icono nuevo `run.svg`, `icon-run` en el mapa de iconos y en `UiIconIdSchema`) que pausa el mundo y abre la escena con «Salir», contador de obstáculos superados (`0/8`), «Escuchar» (voz es-MX) y botón «Saltar». El circuito avanza solo y reparte en cada vuelta ocho obstáculos barajados entre cinco tipos dibujados por código (cono, valla, charco, caja y llanta) con huecos de 315 a 360 px y una meta con arco; se salta con un toque en la escena, el botón «Saltar», Espacio, ↑ o W usando el salto sintetizado `jump` de Web Audio. Tocar un obstáculo no es fracaso: el obstáculo sale despedido, suena `pop`, el salto rebota y el contador avanza igual; superarlo limpio suma al cómputo interno y suena `correct`. Al cruzar la meta se frena el desplazamiento, se lanza confeti y un panel felicita con «Otra vuelta» (reinicia el circuito) y «Salir» (vuelve al patio); la sesión se guarda una sola vez como `mg-pt-carrera`, `area: 'recreacion'`, `stars: 0`, sin tocar estrellas ni habilidades del perfil. El catálogo gana la entrada en `PATIO_GAMES`/`RECREATIONAL_MINIGAMES` y el icono `run.svg` se verifica en `verify-icons`; el botón «Saltar» y la instrucción visible mantienen el juego comprensible con audio apagado. Sonda `.verify-carrera/` (estación en el patio con aviso, apertura con E, «Escuchar», salto con toque, botón y tecla, tope sin fracaso, meta, guardado en IndexedDB, «Otra vuelta» y regreso al patio); 238 tests, typecheck, build, iconos, presupuesto (23.92 MiB), packs y e2e en verde; SW v61. Siguiente en orden: PT-03 «La pelota viajera».

Avance (2026-12-17): PT-03 «La pelota viajera» (`pt-pelota`, escena `Pelota`) publica la tercera estación recreativa del patio con escena procedural y sin assets pesados: el patio suma el punto caminable `patio-ball` (17.4, 12.4; icono nuevo `ball.svg`, `icon-ball` en Phaser y en `UiIconIdSchema`) que pausa el mundo y abre la escena con «Salir», contador de aciertos, «Escuchar» (voz es-MX) y botón «Lanzar». El niño lanza con un toque en cualquier punto del patio (apuntado simple) o con el botón «Lanzar» / Espacio, que recorre los objetivos en orden; la pelota viaja en arco desde la mano del avatar y vuelve sola a la mano después de cada tiro. Hay tres objetivos grandes dibujados por código —aro naranja colgante, canasta azul y tablero con estrella morada— con margen de acierto generoso: si el toque cae sobre un objetivo, la pelota lo acierta y suma al contador con sonido `pop`, destello y pulso del objetivo; cada tercer acierto suena `star` y lanza confeti. Si el toque cae fuera, la pelota aterriza en el piso con polvo y sonido `bounce` y regresa, sin mensaje ni penalización de fracaso; no hay cronómetro ni eliminación. La sesión se guarda una sola vez al salir como `mg-pt-pelota`, `area: 'recreacion'`, `stars: 0`, `rounds` igual a lanzamientos y `correct` igual a aciertos, sin tocar estrellas ni habilidades del perfil. El catálogo gana la entrada en `PATIO_GAMES`/`RECREATIONAL_MINIGAMES` (con `verify-icons` cubriendo `ball.svg`) y los sonidos `throw` y `bounce` se sintetizan con Web Audio. Sonda `.verify-pelota/` (estación en el patio con aviso, apertura con E, «Escuchar», toque directo al aro, botón «Lanzar» a la canasta, tiro al piso sin fracaso, Espacio a la estrella con tercer acierto, guardado en IndexedDB y regreso al patio); 238 tests, typecheck, build, iconos, presupuesto (23.93 MiB), packs, e2e, layout, contraste, movimiento, audio y offline en verde; SW v62. Siguiente en orden: PT-04 «Rayuela mágica».

Avance (2026-12-17): PT-04 «Rayuela mágica» (`pt-rayuela`, escena `Rayuela`) añade la cuarta estación recreativa del patio, procedural y sin assets nuevos: el patio suma el punto caminable `patio-hopscotch` (14.6, 12.2; icono nuevo `hopscotch.svg` e `icon-hopscotch` en Phaser y en `UiIconIdSchema`) que pausa el mundo y abre la escena con «Salir», contador `0/10`, «Escuchar» (voz es-MX) y botón «Saltar». La rayuela es una rejilla de diez cuadros pastel numerados del 1 al 9 más CIELO con estrella dorada, dibujada por código; el avatar empieza junto al cuadro 1 y el siguiente cuadro siempre brilla con contorno amarillo y estrella flotante. Cada turno avanza con un toque en el cuadro que brilla, con el botón «Saltar» o con Espacio/Enter: el avatar salta en arco con animación y sombra que se encoge, suena `jump` y el contador suma; tocar otro cuadro solo suena `bounce` y pulsa la pista sin avanzar ni penalizar, y tocar fuera de la rejilla no hace nada (sin fracaso ni cronómetro). Al llegar a CIELO se oculta la pista, suena `celebrate`, cae confeti y un panel felicita con «Otra vuelta» y «Salir»; la sesión se guarda una sola vez como `mg-pt-rayuela`, `area: 'recreacion'`, `stars: 0`, `rounds` y `correct` iguales a cuadros superados, sin tocar estrellas ni habilidades del perfil, y no se guarda una sesión vacía si se sale sin saltar. El catálogo gana la entrada en `PATIO_GAMES`/`RECREATIONAL_MINIGAMES` (con `verify-icons` cubriendo `hopscotch.svg`). Sonda `.verify-rayuela/` (estación en el patio con aviso, apertura con E, «Escuchar», salto al cuadro 1 con toque, toque equivocado sin avance, cuadros 2 y 3, resto con «Saltar» hasta CIELO, guardado en IndexedDB, «Otra vuelta» sin duplicar sesión y regreso al patio); 238 tests, typecheck, build, iconos, presupuesto (23.94 MiB), packs, e2e, layout, contraste, movimiento, audio y offline en verde; SW v63. Siguiente en orden: PT-16 «La torre más alta».

Avance (2026-12-17): PT-16 «La torre más alta» (`pt-torre`, escena `Torre`) suma la quinta estación recreativa del patio, procedural y sin assets nuevos: el patio agrega el punto caminable `patio-tower` (18.6, 10.6; icono nuevo `tower.svg` e `icon-tower` en Phaser y en `UiIconIdSchema`) que pausa el mundo y abre la escena con «Salir», contador `0/8`, «Escuchar» (voz es-MX) y botón «Colocar». Ocho bloques pastel con motivos (estrella, círculo, triángulo y cuadrado) y anchos variados esperan apilados sobre una alfombra del patio; el bloque siguiente se balancea suavemente sobre la torre (empieza centrado y oscila ±112 px) y cae al tocar la escena, pulsar «Colocar» o con Espacio/Enter. El apilado usa reglas estables y sin fracaso: el bloque se alinea con un desfase máximo de ±14 px, suena `stack`, la torre se balancea brevemente y el contador avanza; cada cuatro bloques suena `star`; nunca se cae ni se pierde la torre. Al colocar el octavo bloque suena `celebrate`, cae confeti y un panel felicita con «Otra vuelta» y «Salir»; la sesión se guarda una sola vez como `mg-pt-torre`, `area: 'recreacion'`, `stars: 0`, `rounds` y `correct` iguales a bloques colocados, sin tocar estrellas ni habilidades del perfil y sin guardar una sesión vacía si se sale sin colocar bloques. El catálogo gana la entrada en `PATIO_GAMES`/`RECREATIONAL_MINIGAMES` (con `verify-icons` cubriendo `tower.svg`) y el sonido `stack` se sintetiza con Web Audio. Sonda `.verify-torre/` (estación en el patio con aviso, apertura con E, «Escuchar», primer bloque con toque, segundo con Espacio, bloques 3 a 8 con «Colocar», panel final, guardado en IndexedDB, «Otra vuelta» sin duplicar sesión y regreso al patio); 238 tests, typecheck, build, iconos, presupuesto (23.95 MiB), packs, e2e, layout, contraste, movimiento, audio y offline en verde; SW v64. Siguiente en orden: PT-06 «El escondite».

Avance (2026-12-17): PT-06 «El escondite» (`pt-escondite`, sin escena propia: adaptación de exploración en el mundo) cierra la Fase 10 con el sexto juego recreativo del patio. El patio suma la estación caminable `patio-hide` (9.0, 13.4; icono nuevo `search.svg` e `icon-search` en Phaser y en `UiIconIdSchema`) que al interactuar inicia una búsqueda en la que seis objetos quedan ocultos con un destello suave por seis zonas de la escuela: pelota en el patio (16.4, 9.4), osito en la entrada (9.4, 9.2), brotes en el huerto (15.5, 5.5), pincel en artes (16.0, 9.6), libro en 2.º C (7.6, 10.2) y estrella en el English corner (6.6, 9.4), datos en `HIDDEN_OBJECTS` (`packages/game-data/src/escondite.ts`) validados por test sobre suelo caminable. El estado de la búsqueda vive fuera de `WorldScene` (`hideSeek.ts`) para sobrevivir a los cambios de zona: mientras está activa, `WorldScene` dibuja cada objeto con su icono, sombra y destello sin burbuja ni etiqueta, y al acercarse muestra el aviso «Encontrar …» para recogerlo con E o el botón Interactuar; cada hallazgo suena `pop`, lanza un destello dorado y actualiza un HUD fijo bajo el perfil («El escondite · 1/6») con botón «Salir». Al completar los seis suena `celebrate`, se cierra la búsqueda, se guarda la sesión `mg-pt-escondite` (`area: 'recreacion'`, `stars: 0`, `rounds`/`correct` = objetos encontrados) y un panel felicita con «Seguir explorando»; el botón «Salir» también termina y guarda la sesión parcial (sin guardar si no se encontró ninguno) sin penalizar ni cronometrar. El catálogo gana `pt-escondite` en `PATIO_GAMES` con `inWorld: true` y `RECREATIONAL_MINIGAMES`, y `WorldScene` abre los juegos `inWorld` sin lanzar escena aparte. Sonda `.verify-escondite/` (estación en el patio con aviso, inicio con E y voz es-MX, recorrido por las seis zonas con su objeto oculto y aviso, hallazgo con HUD 1/6, panel final y guardado de 6/6, cierre del panel, segunda ronda con un objeto y salida con el botón «Salir» que guarda 1/1); 239 tests, typecheck, build, iconos, presupuesto (23.96 MiB), packs, e2e, layout, contraste, movimiento, audio y offline en verde; SW v65. Con PT-06 queda completa la Fase 10 (6 juegos del patio). Siguiente: Fase 11, NS-01 «Guardianes del jardín».

### Fase 10.5 — Espacio y personalización para nuevas familias (1 a 2 semanas, prioritaria)

Nace de la decisión 2026-12-18 (§4.7) al quedarse el paquete base en 23.96/24 MiB y antes de presentar el juego a otras familias.

Entregables:
- **Audio comprimido:** convertir los 184 WAV de voz (16 kHz mono) a Opus 24–48 kbps con script por lotes y actualizar manifiestos; verificar calidad, `verify:audio`, e2e y offline; definir respaldo AAC/M4A si iOS no reproduce el formato elegido.
- **Pack `cuentos`:** sacar las 55 escenas de cuentos del paquete base (o re-codificarlas) con descarga bajo demanda, estado en Ajustes/panel y caché offline del SW; el taller conserva portadas ligeras en base.
- **Carga de arte por zona / pack `reparto`:** fondos y hojas de personajes no usadas fuera del precache; recomprimir `huerto.webp` y `cancha.webp` y hojas grandes.
- **Perfil liviano:** migrar `mascotImage` de data URL PNG (hasta 1.5 MB) a WebP ≤256 px o referencia a blob local/R2; compatibilidad con perfiles y respaldos existentes.
- **Pack `avatares` y personalizador:** 16–24 looks curados nuevos con diversidad (ImageGen u otro modelo de imagen con saldo; PixelLab opcional para animar) y ampliación del personalizador procedural con opciones de bajo peso.
- **Documentar proveedor y costos:** decidir modelo de imagen/PixelLab, cuota y consentimiento parental para el flujo opt-in del estudio de avatares.
- **Sin Neon para assets:** mantener assets en packs estáticos; R2/IndexedDB para medios generados y D1 para datos cifrados. Neon queda como evaluación opcional solo para datos estructurados si el panel multi-familia lo requiere.

Criterios de aceptación: el paquete base queda con **≥10 MiB de margen** (objetivo ~6–9 MiB tras audio Opus + pack de cuentos + carga por zona), la batería completa sigue en verde, el juego sigue funcionando offline tras descargar packs y una familia nueva puede elegir o generar un avatar sin engordar el base ni exponer datos de menores. Después se retoma la Fase 11 (NS-01) con el contenido nuevo en packs.

Avance (2026-12-18): Fase 10.5 P0 ejecutada. **Audio Opus:** los 184 clips WAV de 16 kHz mono se convirtieron a WebM/Opus (32 kbps voz, 48 kbps sfx, 64 kbps música y ambiente) con `scripts/convert-audio-to-opus.mjs` (`pnpm audio:opus`), pasando de 11.98 MiB a **1.95 MiB** (-10.03 MiB, -84 %); `assets/manifest.json` apunta a los `.webm`, los WAV originales quedan respaldados en `.art-source/audio-wav` (no versionado) y `AudioService` añade una caché LRU de 16 elementos `HTMLAudioElement` ya decodificados para evitar latencia repetida; una sonda reprodujo un clip Opus real hasta `ended`. **Pack `cuentos`:** las 55 escenas se re-codificaron a 768×432 WebP calidad 70 (2.95 MiB, tope 3.5 MiB) en `packs-src/cuentos` y `public/packs/cuentos` mediante `scripts/prepare-story-pack.mjs`; salieron del paquete base y `assets/story-placeholder.svg` queda como marcador. `StoryExperience` comprueba el estado instalado (apertura inmediata si ya está) o lo descarga al primer uso con pantalla de progreso, `ensurePack` baja en 6 descargas paralelas, las escenas del cuento activo se precargan y el lector/portada usan `/packs/cuentos/story/<id>.webp`; `packState` registra `cuentos`, Ajustes lo muestra en «Paquetes de contenido», `lectura-historia` (story-order) carga las escenas del pack y usa el marcador si falta, y `verify-offline` confirma 55/55 escenas disponibles sin conexión tras la descarga. **Personalización confirmada:** el personaje del mundo usa el look del perfil con 6 peinados (nuevo `rizos`), 7 colores de cabello, 4 tonos de piel, 2 prendas × 2 colores institucionales y 3 partes de abajo azul, más 5 accesorios; la ropa sigue siendo solo blusa/playera azul o blanca y falda/short/pantalón azul. **PixelLab (clave de `workers/aventura-api/.dev.vars`):** la API reportó 2 generaciones disponibles (la recarga de 20 créditos se reflejó como 2 generaciones) y se usaron ambas en `/v2/create-image-pixflux` para generar `gal-rizos` (niña, piel bronce, rizos negros, blusa blanca, falda azul, moño) y `gal-crespo` (niño, piel bronce, rizos castaños, playera blanca, short azul), normalizados con `pixellab-sheets.mjs`; la galería pasa a 10 diseños (5 niñas y 5 niños), el personalizador procedural suma `rizos` y la rejilla de la galería se ajusta a 6 fichas por personaje. Resultado: base **8.85 MiB** (15.15 MiB de margen), SW v66, 239 tests, typecheck, build, iconos, presupuesto, packs, audio, movimiento, contraste, layout, e2e, offline y sondas `.verify-cuentos/` y `.verify-galeria/` en verde. Pendiente de Fase 10.5: decidir pack `avatares` curado adicional y flujo opt-in de estudio de avatares. **Añadido de control parental (2026-12-18):** pestaña «Tiempo» en el panel de adultos con límite 5/10/30/personalizado (1-240) y bloqueo real al agotarse, documentado en §4.9; sin assets nuevos, base **8.87 MiB** (15.13 MiB de margen), SW v68.

### Fase 11 — Mundo vivo, colecciones y creación (3 semanas)

- NS-01, NS-04, NS-05 y HC-01, HC-05, HC-06 (6 juegos; recorte 2026-12-15) con revisión pedagógica previa a publicación.
- Álbum de descubrimientos, diario ampliado y colecciones.
- Fotografía ficticia y editor de dibujos (reutilizable en creación libre).
- Mascota compañera y primeras actividades cooperativas por turnos.

Criterios: fichas con imagen, nombre, descripción breve y audio; creaciones guardadas localmente; sin datos fuera del dispositivo.

### Fase 12 — Calidad, pedagogía y publicación (2 a 3 semanas)

- Recomendador determinista y repaso espaciado visible en el panel.
- Panel parental 2.0: progreso por campo formativo, exploración, recreación y sugerencias para casa.
- Pruebas de accesibilidad, rendimiento en Android/Windows, revisión pedagógica y de contenidos.
- Publicación de la versión 3.0 y actualización de packs.

Criterios: batería completa en verde, packs verificados, sin errores bloqueantes, documentación de versión.

**Duración total estimada:** 14 a 19 semanas con un desarrollador apoyado por IA, sujeta a la disponibilidad de proveedores de arte y a la revisión pedagógica externa.

---

## 6. Priorización

### P0 — Núcleo de la expansión

- Framework de minijuegos y paquetes de contenido.
- Progresión de cinco estados con migración y evidencias.
- Lenguaje II (LM-01 a LM-10).
- Matemáticas II (MT-01 a MT-10) y Ciencia I (CI-01, CI-03, CI-04, CI-07).
- Patio recreativo v1 (PT-01, PT-03, PT-04, PT-06, PT-07, PT-16 y sus estaciones).
- Compatibilidad offline por pack.

### P1 — Importante

- Naturaleza, comunidad y socioemocional (NS-01, NS-04, NS-05 y HC-01, HC-05, HC-06).
- Álbum, diario y colecciones.
- Cooperación por turnos.
- Panel parental 2.0 y recomendaciones.
- Fotografía ficticia y editor de dibujos.
- Mascota.

### P2 — Futuro

- Conjuntos de ropa adicionales para la galería (sujetos a proveedor).
- Misiones de temporada y paquetes culturales.
- Nuevos mundos, personajes y packs educativos.
- Asset Factory 2.0 completa con generación por lotes y control de consistencia.

Catálogo retirado del alcance 3.0 (no planificado): CI-02, CI-05, CI-06; NS-02, NS-03, NS-06, NS-07; HC-02, HC-03, HC-04; PT-02, PT-05, PT-08, PT-09, PT-10, PT-11, PT-12, PT-13, PT-14, PT-15, PT-17 y PT-18.

---

## 7. Presupuesto de contenido

| Paquete | Tope | Contenido |
|---|---|---|
| Base | 24 MB | Mundo, 16 actividades, reparto, audio esencial. Estado 2026-12-21 tras Fase 10.5, §4.9 y §4.10: **10.24 MiB** (audio Opus 2.16, fondos 2.27, personajes 3.00, resto 2.75); cuentos fuera a pack |
| `lenguaje-2` | 2.5 MB | Bancos de palabras, sílabas, rimas, escenas, audio de instrucciones |
| `mate-2` | 1.5 MB | Mercado, mapa, reloj, figuras compuestas |
| `ciencia` | 2.5 MB | Laboratorio de colores, flota o se hunde, clima, cadena de la naturaleza, audio |
| `mundo-vivo` | 3.5 MB | Comunidad, emociones, rutinas, pedir ayuda, fichas de álbum, audio |
| `patio` | 3.5 MB | Carrera de obstáculos, pelota, rayuela, escondite, burbujas, torre (escenas procedurales; tope de reserva para música e ilustraciones opcionales) |
| `cuentos` | 3.5 MB | **Publicado 2026-12-18:** 55 escenas WebP 768×432 (~2.95 MiB) fuera del paquete base; descarga automática al abrir Cuentos y desde Ajustes, caché offline |
| `avatares` (propuesto Fase 10.5) | 3.5 MB | 16–24 looks curados de galería (~65 KB por hoja) para nuevas familias; base no crece |
| `reparto` (opcional) | 3.5 MB | Hojas de personajes no jugables por zonas si se sacan del precache base |

Reglas: ningún pack se precarga sin uso; el instalado total puede llegar a ~38–45 MB, pero la primera carga se mantiene bajo 24 MB (objetivo tras Fase 10.5: base ~6–9 MiB). El CI bloquea cualquier crecimiento del paquete base. Los juegos del patio no dependen de assets pesados: sus escenas se dibujan por código y viajan en el paquete base sin superar el tope. Los binarios curados viajan como archivos estáticos con hash (Pages/R2); los medios generados por familia van a R2/IndexedDB con solo metadatos/referencias en D1 (o Neon si se adopta para datos estructurados, nunca para assets).

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| El paquete base supera 24 MB o queda sin margen | Pipeline de packs y guardián de tamaño en CI; Fase 10.5 ejecutada: audio Opus (-10.03 MiB), pack `cuentos` (-5.17 MiB) y galería ampliada, base en 8.85 MiB (15.15 MiB de margen); ningún contenido nuevo de Fase 11 va al base |
| Audio desborda presupuesto | Clips cortos, TTS de respaldo, evaluación de compresión, música solo en patio. Decisión 2026-12-18: Opus 24–48 kbps para voz con prueba de calidad y respaldo AAC/M4A si hace falta |
| El catálogo ampliado genera scope creep | Catálogo pendiente recortado a 16 juegos (2026-12-15); entregas por pack; los 22 retirados quedan fuera del alcance 3.0 |
| Proveedores de arte sin saldo | Pipeline ImageGen local y Pollinations probados; galería de 50 avatares publicada (20 con Pollinations, saldo restante USD 0.288); PixelLab sigue sin generaciones (HTTP 402) y Layer.ai con 0 Creative Units; los juegos del patio no requieren arte nuevo (escenas procedurales). Plan §4.7: ampliar con otro modelo cuando haya saldo y, si hay créditos, animar con PixelLab; el personalizador procedural y la galería actual son el respaldo |
| Personalización insuficiente para nuevas familias | Galería actual de 8 diseños estáticos + procedural limitado. Mitigación §4.7: pack `avatares` de 16–24 looks curados, más opciones procedurales sin peso y estudio opt-in con PIN parental, cuota y WebP en R2/IndexedDB |
| Imágenes generadas inflan perfil, sync o base | `mascotImage` actual es PNG base64 de hasta 1.5 MB. Migrar a WebP ≤256 px o blob en R2/IndexedDB con referencia en perfil; límites de sync; nunca binarios en Neon/D1 ni assets del juego en Postgres |
| Neon añade complejidad sin resolver espacio | No usar Neon para assets: packs estáticos en Pages/R2 y caché del SW; evaluar Neon solo para datos estructurados/analítica si el panel multi-familia lo exige, con Hyperdrive/driver HTTP desde el Worker y una sola fuente de verdad |
| Contenido cultural o pedagógico incorrecto | Revisión pedagógica obligatoria para HC-05 y HC-06; NS-02, NS-03 y NS-07 se retiraron por su revisión cultural externa |
| Dificultad excesiva | Progresión por habilidad y niveles 1–4 ya existentes |
| Rendimiento en Android | Escenas recreativas ligeras, packs a demanda, presupuesto por escena |
| Descargas que rompen el offline | `pack.json` con hash y versión; el SW sirve solo packs completos |
| Comparación entre hermanos | Progreso individual, cooperación y sin clasificaciones |

---

## 9. Métricas de éxito

- Habilidades practicadas y consolidadas por variedad de actividades, no por repetición.
- Recuperación de habilidades previas en repasos.
- Variedad de packs usados y juegos favoritos.
- Exploración del patio y participación voluntaria.
- Comprensión de instrucciones con audio apagado.
- Carga inicial ≤ 24 MB; instalación completa ≤ 40 MB.
- Funcionamiento offline después de descargar un pack.
- Cero errores bloqueantes y batería de verificación en verde.

---

## 10. Definición de terminado (por minijuego)

1. Contrato `MinigameDefinition` con área, habilidades, nivel, pack, recursos y audio.
2. Renderizador con introducción, instrucción visual, ronda, feedback y salida.
3. Resultados por habilidad guardados y visibles en el panel.
4. Funciona sin conexión tras descargar su pack.
5. Instrucciones comprensibles con audio apagado.
6. Sin fracaso, castigos ni temporizadores obligatorios en actividades recreativas.
7. Recursos con licencia y validación visual.
8. Pruebas unitarias y de recorrido.
9. Revisión de contenido (pedagógica y cultural cuando aplique).
10. Dentro del presupuesto de su pack.

---

## 11. Anexo A — Asignación de fases

| Fase | Juegos y entregables |
|---|---|
| 7 | Framework, packs, progresión 2.0, piloto LM-06 |
| 8 | LM-01 a LM-10 |
| 9 | MT-01 a MT-10, CI-01, CI-03, CI-04, CI-07 |
| 10 | PT-07 (piloto), PT-01, PT-03, PT-04, PT-06, PT-16 |
| 10.5 | Espacio y personalización (decisión 2026-12-18): audio Opus, pack `cuentos`, carga por zona, perfil liviano, pack `avatares`, proveedor de imagen y flujo opt-in |
| 11 | NS-01, NS-04, NS-05, HC-01, HC-05, HC-06; álbum, diario, colecciones, foto, dibujo, mascota, cooperación |
| 12 | Recomendador, panel 2.0, accesibilidad, rendimiento, publicación |
| P2 | Conjuntos de galería; temporadas; catálogo retirado (CI-02, CI-05, CI-06; NS-02, NS-03, NS-06, NS-07; HC-02, HC-03, HC-04; PT-02, PT-05, PT-08 a PT-15, PT-17, PT-18) |

---

## 12. Referencias pedagógicas

Las mismas del anexo de expansión:

1. SEP. Programa de Estudio para la Educación Preescolar: Programa Sintético de la Fase 2, 2024.
2. SEP. Materiales de apoyo para la apropiación del Plan y Programas de Estudio 2022.
3. SEP y UNICEF. Materiales de Habilidades para la Vida.
4. American Academy of Pediatrics. Recursos de desarrollo infantil y juego.

Cada minijuego registrará campo formativo, contenido, proceso de desarrollo de aprendizaje, habilidad, objetivo, mecánica y criterio de evaluación.

**Nota de alcance:** este documento es una guía de diseño de producto y no sustituye la planeación docente ni una evaluación profesional del desarrollo infantil.
