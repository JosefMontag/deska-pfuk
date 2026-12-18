import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'deska-pfuk',
    compatibilityDate: '2026-01-01',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DB: bindings.d1({
        id: '11111111-1111-4111-8111-111111111111',
        name: 'deska-pfuk-db'
      }),
      ADMIN_TOKEN: bindings.secret(),
      HASH_SALT: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.text(''),
      PUBLIC_TURNSTILE_SITE_KEY: bindings.text(''),
      RESEND_API_KEY: bindings.text(''),
      NOTIFY_EMAIL: bindings.text(''),
      RESEND_FROM: bindings.text('Vytesáno do kamene <onboarding@resend.dev>'),
      TELEGRAM_BOT_TOKEN: bindings.text(''),
      TELEGRAM_CHAT_ID: bindings.text('')
    }
  }
});
