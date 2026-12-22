# Torneo svizzero di ping pong

Gestione di tornei di tennistavolo a sistema svizzero (accoppiamenti in stile olandese FIDE, nessuno scontro ripetuto) con una pagina pubblica per i partecipanti.

- **`admin.html`**: pagina dell'organizzatore. Atleti con ricerca nella classifica FITeT, turni con vista a griglia o a lista, risultati con i punteggi dei set (anche pareggi con un numero pari di set), approvazione dei risultati proposti dai giocatori, classifica a tabella o "Andamento" turno per turno, categorie con premiati, fase finale a eliminazione diretta (con consolation e finale per il 3° posto), regole e spareggi, logo del torneo, pubblicazione online, codici personali e QR. I tornei sono salvati nell'account e si aprono da più dispositivi.
- **`index.html`**: pagina pubblica. Turno in corso, classifica (anche "Andamento" e per categoria), fase finale e tabellone, giocatori con la scheda delle statistiche (partite, set, punti, serie di vittorie, vittorie più belle), iscrizione dal link e orari previsti in diretta; ogni atleta, con il proprio codice, fa il check-in, sceglie nickname, avatar e motto e può proporre il risultato della sua partita.
- **`schermo.html`**: schermo in sala per un televisore o un proiettore. Mostra a rotazione tavoli del turno (o partite e tabellone della fase finale), classifica e QR, e si aggiorna da solo.

## Messa in funzione (una volta sola)

1. **Supabase**: crea un progetto gratuito su [supabase.com](https://supabase.com), apri *SQL Editor → New query*, incolla il contenuto di [`supabase/schema.sql`](supabase/schema.sql) e premi *Run*. Lo script si può rieseguire senza perdere dati: rieseguilo quando un aggiornamento lo modifica.
2. **Chiavi**: in *Project Settings → API* copia *Project URL* (`https://<project-id>.supabase.co`) e la chiave *publishable* (o *anon public*) dentro [`js/config.js`](js/config.js). La chiave *secret* / *service_role* non va mai messa qui. In questo progetto sono già inserite.
3. **Indirizzi di ritorno**: in *Authentication → URL Configuration* imposta *Site URL* sull'indirizzo GitHub Pages della pagina organizzatore (es. `https://webbistica.github.io/gestioneTornei/admin.html`). Serve perché i link delle email (conferma dell'account e *Password dimenticata?*) riportino lì.
4. **GitHub Pages**: il repository deve essere pubblico (oppure serve un piano GitHub a pagamento). In *Settings → Pages* scegli *Deploy from a branch*, branch `main`, cartella `/ (root)`. Dopo ogni push la nuova versione arriva in qualche minuto; se il browser mostra ancora la vecchia, ricarica con Cmd+Shift+R.
5. Apri `admin.html`, scheda **Online** → *Crea account organizzatore*, conferma l'email, accedi. Se dimentichi la password: scrivi l'email e premi *Password dimenticata?*, poi apri il link dell'email sul dispositivo dove vuoi accedere e scegli la nuova password.

## Durante il torneo

