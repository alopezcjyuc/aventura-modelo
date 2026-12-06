# aventura-api

Worker de Cloudflare para la Fase 0 de Aventura Modelo: contratos compartidos, cuota de cuentos, CORS y esquema D1/R2. Las rutas de generación responden `501` deliberadamente hasta que las fases 3 y 4 estén implementadas.

## Rutas

| Método | Ruta | Fase 0 |
| --- | --- | --- |
| GET | `/` y `/health` | Estado, proveedores configurados y límites |
| POST | `/v1/story/generate` | Valida, aplica cuota y responde `501` |
| POST | `/v1/story/cover` | Valida y responde `503`/`501` |
| POST | `/v1/tts` | Valida y responde `503`/`501` |
| POST | `/v1/family/create` | Valida y responde `503`/`501` |
| POST | `/v1/family/link` | Valida y responde `503`/`501` |
| POST | `/v1/sync/push` | Valida y responde `503`/`501` |
| GET | `/v1/sync/pull` | Valida y responde `503`/`501` |

Los errores usan `{ error: { code, message, details? } }`. Los códigos estables son `invalid_request`, `invalid_json`, `unsupported_media_type`, `payload_too_large`, `origin_not_allowed`, `story_limit_reached`, `provider_not_configured`, `storage_not_configured` y `not_implemented`.

## Cadena de proveedores

Texto:

1. Gemini `gemini-4-hydrogen` (primario).
2. Gemini `gemini-3.8-flash` (secundario).
3. Cloudflare Workers AI `@cf/meta/llama-4-scout-17b-16e-instruct`.
4. Groq `openai/gpt-oss-120b`.

Portada: Gemini `gemini-nano-banana-2.1` → `gemini-3.1-flash-image` → Cloudflare `@cf/black-forest-labs/flux-2-dev`.

Narración: ElevenLabs `eleven_multilingual_v2` con caché por hash de texto en R2.

## Configuración

Los valores de las variables se definen en `wrangler.toml`; los secretos se cargan con `wrangler secret put` y nunca se escriben en el repositorio, en logs ni en exportaciones.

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
pnpm --filter aventura-api exec wrangler secret put ELEVENLABS_API_KEY
```

Opcional: `PROXY_TOKEN` si se quiere exigir un token propio a los clientes.

D1 y R2:

```bash
pnpm --filter aventura-api exec wrangler d1 create aventura
pnpm --filter aventura-api exec wrangler r2 bucket create aventura-media
pnpm --filter aventura-api exec wrangler d1 migrations apply aventura --local
pnpm --filter aventura-api exec wrangler d1 migrations apply aventura --remote
```

Después de crear la base y el bucket, descomenta los bloques `[[d1_databases]]` y `[[r2_buckets]]` de `wrangler.toml` y define `ALLOWED_ORIGINS` con los dominios permitidos (separados por coma).

## Cuota

- 1 cuento generado con IA por perfil y día natural.
- 5 cuentos generados con IA por perfil y semana (lunes a domingo).
- Zona horaria `America/Mexico_City`.
- Los cuentos de plantilla sin IA no consumen cuota.
- La cuota se valida antes de llamar a cualquier proveedor y devuelve `429` con `Retry-After`.

## Privacidad

- El cliente nunca envía nombres reales: los textos usan los marcadores `{{protagonist}}` y `{{companion}}`.
- La sincronización familiar es de extremo a extremo: D1 solo guarda `ciphertext`; la clave se deriva del código familiar en el dispositivo.
- `families` guarda únicamente el hash del código; `family_devices` guarda únicamente el hash del token de dispositivo.
- Los eventos de cuota registran perfil, fecha, proveedor y modelo; no registran el contenido del cuento.
