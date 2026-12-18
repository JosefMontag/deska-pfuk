# Vytesáno do kamene

Webová aplikace ve SvelteKitu 3 pro Cloudflare Workers + Static Assets a databázi Cloudflare D1 (SQLite). Interaktivní galerie a editor návrhů nových nápisů na žulovou desku na Právnické fakultě UK v Praze.

## Lokální spuštění

1. Nainstaluj závislosti:
   ```bash
   npm install
   ```
2. Vytvoř lokální tajné proměnné:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
   V `.dev.vars` vyplň alespoň `ADMIN_TOKEN` a `HASH_SALT`.
3. Inicializuj lokální D1 databázi a vlož ukázková data:
   ```bash
   npm run db:init:local
   npm run db:seed:local
   ```
4. Sestav a spusť lokální náhled včetně D1 databáze (`workerd`):
   ```bash
   npm run preview
   ```

## Nasazení na Cloudflare (`*.workers.dev` nebo vlastní doména)

Nejnovější SvelteKit 3 + `@sveltejs/adapter-cloudflare` nasazuje web jako Cloudflare Worker se statickými soubory (`cf deploy`). Výchozí bezplatná adresa je `*.workers.dev` (případně lze napojit vlastní `.cz` doménu).

1. Přihlas se do Cloudflare CLI:
   ```bash
   npx cf auth login
   ```
2. Vytvoř produkční databázi D1 v EU a zapiš vrácené `uuid` do `cloudflare.config.ts`:
   ```bash
   npx cf d1 create --name deska-pfuk-db --jurisdiction eu
   ```
3. Nahraj schéma a úvodní data na vzdálenou databázi (nahraď `<ID>` svým ID databáze):
   ```bash
   npx cf d1 migrations apply <ID>
   ```
4. Nastav tajné proměnné pro produkci (`ADMIN_TOKEN`, `HASH_SALT` a volitelně `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `TELEGRAM_BOT_TOKEN`) a nasaď web:
   ```bash
   npm run deploy
   ```

## Kontrola náhledů pro sociální sítě

* Každý návrh na `/n/[id]` má vlastní Open Graph obrázek `1200x630` na adrese `/api/proposals/[id]/og.jpg`.
* Po nasazení můžeš funkčnost karet ověřit v nástrojích **Facebook Sharing Debugger** a **LinkedIn Post Inspector**.
