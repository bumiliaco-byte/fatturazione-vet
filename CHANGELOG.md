# Changelog

## 2.6.2 — 01/01/2027

- Nuovo ordine delle schede: Nuova fattura (in grassetto), Clienti, Tariffario, Promemoria, Codice fiscale, Storico fatture e Impostazioni (più discrete).
- Impostazioni protette: per entrare serve la password dell'account collegato.

## 2.6.1 — 01/01/2027

- Storico fatture: pulsante **🟢 WA** per inviare la fattura via WhatsApp (scarica il PDF e apre la chat con il messaggio pronto; il PDF va allegato nella chat).

## 2.6.0 — 01/01/2027

- Nuova sezione **Promemoria**: prossimi appuntamenti / vaccini con data scelta a mano o rapida (1-2 settimane, 28 giorni, 1-3-6-12 mesi), tipo (con «Altro» specificabile), animale e nota.
- Avviso al cliente via **WhatsApp** (messaggio già pronto) o **email** (Edge Function `invia-promemoria`), anche direttamente con «Salva e WhatsApp» / «Salva e email»; gli avvisi vengono registrati.
- Dopo il salvataggio di una fattura: pulsante «📅 Prossimo appuntamento»; pulsante 📅 nell'elenco clienti; avviso in alto per i clienti da avvisare.
- Anagrafica clienti: **animali** (nome, Cane/Gatto/Altro, sesso) e colonna **Email** nell'elenco.
- Impostazioni → Promemoria: testo del messaggio, tipi, giorni di preavviso e numero da chiamare per prenotare.
- Cartella `prova/`: versione di prova con barra gialla, per testare le novità prima di pubblicarle.

## 2.5.1 — 01/01/2027

- Rimossa la sezione «Registro farmaci» introdotta nella 2.5.0: l'app torna come nella 2.4.0.

## 2.4.0 — 31/12/2026

- Controllo completo di codice fiscale (anche omocodico) e partita IVA: formato, giorno di nascita e carattere di controllo.
- Scheda cliente: avviso in tempo reale sotto il campo; il salvataggio resta possibile dopo conferma.
- Elenco clienti: punto esclamativo rosso accanto ai codici errati (con spiegazione al passaggio del mouse) e filtro «da controllare».
- Nuova fattura: avviso se il cliente scelto ha il codice fiscale errato.

## 2.3.1 — 24/12/2026

- Storico: i pulsanti di azione restano su una sola riga.

## 2.3.0 — 24/12/2026

- Modalità di pagamento (Contanti, POS / carta, Bonifico, Assegno) obbligatoria in fattura e stampata nel PDF; valore predefinito in Impostazioni.
- Casella «Il cliente si oppone all'invio al Sistema TS» in fattura.
- Backup automatico settimanale nella cartella scelta (tiene gli ultimi 8); promemoria se non è possibile farlo da solo.
- Automazione GitHub `keepalive` ogni 3 giorni: il database Supabase gratuito non va più in pausa per inattività.
- Stampa: logo con le stesse dimensioni del PDF.

## 2.2.0 — 24/12/2026

- Invio della fattura al cliente via email (pulsante ✉ Invia dopo il salvataggio e nello storico), con PDF allegato, oggetto e messaggio modificabili; le risposte arrivano all'email dello studio.
- L'email del cliente può essere salvata in anagrafica; nello storico compare «✉ inviata» con data e destinatario.
- Limite di sicurezza: 50 email in 24 ore per account.

## 2.1.1 — 24/12/2026

- Il backup dei dati viene salvato nella cartella scelta su questo PC (accanto a `PDF`) come `backup_dati_AAAA-MM-GG.json`; senza cartella va in Download.

## 2.1.0 — 24/12/2026

- Cartella PDF: in Impostazioni si sceglie (una volta per PC) la cartella dove salvare le fatture; l'app crea `PDF\anno\` se mancano. Senza cartella scelta i PDF vanno in Download.
- Modificando una fattura, il PDF precedente viene sostituito (anche se cambia anno o nome cliente).

## 2.0.3 — 24/12/2026

- Logo: al caricamento vengono tolti automaticamente i bordi vuoti (bianchi o trasparenti) e l'immagine è ridimensionata (max 600 px).
- Logo più grande in fattura: fino a 4,5 × 2,5 cm, adatto anche ai loghi orizzontali.

## 2.0.2 — 24/12/2026

- Impostazioni: dati dello studio e parametri fiscali si salvano automaticamente; rimosso il pulsante «Salva impostazioni».
- Corretto: caricando o rimuovendo il logo si perdevano i dati dello studio non ancora salvati.
- Corretto: una modifica fatta mentre era in corso il salvataggio precedente poteva non essere salvata online.

## 2.0.1 — 24/12/2026

- Corretto: dopo il link di recupero, il pulsante «Salva nuova password» non faceva nulla.

## 2.0.0 — 24/12/2026

App condivisibile con altri veterinari.

- Registrazione con email, accesso, recupero password via email, cambio password ed eliminazione account.
- Dati (clienti, storico fatture, tariffario, impostazioni) salvati nel cloud Supabase, separati per account con regole RLS.
- Salvataggio con controllo dei conflitti tra più dispositivi.
- PDF generati e scaricati dal browser; importazione di un vecchio `dati.json`.

## 1.0.0 — 24/12/2026

Prima versione pubblicata (sostituisce il file Excel `Fatturazione 2025.xlsm`).

- Nuova fattura: ricerca cliente e prestazione mentre si scrive, quantità e prezzo modificabili, calcolo CNP 2% e bollo, numero modificabile con indicazione dell'ultima fattura.
- PDF salvato automaticamente in `PDF\anno\`, pulsante 🖨 Stampa dopo il salvataggio.
- Storico fatture 2022-2026 con ricerca, totali, esportazione CSV, ristampa, modifica ed eliminazione.
- Anagrafica clienti e tariffario modificabili, eliminazione protetta da conferma.
- Calcolo del codice fiscale (comuni italiani e Stati esteri) e controllo dei codici inseriti.
- Dati in `dati.json` nella cartella scelta, con backup giornaliero.
