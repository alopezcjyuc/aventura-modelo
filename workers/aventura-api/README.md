# aventura-api

Worker de Cloudflare para Aventura Modelo: cuentos con IA, mascota, familias, sincronización cifrada, cuota, CORS y esquema D1/R2.

## Rutas

| Método | Ruta | Estado |
| --- | --- | --- |
| GET | `/` y `/health` | Estado, proveedores configurados y límites |
| POST | `/v1/story/generate` | Genera texto con la cadena de proveedores y cae a plantilla larga si todos fallan |
| POST | `/v1/mascot/generate` | Genera la mascota PNG con PixelLab (`pixflux`) |
| POST | `/v1/story/cover` | Valida y responde `503`/`501` (pendiente) |
| POST | `/v1/tts` | Valida y responde `503`/`501`; la narración usa la voz del navegador |
| POST | `/v1/family/create` | Crea la familia y devuelve el token del dispositivo |
| POST | `/v1/family/link` | Enlaza un dispositivo con el código familiar |
| POST | `/v1/family/rotate` | Rota el código y revoca los tokens anteriores |
| POST | `/v1/family/leave` | Revoca el dispositivo |
| POST | `/v1/sync/push` | Sube registros cifrados con LWW |
| GET | `/v1/sync/pull` | Baja registros cifrados por cursor |

Los errores usan `{ error: { code, message, details? } }`. Los códigos estables son `invalid_request`, `invalid_json`, `unsupported_media_type`, `payload_too_large`, `origin_not_allowed`, `invalid_scene`, `story_limit_reached`, `provider_not_configured`, `provider_unreachable`, `provider_error`, `provider_invalid`, `storage_not_configured` y `not_implemented`.

## Generación de cuentos

1. El Worker valida el cuerpo, las escenas y la cuota antes de llamar a un proveedor.
2. Prueba en orden Gemini `gemini-4-hydrogen`, Gemini `gemini-3.8-flash`, Cloudflare Workers AI `@cf/meta/llama-4-scout-17b-16e-instruct` y Groq `openai/gpt-oss-120b`.
3. Cada respuesta se parsea como JSON estricto, se valida contra el esquema y contra las reglas de longitud (30–75 palabras por página, 150–550 en total), escenas, marcadores `{{protagonist}}`/`{{companion}}` y lista de bloqueo.
4. Si ningún proveedor entrega un cuento válido, responde `source: "template"` con una plantilla larga del tema, conservando las escenas pedidas por el cliente.
5. Registra el evento de cuota con proveedor, modelo y estado; nunca guarda el texto ni nombres.

La portada con Gemini queda pendiente. La narración definitiva es la voz del navegador; `/v1/tts` sigue deshabilitado.

## Avatar

`POST /v1/mascot/generate` recibe `{ characterId, description }`, llama a PixelLab `generate-image-pixflux` (192×192, fondo transparente) y devuelve `{ image, mime: "image/png", model }`. El cliente guarda el PNG como `mascotImage` en el perfil y solo lo envía dentro del registro cifrado de sincronización. En la interfaz este personaje se llama «Avatar».

## Configuración

Los valores no secretos viven en `wrangler.toml`. Los secretos se cargan con `wrangler secret put` y nunca se escriben en el repositorio, en logs ni en exportaciones. Para desarrollo local copia `.dev.vars.example` como `.dev.vars` (ignorado por git).

```bash
pnpm install
pnpm --filter aventura-api typecheck
pnpm test
pnpm --filter aventura-api dev
```

Secretos (solo nombres):

```bash
pnpm --filter aventura-api exec wrangler secret put GEMINI_API_KEY
pnpm --filter aventura-api exec wrangler secret put GROQ_API_KEY
pnpm --filter aventura-api exec wrangler secret put PIXELLAB_API_KEY
pnpm --filter aventura-api exec wrangler secret put ELEVENLABS_API_KEY
```

Cloudflare Workers AI usa el binding `AI` y no necesita clave. Si no hay ningún proveedor de texto, la ruta responde `503` y el cliente crea la plantilla localmente.

D1 y R2:

```bash
pnpm --filter aventura-api exec wrangler d1 create aventura
pnpm --filter aventura-api exec wrangler r2 bucket create aventura-media
pnpm --filter aventura-api exec wrangler d1 migrations apply aventura --local
pnpm --filter aventura-api exec wrangler d1 migrations apply aventura --remote
```

## Cuota

- 1 cuento generado con IA por perfil y día natural.
- 5 cuentos generados con IA por perfil y semana (lunes a domingo).
- Zona horaria `America/Mexico_City`.
- Se aplica antes de llamar al proveedor y devuelve `429` con `Retry-After`.
- Los cuentos de plantilla local no consumen cuota. El respaldo del servidor (`template-fallback`) sí registra el evento.

## Privacidad

- El cliente nunca envía nombres reales: los textos usan los marcadores `{{protagonist}}` y `{{companion}}`, y la clave de perfil es aleatoria y local.
- La sincronización familiar es de extremo a extremo: D1 solo guarda `ciphertext`; la clave se deriva del código familiar en el dispositivo.
- Las familias guardan únicamente el hash del código; los dispositivos, únicamente el hash del token.
- Los eventos de cuota registran perfil, fecha, proveedor y modelo; no registran el contenido del cuento.
- Las claves de proveedores viven solo como secretos del Worker. El juego nunca las recibe.
