# Torneo svizzero di ping pong

Gestione di tornei di tennistavolo a sistema svizzero (accoppiamenti in stile olandese FIDE, nessuno scontro ripetuto) con una pagina pubblica per i partecipanti.

- **`admin.html`**: pagina dell'organizzatore. Atleti con ricerca nella classifica FITeT, turni, risultati con i punteggi dei set, classifica, regole, pubblicazione online, codici personali e QR.
- **`index.html`**: pagina pubblica. Turno in corso, classifica e giocatori in diretta; ogni atleta, con il proprio codice, sceglie nickname, avatar e motto.

## Messa in funzione (una volta sola)

1. **Supabase**: crea un progetto gratuito su [supabase.com](https://supabase.com), apri *SQL Editor → New query*, incolla il contenuto di [`supabase/schema.sql`](supabase/schema.sql) e premi *Run*.
2. **Chiavi**: in *Project Settings → API* copia *Project URL* (`https://<project-id>.supabase.co`) e la chiave *publishable* (o *anon public*) dentro [`js/config.js`](js/config.js). La chiave *secret* / *service_role* non va mai messa qui. In questo progetto sono già inserite.
3. **Indirizzi di ritorno**: in *Authentication → URL Configuration* imposta *Site URL* sull'indirizzo GitHub Pages del sito (es. `https://webbistica.github.io/gestioneTornei/admin.html`), così il link di conferma dell'email riporta alla pagina organizzatore.
4. **GitHub Pages**: il repository deve essere pubblico (oppure serve un piano GitHub a pagamento). In *Settings → Pages* scegli *Deploy from a branch*, branch `main`, cartella `/ (root)`.
5. Apri `admin.html`, scheda **Online** → *Crea account organizzatore*, conferma l'email, accedi.

## Durante il torneo

1. Crea il torneo (o importa il JSON esportato dalla versione precedente), iscrivi gli atleti.
2. Scheda **Online**: spunta *Pubblica online*, premi *Genera codici* e comunica a ogni atleta il suo codice (*Copia messaggio*, *Copia elenco codici* o, facoltativo, *Stampa foglietti*). Appendi il QR unico con *Stampa QR da appendere*.
3. Da qui in poi ogni modifica (turni, risultati, atleti) viene pubblicata da sola in pochi secondi.
4. I giocatori entrati col proprio codice possono proporre il risultato della loro partita del turno in corso. La proposta compare nella scheda **Turni** (con un contatore sulla scheda) e diventa ufficiale solo quando l'organizzatore preme *Approva*. Tieni aperta la pagina organizzatore durante il torneo.

## Più dispositivi

Con l'accesso fatto, ogni torneo viene salvato per intero nel tuo account (tabella privata `archivio`, leggibile solo da te). Accedendo con la stessa email da un altro dispositivo (telefono, tablet, altro computer) ritrovi tutti i tuoi tornei e le modifiche arrivano in pochi secondi. Il browser tiene comunque una copia: senza rete si continua a lavorare e i dati vengono inviati quando la connessione torna. Se lo stesso torneo viene cambiato su due dispositivi mentre uno dei due era senza rete, la pagina chiede quale versione tenere. Al primo accesso i tornei già presenti nel browser vengono caricati nell'account. Chi aveva già creato il database deve eseguire una volta [`supabase/archivio.sql`](supabase/archivio.sql) nel SQL Editor.

## Privacy

Sulla pagina pubblica compaiono nome, società, punti FITeT e risultati; non vengono pubblicate date di nascita né codici. Gli avatar sono emoji e colori, senza foto, quindi vanno bene anche per i minorenni. L'organizzatore può cancellare nickname e motto non appropriati dalla scheda *Online*.

## Classifica FITeT

`js/fitet.js` contiene la classifica FITeT del 29/11/2026 per gli atleti tesserati in Sicilia (punti e società). Comprende tutti gli elenchi del comitato regionale sul portale: classifica generale, Fuori Quadro, Provvisori (per esempio chi è tesserato da poco) e Stranieri. Va aggiornato quando esce la nuova classifica mensile (vedi sotto).

## Test

```
node test/test.js   # algoritmo di matching contro ricerca esaustiva
node test/sim.js    # 400 tornei simulati: nessuna ripetizione, bye unico, copertura
```

## Sviluppo

| Percorso | Contenuto |
|---|---|
| `js/engine.js` | Motore: accoppiamenti (matching di peso massimo, algoritmo di Edmonds), punteggi, spareggi, classifica. Senza dipendenze, gira anche in Node. |
| `supabase/archivio.sql` | Solo la tabella privata dei tornei per più dispositivi (già inclusa in `schema.sql`). |
| `js/comune.js` | Funzioni condivise: avatar, istantanea pubblica, client Supabase, codici, QR. |
| `js/fitet.js` | Classifica FITeT incorporata, generata da `tools/build-fitet.py` a partire da `dati/fitet/`. |
| `tools/scarica-fitet.py` | Scarica la classifica regionale dal portale FITeT e aggiorna `dati/fitet/` e `js/fitet.js`. |
| `supabase/schema.sql` | Tabelle, regole di accesso (RLS) e funzioni `verifica_codice` / `salva_profilo` / `proponi_risultato`. Si può rieseguire senza perdere dati: rieseguilo dopo ogni aggiornamento che lo modifica. |
| `test/` | Test del motore (`test.js`, `sim.js`, `r2.js`) e test dell'interfaccia con Playwright e un finto Supabase (`ui-online.js`, `ui-archivio.js` per due dispositivi, `ui-print.js`, `mock-supabase.js`). |
| `versione-claude/torneo.html` | La versione a pagina singola usata dentro Claude, senza parte online. |

Per i test dell'interfaccia: servi la cartella con un server locale (es. `npx http-server -p 8765 .`), metti `qrcode.js` di `qrcode-generator@1.4.4` in `test/` e lancia `node test/ui-online.js`.

Aggiornare la classifica FITeT: `python3 tools/scarica-fitet.py` (solo Python, nessun pacchetto da installare). Legge la classifica regionale più recente dal portale FITeT (generale, Fuori Quadro, Provvisori e Stranieri), scarica la scheda (società e punti esatti) solo degli atleti nuovi o con punti cambiati, aggiorna `dati/fitet/` e rigenera `js/fitet.js`. Poi commit e push. Se il Mac dà un errore di certificato SSL, esegui una volta *Install Certificates.command* nella cartella di Python in Applicazioni.
