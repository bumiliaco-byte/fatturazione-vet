# Modello WhatsApp da far approvare a Meta

Da creare in **WhatsApp Manager → Modelli di messaggio → Crea modello** (account "Ambulatorio Veterinario Ceprano").

| Campo | Valore |
|---|---|
| Categoria | **Utility** (promemoria di un servizio già in corso con il cliente) |
| Nome | `promemoria_appuntamento` |
| Lingua | Italiano (`it`) |
| Intestazione | nessuna |
| Piè di pagina | `Ambulatorio Veterinario Ceprano` |
| Pulsanti | nessuno (facoltativo: "Chiama" → +39 347 3077162) |

**Corpo** (le variabili `{{1}}`…`{{5}}` le riempie l'app):

```
Gentile {{1}}, le ricordiamo di prendere il prossimo appuntamento ({{2}}) per {{3}} entro {{4}}. Per prenotare può chiamare il {{5}}.
```

| Variabile | Contenuto | Esempio da indicare a Meta |
|---|---|---|
| `{{1}}` | nome del cliente | Mario Rossi |
| `{{2}}` | tipo di promemoria | richiamo vaccino |
| `{{3}}` | animale (o "il suo animale") | Fido |
| `{{4}}` | data | venerdì 29 gennaio 2027 |
| `{{5}}` | numero per prenotare | +39 347 3077162 |

Note:
- Meta può riclassificare il modello come **Marketing** (≈ €0,066 invece di €0,025 a messaggio): funziona lo stesso.
- Se il modello viene rifiutato, evitare parole promozionali (sconti, offerte) e tenere il testo legato al servizio già ricevuto dal cliente.
- Se si cambia nome o lingua del modello, aggiornare i segreti `WA_TEMPLATE` / `WA_TEMPLATE_LANG` della funzione `promemoria-automatici`.
