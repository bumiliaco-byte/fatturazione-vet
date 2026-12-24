# Fatturazione Ambulatorio Veterinario

Piccola applicazione web (un solo file HTML) per la fatturazione di un ambulatorio veterinario in regime forfettario:
nuova fattura con PDF, storico fatture, anagrafica clienti, tariffario modificabile e calcolo del codice fiscale.

**App online:** https://bumiliaco-byte.github.io/fatturazione-vet/

## Dove stanno i dati

L'app **non invia nessun dato su internet**. Clienti, tariffario e fatture sono nel file `dati.json`
di una cartella sul PC scelta al primo avvio (Impostazioni → *Scegli / cambia cartella*).
Nella stessa cartella l'app salva i PDF (`PDF\anno\`) e una copia di sicurezza giornaliera (`backup\`).

Questo repository contiene **solo il programma**: `dati.json`, PDF e backup sono esclusi da `.gitignore`
e non devono mai essere caricati qui.

## Requisiti

Microsoft Edge o Google Chrome (serve l'accesso alle cartelle del PC).
Dal menu del browser si può installare come app (*Installa Fatturazione*).

## File

| File | Cosa contiene |
|---|---|
| `index.html` | L'intera applicazione (incluse le librerie jsPDF e l'elenco dei comuni per il codice fiscale) |
| `sw.js` | Permette di aprire l'app anche senza internet |
| `manifest.webmanifest`, `icon-*.png` | Installazione come app |
| `CHANGELOG.md` | Storico delle versioni |

## Pubblicare una nuova versione

1. Modificare `index.html` e aggiornare `APP_VERSION` (in fondo al file).
2. Aggiungere una voce in `CHANGELOG.md`.
3. `git commit` + `git push`: GitHub Pages pubblica in 1-2 minuti.
4. Facoltativo: `git tag vX.Y.Z` e `gh release create vX.Y.Z` per segnare la versione.

Per tornare a una versione precedente: `git revert` del commit, oppure ripristinare `index.html` dal tag desiderato.
