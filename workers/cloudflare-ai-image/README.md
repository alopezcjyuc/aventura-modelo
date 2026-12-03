# Worker: proxy de Cloudflare Workers AI (imágenes)

La REST API de Cloudflare (`api.cloudflare.com`) no permite llamadas desde el
navegador: el preflight `OPTIONS` responde `405` sin cabeceras CORS. Este Worker
llama a Workers AI con la binding `AI` y devuelve la imagen en base64 al Asset
Factory, sin exponer ningún token en el navegador.

## Requisitos

- Cuenta de Cloudflare con Workers AI habilitado.
- Node 18+ y `npx`.

## Desplegar

```bash
cd workers/cloudflare-ai-image
npx wrangler login          # una sola vez, abre el navegador
npx wrangler deploy
```

Al terminar, Wrangler imprime la URL del Worker, por ejemplo:

```
https://aventura-ai-image.TU-SUBDOMINIO.workers.dev
```

Pega esa URL en el Asset Factory → Configuración → **Cloudflare Workers AI →
URL del Worker**.

## Token opcional del proxy

El Worker usa la binding `AI`, así que no necesita una API key en el código ni
en el navegador. Si quieres que solo tu Asset Factory pueda usarlo:

```bash
npx wrangler secret put PROXY_TOKEN
```

Escribe un valor aleatorio largo. Después, en el Asset Factory, guarda el mismo
valor en **Token del proxy**. El Worker exige
`Authorization: Bearer <PROXY_TOKEN>`.

## Orígenes permitidos

En `wrangler.toml`, `ALLOWED_ORIGIN` vacío permite cualquier origen (cómodo en
local). En producción, fija el origen de tu Asset Factory:

```toml
[vars]
ALLOWED_ORIGIN = "https://tu-factory.example.com"
```

## Contrato

`POST /` con JSON:

```json
{
  "model": "flux-1-schnell",
  "prompt": "ilustración gouache...",
  "width": 1024,
  "height": 1024,
  "seed": 1234
}
```

Respuesta correcta:

```json
{ "image": "<base64>", "model": "flux-1-schnell" }
```

Errores: `{ "error": "..." }` con estado 400/401/413/429/502.

## Modelos

| id | Modelo | Notas |
| --- | --- | --- |
| `flux-1-schnell` | Black Forest Labs FLUX.1 schnell | Cuota diaria gratuita, 1024×1024, `steps` ≤ 8 |
| `lucid-origin` | Leonardo Lucid Origin | Modelo de socio, **de pago** (~$0.007 por 512 px), mejor calidad |
| `stable-diffusion-xl-lightning` | ByteDance SDXL Lightning | Rápido, tamaños ajustables |
| `dreamshaper-8-lcm` | Lykon DreamShaper 8 LCM | Estilo ilustrado, tamaños ajustables |

El campo `model` acepta tanto el id corto (`flux-1-schnell`) como el id completo
de Workers AI (`@cf/black-forest-labs/flux-1-schnell`); el Asset Factory envía
el id completo.

`flux-1-schnell` ignora `width`/`height` porque genera 1024×1024 fijo. Para
otras proporciones usa `lucid-origin`, `stable-diffusion-xl-lightning` o
`dreamshaper-8-lcm`.

## Probar sin el navegador

```bash
curl -s https://aventura-ai-image.TU-SUBDOMINIO.workers.dev
# {"ok":true,"models":[...]}
```

## Privacidad

- No se registran prompts ni tokens en logs del Worker.
- El token de Cloudflare vive solo en la binding `AI` (cuenta) y, si lo usas,
  en el secreto `PROXY_TOKEN`.
- El Asset Factory envía los prompts únicamente a la URL de tu Worker.
