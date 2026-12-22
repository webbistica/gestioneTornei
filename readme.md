# Torneo svizzero di ping pong

Gestione di tornei di tennistavolo a sistema svizzero (accoppiamenti in stile olandese FIDE, nessuno scontro ripetuto) con una pagina pubblica per i partecipanti.

- **`admin.html`**: pagina dell'organizzatore. Atleti con ricerca nella classifica FITeT, turni con vista a griglia o a lista, risultati con i punteggi dei set (anche pareggi con un numero pari di set), approvazione dei risultati proposti dai giocatori, classifica a tabella o "Andamento" turno per turno, regole e spareggi, logo del torneo, pubblicazione online, codici personali e QR. I tornei sono salvati nell'account e si aprono da più dispositivi.
- **`index.html`**: pagina pubblica. Turno in corso, classifica (anche "Andamento") e giocatori in diretta; ogni atleta, con il proprio codice, sceglie nickname, avatar e motto e può proporre il risultato della sua partita.

## Messa in funzione (una volta sola)

1. **Supabase**: crea un progetto gratuito su [supabase.com](https://supabase.com), apri *SQL Editor → New query*, incolla il contenuto di [`supabase/schema.sql`](supabase/schema.sql) e premi *Run*. Lo script si può rieseguire senza perdere dati: rieseguilo quando un aggiornamento lo modifica.
2. **Chiavi**: in *Project Settings → API* copia *Project URL* (`https://<project-id>.supabase.co`) e la chiave *publishable* (o *anon public*) dentro [`js/config.js`](js/config.js). La chiave *secret* / *service_role* non va mai messa qui. In questo progetto sono già inserite.
3. **Indirizzi di ritorno**: in *Authentication → URL Configuration* imposta *Site URL* sull'indirizzo GitHub Pages della pagina organizzatore (es. `https://webbistica.github.io/gestioneTornei/admin.html`). Serve perché i link delle email (conferma dell'account e *Password dimenticata?*) riportino lì.
4. **GitHub Pages**: il repository deve essere pubblico (oppure serve un piano GitHub a pagamento). In *Settings → Pages* scegli *Deploy from a branch*, branch `main`, cartella `/ (root)`. Dopo ogni push la nuova versione arriva in qualche minuto; se il browser mostra ancora la vecchia, ricarica con Cmd+Shift+R.
5. Apri `admin.html`, scheda **Online** → *Crea account organizzatore*, conferma l'email, accedi. Se dimentichi la password: scrivi l'email e premi *Password dimenticata?*, poi apri il link dell'email sul dispositivo dove vuoi accedere e scegli la nuova password.

## Durante il torneo

1. Crea il torneo (o importa un JSON esportato), imposta in **Impostazioni** turni, tavoli, formato delle partite (anche 2, 4 o 6 set con pareggio possibile), punteggi, spareggi ed eventualmente il logo. Iscrivi gli atleti cercandoli nella classifica FITeT o a mano.
2. Scheda **Online**: spunta *Pubblica online*, premi *Genera codici* e comunica a ogni atleta il suo codice (*Copia messaggio*, *Copia elenco codici* o, facoltativo, *Stampa foglietti*). Appendi il QR unico con *Stampa QR da appendere*: prima del primo turno i giocatori vedono una pagina d'attesa da cui creare il profilo.
3. Scheda **Turni**: genera il turno e inserisci i risultati. Con i punteggi dei set il risultato si compila da solo. La vista *Lista* (una riga per partita) è comoda per inserire tutto da tastiera. Da qui in poi ogni modifica viene pubblicata da sola in pochi secondi.
4. I giocatori entrati col proprio codice possono proporre il risultato della loro partita del turno in corso. La proposta compare nella scheda **Turni** (con un contatore sulla scheda) e diventa ufficiale solo quando l'organizzatore preme *Approva*.
5. Per rifare un turno, o ripartire dal primo, usa *Annulla ultimo turno* (anche più volte).

## Più dispositivi

Con l'accesso fatto, ogni torneo viene salvato per intero nel tuo account (tabella privata `archivio`, leggibile solo da te). Accedendo con la stessa email da un altro dispositivo (telefono, tablet, altro computer) ritrovi tutti i tuoi tornei e le modifiche arrivano in pochi secondi. Il browser tiene comunque una copia: senza rete si continua a lavorare e i dati vengono inviati quando la connessione torna. Se lo stesso torneo viene cambiato su due dispositivi mentre uno dei due era senza rete, la pagina chiede quale versione tenere. Al primo accesso i tornei già presenti nel browser vengono caricati nell'account. Chi aveva creato il database prima di questa funzione deve eseguire una volta [`supabase/archivio.sql`](supabase/archivio.sql) nel SQL Editor (oppure rieseguire `schema.sql`).

