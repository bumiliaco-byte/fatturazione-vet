# Fatturazione Ambulatorio Veterinario

Piccola applicazione web (un solo file HTML) per la fatturazione di un ambulatorio veterinario in regime forfettario:
nuova fattura con PDF, storico fatture, anagrafica clienti, tariffario modificabile e calcolo del codice fiscale.

**App online:** https://bumiliaco-byte.github.io/fatturazione-vet/

## Account e dati

Ogni veterinario si registra con la propria email (conferma via email, recupero password via email).
Clienti, tariffario, fatture e impostazioni di ciascun account sono salvati su **Supabase**
(progetto `xxtftwydmzxsaagsaqpj`, regione Europa) nella tabella `archivi`: le regole RLS fanno sì che
ogni account legga e modifichi **solo il proprio** archivio. Lo schema è in `supabase/schema.sql`.

Un vecchio `dati.json` può essere caricato da Impostazioni → *Importa file dati (.json)*.
I PDF vanno nella cartella scelta in Impostazioni → *Cartella PDF* (sottocartelle `PDF\anno\`, scelta valida per ogni PC/browser,
solo Edge o Chrome); nella stessa cartella va il backup dei dati. Se non è scelta, PDF e backup vanno nella cartella Download.
Questo repository contiene **solo il programma**: file di dati, PDF e backup sono esclusi da `.gitignore`.

La chiave in `index.html` è la chiave *publishable* (pubblica per definizione); la sicurezza è data dalle regole RLS.

### Invio fatture via email

Il pulsante *✉ Invia* chiama la Edge Function `invia-fattura` (`supabase/functions/invia-fattura/index.ts`), che verifica
l'utente, registra l'invio (max 50 email in 24 ore per account, tabella `invii_email`) e spedisce il PDF tramite l'API di Brevo.
Segreti della funzione (Supabase → Edge Functions → Secrets): `BREVO_API_KEY`, `MITTENTE_EMAIL` (mittente verificato in Brevo).
"Verify JWT with legacy secret" è disattivato: la verifica dell'utente è nel codice della funzione.
Per aggiornarla: incollare il file nell'editor della funzione su Supabase e ripubblicare (o `supabase functions deploy invia-fattura`).

### Promemoria ai clienti

La sezione *Promemoria* invia al cliente un avviso per il prossimo appuntamento via WhatsApp (link `wa.me` con testo precompilato, l'invio lo conferma l'utente) o via email con la Edge Function `invia-promemoria` (`supabase/functions/invia-promemoria/index.ts`), che usa gli stessi segreti e lo stesso limite di 50 email/24 ore di `invia-fattura` (anche qui "Verify JWT with legacy secret" è disattivato).

### Database sempre attivo

Il piano gratuito di Supabase mette in pausa il progetto dopo 7 giorni senza utilizzo. L'automazione
`.github/workflows/keepalive.yml` chiama ogni 3 giorni la funzione `public.ping()` e si riattiva da sola
(GitHub disattiva i workflow pianificati dopo 60 giorni senza modifiche al repository).

## Requisiti

Un browser moderno. Dal menu del browser si può installare come app (*Installa Fatturazione*).

## File

| File | Cosa contiene |
|---|---|
| `index.html` | L'intera applicazione (incluse le librerie jsPDF e l'elenco dei comuni per il codice fiscale) |
| `supabase.js` | Libreria Supabase JS v2 (accesso e database) |
| `supabase/schema.sql` | Tabella, regole RLS e funzioni del database |
| `sw.js` | Permette di aprire l'app anche senza internet |
| `manifest.webmanifest`, `icon-*.png` | Installazione come app |
| `prova/` | Versione di prova (barra gialla) per testare le novità prima di copiarle in `index.html` |
| `CHANGELOG.md` | Storico delle versioni |

## Pubblicare una nuova versione

1. Modificare `index.html` e aggiornare `APP_VERSION` (in fondo al file).
2. Aggiungere una voce in `CHANGELOG.md`.
3. `git commit` + `git push`: GitHub Pages pubblica in 1-2 minuti.
4. Facoltativo: `git tag vX.Y.Z` e `gh release create vX.Y.Z` per segnare la versione.

Per tornare a una versione precedente: `git revert` del commit, oppure ripristinare `index.html` dal tag desiderato.