1. Crea il torneo (o importa un JSON esportato), imposta in **Impostazioni** turni, tavoli, formato delle partite (anche 2, 4 o 6 set con pareggio possibile), orari (ora di inizio, minuti per partita e pausa: la pagina calcola l'orario previsto di ogni turno), punteggi, spareggi ed eventualmente il logo. Iscrivi gli atleti cercandoli nella classifica FITeT o a mano.
   - *Evita la stessa società*: nei primi turni scelti gli accoppiamenti evitano i compagni di società, se possono farlo senza mettere di fronte giocatori con punteggi diversi.
   - *Turni accelerati*: nei primi turni la metà alta del ranking riceve un punto virtuale (mezzo nella seconda metà dei turni accelerati) che vale solo per accoppiare, così i più forti si incontrano subito tra loro (sistema Baku FIDE, da 8 atleti in su).
   - *Categorie e premi*: crei le categorie con una fascia di punti FITeT o di anno di nascita e il numero di premiati; il tasto *Assegna gli atleti secondo le fasce* le compila, e nella scheda Atleti puoi cambiare la categoria di ognuno. La classifica di categoria si ricava da quella assoluta.
   - *Fase finale*: quanti si qualificano (2, 4, 8, 16 o 32), al meglio di quanti set, consolation (per chi non si qualifica oppure per chi perde il primo incontro) e finale per il 3° posto.
2. Scheda **Online**: spunta *Pubblica online*, premi *Genera codici* e comunica a ogni atleta il suo codice (*Copia messaggio*, *Copia elenco codici* o, facoltativo, *Stampa foglietti*). Appendi il QR unico con *Stampa QR da appendere*: prima del primo turno i giocatori vedono una pagina d'attesa da cui creare il profilo e fare il **check-in**. Con *Apri lo schermo in sala* apri la pagina per il televisore.
3. Scheda **Atleti**: vedi chi ha fatto il check-in; per chi non lo fa dal telefono premi *Check-in* nella sua riga (funziona anche senza pubblicare online). Con *Gioca solo chi ha fatto il check-in* attivo, chi non è arrivato non viene accoppiato quando generi un turno: quando arriva fa il check-in ed entra dal turno successivo, e per i turni saltati prende i punti degli iscritti in ritardo. La spunta *Presente* serve invece per chi salta un solo turno: si rimette da sola dopo il turno.
4. Scheda **Turni**: genera il turno e inserisci i risultati. Con i punteggi dei set il risultato si compila da solo. La vista *Lista* (una riga per partita) è comoda per inserire tutto da tastiera. *Copia messaggio del turno* prepara il testo con i tavoli da incollare nel gruppo WhatsApp. Da qui in poi ogni modifica viene pubblicata da sola in pochi secondi.
5. Chi si iscrive a torneo iniziato entra dal turno successivo; per i turni saltati riceve i punti indicati in Impostazioni (*Punti per turno saltato da chi si iscrive in ritardo*, per esempio 0 o mezzo punto).
6. I giocatori entrati col proprio codice possono proporre il risultato della loro partita del turno in corso. La proposta compare nella scheda **Turni** (con un contatore sulla scheda) e diventa ufficiale solo quando l'organizzatore preme *Approva*.
7. Per rifare un turno, o ripartire dal primo, usa *Annulla ultimo turno* (anche più volte).
8. Con la fase finale attiva, finiti i turni svizzeri, nella scheda **Turni** compare *Genera ottavi di finale* (o quarti, semifinali… secondo quanti si qualificano): la fase finale prosegue come turni aggiuntivi (8°, QF, SF, F) più la vista *Tabellone*. Il tabellone mette 1° contro ultimo qualificato, con 1° e 2° in due metà diverse; se i qualificati non sono una potenza di 2 i primi passano il turno senza giocare. *Inserisci risultato* apre il modulo della partita; finito un turno, *Genera …* passa al successivo. Consolation e finale per il 3° posto si giocano negli stessi turni.
9. **Iscrizioni dal link** (scheda Online): chi apre la pagina pubblica, nella scheda Giocatori, può chiedere di iscriversi cercandosi nella classifica FITeT. Le richieste arrivano nella scheda Atleti (con un contatore): *Accetta* lo iscrive (con codice personale, ed entra dal turno successivo se il torneo è iniziato), *Rifiuta* cancella la richiesta.
10. **Arbitri di tavolo** (scheda Online): ogni giocatore, con il suo codice, può inserire il risultato di qualunque partita in corso, anche della fase finale, e il risultato vale subito. Lo registra la pagina organizzatore, che deve restare aperta su un dispositivo; chi l'ha inserito resta segnato nel risultato.

## Più dispositivi

Con l'accesso fatto, ogni torneo viene salvato per intero nel tuo account (tabella privata `archivio`, leggibile solo da te). Accedendo con la stessa email da un altro dispositivo (telefono, tablet, altro computer) ritrovi tutti i tuoi tornei e le modifiche arrivano in pochi secondi. Il browser tiene comunque una copia: senza rete si continua a lavorare e i dati vengono inviati quando la connessione torna. Se lo stesso torneo viene cambiato su due dispositivi mentre uno dei due era senza rete, la pagina chiede quale versione tenere. Al primo accesso i tornei già presenti nel browser vengono caricati nell'account. Chi aveva creato il database prima di questa funzione deve eseguire una volta [`supabase/archivio.sql`](supabase/archivio.sql) nel SQL Editor (oppure rieseguire `schema.sql`).

Ogni organizzatore ha il suo account e vede e modifica solo i propri tornei.

Nota sul piano gratuito di Supabase: un progetto senza alcun accesso per una settimana viene messo in pausa e va riattivato dal pannello di Supabase.

## Privacy

Sulla pagina pubblica compaiono nome, società, punti FITeT e risultati; non vengono pubblicati anni di nascita né codici. L'anno di nascita (preso dalla classifica FITeT, serve per le categorie per età) e i codici stanno solo nel browser dell'organizzatore e nella tabella privata `archivio`. Gli avatar sono emoji o illustrazioni, senza foto, quindi vanno bene anche per i minorenni. L'organizzatore può cancellare nickname e motto non appropriati dalla scheda *Online*.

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
| `ui-giornata.js` | Orari, check-in, assenti, messaggio del turno, iscrizioni tardive, schermo in sala |
| `ui-blocco3.js` | Iscrizione dal link, arbitri di tavolo (anche nella fase finale), statistiche del giocatore |
| `ui-blocco2.js` | Categorie, stessa società, fase finale con consolation e 3° posto, pagina pubblica e schermo |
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
| `supabase/schema.sql` | Tabelle (`tornei`, `profili`, `codici`, `proposte`, `archivio`, `presenze`, `iscrizioni`), regole di accesso (RLS) e funzioni `verifica_codice` / `salva_profilo` / `proponi_risultato` / `conferma_presenza` / `richiedi_iscrizione`. |
| `supabase/archivio.sql` | Solo la tabella privata dei tornei per più dispositivi (già inclusa in `schema.sql`). |
| `supabase/presenze.sql` | Solo la tabella e la funzione del check-in (già incluse in `schema.sql`). |
| `supabase/blocco3.sql` | Iscrizioni dal link e risultati inseriti dagli arbitri di tavolo (già inclusi in `schema.sql`). |
| `test/` | Test del motore e dell'interfaccia (vedi sopra). |
| `versione-claude/torneo.html` | Una prima versione a pagina singola usata dentro Claude, senza parte online. Non contiene le funzioni aggiunte dopo il 20/12/2026. |
