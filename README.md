# bowling_list_maker

Applicazione per la gestione degli ordini di magazzino riallineata alla struttura di `bowlingverona`:

- `app/`: root Next.js App Router
- `app/api/`: API esposte da Next
- `server/`: servizi condivisi e integrazione Supabase
- `frontend/src/`: sorgenti UI riusati dalla root Next, senza piu la vecchia build Vite

## Sviluppo locale

```bash
npm install
npm run dev
```

## Configurazione ambiente

Crea un file `.env` a partire da `.env.example` e configura:

- `SUPABASE_URL`: URL del progetto Supabase
- `SUPABASE_SERVICE_ROLE_KEY`: chiave server-side principale
- `SUPABASE_SECRET_KEY`: alias compatibile per la chiave server-side
- `SUPABASE_ANON_KEY`: chiave anonima
- `SUPABASE_PUBLISHABLE_KEY`: alias compatibile per il client pubblico

## Build produzione

```bash
npm run build
npm run start
```

## Struttura

- `app/page.tsx`: entrypoint Next che monta l'applicazione client esistente
- `app/api/[...path]/route.ts`: route handler Next per tutti gli endpoint `/api/...`
- `server/services/`: logica business e accesso a Supabase
- `server/scripts/`: seed cataloghi e migrazione da SQLite legacy
- `public/`: asset statici Next, incluse le icone prodotto generate
- `database/seeds/`: sorgenti dati per seed e cataloghi iniziali
- `supabase/migrations/20260707173000_initial_schema.sql`: schema iniziale

Il frontend continua a usare il base path `/api`, quindi non sono richieste modifiche lato UI per il passaggio a Next/Vercel.

## Cartelle Non Necessarie

Nella struttura attuale non servono piu:

- `frontend/dist`
- `dist`
- `backend/dist`

L'unico output di build di Next.js e `.next/`, generato automaticamente e non versionato.

## Script utili

```bash
npm run seed:beverages
npm run seed:kitchen
npm run migrate:legacy-sqlite
```

## Schema Supabase

- tabelle: `products`, `orders`, `order_items`, `settings`
- RLS abilitato su tutte le tabelle
- funzione SQL `reset_identity_sequences()` per riallineare le sequence dopo restore o migrazione legacy

## Backup e restore

- `GET /api/export/database`: esporta uno snapshot JSON completo di Supabase
- `POST /api/import/restore`: ripristina uno snapshot JSON completo
- l'interfaccia impostazioni usa backup/restore JSON invece del vecchio file `.sqlite`

## Come funziona la lista intelligente

- **Suggerimenti**: per ogni fornitore, le liste inviate o ricevute danno la quantità tipica (mediana delle ultime 5) e la frequenza di riordino. La logica è in `shared/suggestions.ts`.
- **Riuso**: una lista passata può essere copiata in una nuova bozza dallo storico o dalla schermata della lista.
- **Promemoria**: appuntamenti settimanali visibili in Home ed esportabili nel calendario del telefono (`.ics`), così l'avviso arriva anche ad app chiusa.
- **Appunti**: note rapide durante la settimana. Se citano un prodotto del catalogo, si aggiungono alla lista con un tocco.

Promemoria e appunti sono salvati nella tabella `settings`: non richiedono nuove migration e sono inclusi nel backup JSON.

## Accesso e sicurezza

- Il login usa gli utenti di Supabase Authentication. Configura `AUTH_SECRET` (almeno 32 caratteri) e `ALLOWED_EMAILS` (email autorizzate, separate da virgola) in `.env` e nelle variabili del deploy. Senza queste variabili l'app resta bloccata.
- Il database è raggiungibile solo dal server con la chiave segreta: i ruoli `anon` e `authenticated` non hanno permessi (`supabase/migrations/20261122160000_harden_security.sql`).
