export interface Env {
  AI?: Ai;
  DB?: D1Database;
  MEDIA?: R2Bucket;

  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  ELEVENLABS_API_KEY?: string;
  PIXELLAB_API_KEY?: string;
  PROXY_TOKEN?: string;

  ALLOWED_ORIGINS?: string;

  GEMINI_TEXT_MODEL?: string;
  GEMINI_TEXT_FALLBACK_MODEL?: string;
  CLOUDFLARE_TEXT_MODEL?: string;
  GROQ_TEXT_MODEL?: string;

  GEMINI_IMAGE_MODEL?: string;
  GEMINI_IMAGE_FALLBACK_MODEL?: string;
  CLOUDFLARE_IMAGE_MODEL?: string;

  ELEVENLABS_MODEL?: string;
  PIXELLAB_MODEL?: string;
}