Ogni organizzatore ha il suo account e vede e modifica solo i propri tornei.

Nota sul piano gratuito di Supabase: un progetto senza alcun accesso per una settimana viene messo in pausa e va riattivato dal pannello di Supabase.

## Privacy

Sulla pagina pubblica compaiono nome, società, punti FITeT e risultati; non vengono pubblicate date di nascita né codici. Le date di nascita e i codici stanno solo nel browser dell'organizzatore e nella tabella privata `archivio`. Gli avatar sono emoji o illustrazioni, senza foto, quindi vanno bene anche per i minorenni. L'organizzatore può cancellare nickname e motto non appropriati dalla scheda *Online*.

## Classifica FITeT

`js/fitet.js` contiene la classifica FITeT degli atleti tesserati in Sicilia (punti e società); la data della classifica è indicata nella scheda **Atleti**. Comprende tutti gli elenchi del comitato regionale sul portale: classifica generale, Fuori Quadro, Provvisori (per esempio chi è tesserato da poco) e Stranieri. Nella ricerca, al posto della posizione, compare "fuori quadro", "provvisorio" o "straniero".

Ogni mese, quando esce la nuova classifica: `python3 tools/scarica-fitet.py` (solo Python, nessun pacchetto da installare), poi commit e push. Lo script legge la classifica regionale più recente dal portale FITeT, scarica la scheda (società e punti esatti) solo degli atleti nuovi o con punti cambiati, aggiorna `dati/fitet/` e rigenera `js/fitet.js`. Se il numero di atleti letti non coincide con quello indicato dal portale si ferma senza salvare. Se il Mac dà un errore di certificato SSL, esegui una volta *Install Certificates.command* nella cartella di Python in Applicazioni. Nei tornei già creati, il pulsante *Aggiorna punti e società da FITeT* nella scheda **Atleti** riporta i nuovi punti sugli iscritti.

## Test

```
node test/test.js   # algoritmo di matching contro ricerca esaustiva
node test/sim.js    # tornei simulati: nessuna ripetizione, bye unico, copertura
```

Test dell'interfaccia (Playwright, con un finto Supabase): servi la cartella con un server locale (es. `python3 -m http.server 8765`), metti `qrcode.js` di `qrcode-generator@1.4.4` in `test/` e lancia uno dei file `test/ui-*.js`:

| Test | Cosa controlla |
|---|---|
| `ui-online.js` | Pubblicazione, codici, profilo dal QR, risultati in diretta |
| `ui-archivio.js` | Lo stesso torneo da due dispositivi: caricamento, aggiornamenti, conflitti, eliminazione |
| `ui-proposte.js` | Risultati proposti dai giocatori, approvazione e rifiuto |
| `ui-pari.js` | Pareggi con numero pari di set |
| `ui-lista.js` | Vista Lista dei turni e inserimento da tastiera |
| `ui-andamento.js` | Classifica "Andamento" e logo |
| `ui-print.js` | Stampe |

## Sviluppo

| Percorso | Contenuto |
|---|---|
| `js/engine.js` | Motore: accoppiamenti (matching di peso massimo, algoritmo di Edmonds), punteggi, pareggi, spareggi, classifica. Senza dipendenze, gira anche in Node. |
| `js/comune.js` | Funzioni condivise: avatar, istantanea pubblica, logo, grafico "Andamento", client Supabase, codici, QR. |
| `js/fitet.js` | Classifica FITeT incorporata, generata da `tools/build-fitet.py` a partire da `dati/fitet/`. |
| `tools/scarica-fitet.py` | Scarica la classifica regionale dal portale FITeT e aggiorna `dati/fitet/` e `js/fitet.js`. |
| `tools/genera-avatar.mjs` | Rigenera gli avatar illustrati in `img/avatar/` (serve `npm i @dicebear/core@9 @dicebear/collection@9`). |
| `img/avatar/` | Avatar illustrati in SVG, con licenze e crediti in `CREDITI.md`. |
| `supabase/schema.sql` | Tabelle (`tornei`, `profili`, `codici`, `proposte`, `archivio`), regole di accesso (RLS) e funzioni `verifica_codice` / `salva_profilo` / `proponi_risultato`. |
| `supabase/archivio.sql` | Solo la tabella privata dei tornei per più dispositivi (già inclusa in `schema.sql`). |
| `test/` | Test del motore e dell'interfaccia (vedi sopra). |
| `versione-claude/torneo.html` | Una prima versione a pagina singola usata dentro Claude, senza parte online. Non contiene le funzioni aggiunte dopo il 20/12/2026. |
