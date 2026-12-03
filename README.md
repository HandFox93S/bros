# BROS — Lavoretti locali a prezzo fisso & commissione 50/50

Web app MVP per il marketplace locale di servizi domestici e on-demand (**montaggio mobili, piccola idraulica, giardinaggio, pulizie casa e turnover case vacanza**).

## Caratteristiche principali
- **Prezzo fisso deciso da chi pubblica** (stile bacheca Subito + immediatezza Deliveroo): nessuna asta al ribasso.
- **Mediazione trasparente 50/50 (stile Airbnb)**: la commissione della piattaforma è divisa equamente tra Cliente e Bro, con protezione **Escrow** fino al completamento confermato.
- **Switch istantaneo Cliente / Bro**: permette di testare entrambi i lati del marketplace in pochi secondi (pubblicazione annuncio, candidatura, scelta del Bro, deposito Escrow simulato, chat diretta, sblocco pagamento e recensione).
- **Simulatore Business & Unit Economics**: vista dedicata per configurare live la fee (ibrida % + minimo, percentuale pura o fee fissa pura) e stimare GMV e ricavi mensili/annuali.

## Sviluppo locale
```bash
npm install
npm run dev
```

## Build & Deploy
- **GitHub Pages**: deploy automatico ad ogni push su `main` tramite `.github/workflows/deploy.yml`.
- **Cloudflare Pages**: collega il repo GitHub con build command `npm run build` e output directory `dist`.
- **Vercel**: importa il repo GitHub (configurato tramite `vercel.json`).
