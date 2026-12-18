import { env } from 'cloudflare:workers';

export function load() {
  return {
    turnstileSiteKey: env?.PUBLIC_TURNSTILE_SITE_KEY || ''
  };
}
