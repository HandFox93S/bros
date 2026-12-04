# BROS Siracusa — Full-Stack Web App su Cloudflare Workers + D1

Marketplace locale di lavoretti a **prezzo fisso** con **commissione equa 50/50 stile Airbnb**, costruito per il lancio su **Siracusa e Ortigia** (pulizie turnover case vacanza, montaggio mobili, giardinaggio, piccola idraulica, elettricità, imbiancatura).

## Architettura Production-Ready (Cloudflare Free/5€)
- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 (servito da **Cloudflare Workers Static Assets** senza consumare invocazioni Worker).
- **Backend API:** **Hono** su Cloudflare Workers (`/api/*`), con **Observability (Logs + Traces)** già attiva in `wrangler.jsonc`.
- **Database reale:** **Cloudflare D1 (SQLite serverless)** con migrazioni SQL in `migrations/` (`users`, `sessions`, `tasks`, `applications`, `messages`, `reviews`, `platform_settings`).
- **Sicurezza & Auth:** password hashate con **PBKDF2-SHA256** (Web Crypto), sessioni `HttpOnly` salvate come hash SHA-256 in D1, numeri WhatsApp nascosti fino alla conferma Escrow.
- **Growth per battere i gruppi Facebook:** link condivisibile diretto per ogni annuncio (`/?annuncio=<id>`), tasto 1-click **Condividi su WhatsApp/Facebook** e supporto **Telegram Bot** per alert istantanei gratuiti ai Bro.

---

## Sviluppo locale (con D1 locale)
```bash
npm install
npm run db:migrate:local
npm run dev
```

## Lancio online su Cloudflare Workers + D1 (5 minuti)
1. **Aggiorna i permessi Wrangler** (per includere `workers:write` e `d1:write`):
   ```bash
   npx wrangler login
   ```
2. **Crea il database D1 reale su Cloudflare**:
   ```bash
   npx wrangler d1 create bros-db
   ```
   Copia il `database_id` restituito dentro `wrangler.jsonc` al posto di `00000000-0000-0000-0000-000000000000`.
3. **Applica schema e dati pilota Siracusa sul DB remoto**:
   ```bash
   npm run db:migrate:remote
   ```
4. **Pubblica online**:
   ```bash
   npm run deploy
   ```
5. *(Opzionale — Alert Telegram gratis ai Bro appena esce un nuovo annuncio)*:
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put TELEGRAM_CHAT_ID
   ```
