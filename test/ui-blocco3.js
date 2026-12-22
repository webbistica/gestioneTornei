// Blocco 3: iscrizione dal link, arbitri di tavolo (anche nella fase finale), statistiche del giocatore.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('admin: ' + e.message));
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return s.tornei[s.corrente]; });
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Torneo blocco 3'); await p.click('#dlgA button.pri'); await p.waitForTimeout(200);
  await p.click('nav [data-tab=impostazioni]');
  await p.fill('#cTurni', '2'); await p.press('#cTurni', 'Tab'); await p.selectOption('#cFin', '2'); await p.waitForTimeout(80);
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', ['Anna A; X; 1500', 'Bruno B; X; 1400', 'Carla C; Y; 1300', 'Dario D; Y; 1200', 'Elena E; Z; 1100'].join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=online]'); await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(400);
  await p.check('#oOnline'); await p.waitForTimeout(1200); await p.click('#btnCodici'); await p.waitForTimeout(300);
  await p.check('#oIscr'); await p.check('#oArb'); await p.waitForTimeout(1500);
  const tid = (await S()).id;
  // Iscrizione dal link
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('pub: ' + e.message));
  await q.goto('about:blank'); await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#giocatori`); await q.waitForTimeout(500);
  await q.click('[data-iscr-apri]'); await q.fill('#iCerca', 'faso dan'); await q.waitForTimeout(600);
  console.log('risultati FITeT:', await q.$$eval('#iRis li', l => l.map(x => x.textContent)));
  await q.click('#iRis li'); await q.waitForTimeout(150);
  console.log('precompilato:', await q.inputValue('#iNome'), '|', await q.inputValue('#iSoc'));
  await q.click('#fIscr [type=submit]'); await q.waitForTimeout(300);
  console.log('dopo invio:', (await q.textContent('#app .panel:last-of-type')).replace(/\s+/g, ' ').trim());
  await p.click('nav [data-tab=atleti]'); await p.waitForTimeout(500);
  console.log('badge atleti:', await p.textContent('nav [data-tab=atleti]'), '| richiesta:', (await p.textContent('[data-iscr]')).replace(/\s+/g, ' ').trim());
  await p.click('[data-act=iscrSi]'); await p.waitForTimeout(300);
  let t = await S();
  const nuovo = t.atleti.find(a => a.fitetId);
  console.log('accettato:', nuovo && nuovo.nome, nuovo && nuovo.ranking, nuovo && nuovo.anno, '| codice:', !!t.codici[nuovo.id], '| atleti', t.atleti.length);
  await p.waitForTimeout(3000);
  await q.goto('about:blank'); await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#giocatori`); await q.waitForTimeout(500);
  console.log('mock atleti pubblicati:', JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb'))).tornei[0].dati.atleti.map(a => a.nome).join(','), '| sync:', await p.textContent('#sync'));
  console.log('gioc pub:', await q.$$eval('.gioc b', a => a.map(x => x.textContent).join(',')), await q.evaluate(k => localStorage.getItem(k), 'pp-iscr-' + tid));
  console.log('pubblico:', (await q.textContent('#app .panel:last-of-type')).replace(/\s+/g, ' ').trim());
  // Turno 1 e arbitro: Elena (o chi riposa) inserisce il risultato di una partita altrui
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(1500);
  t = await S();
  const r1 = t.turni[0], m0 = r1.abbinamenti[0], bye = r1.bye || r1.abbinamenti[1].a;
  const mock = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  const cod = mock.codici.find(c => c.atleta_id === bye);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}&a=${bye}&c=${cod.codice}`); await q.waitForTimeout(500);
  await q.goto('about:blank'); await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#turno`); await q.waitForTimeout(500);
  console.log('bottoni arbitro:', await q.$$eval('[data-ins]', b => b.map(x => x.textContent)));
  await q.click('button[data-ins]:has-text("arbitro")'); await q.waitForTimeout(100);
  const f = '[data-form] ';
  for (const [i, a, bb] of [[0, 11, 5], [1, 11, 6], [2, 11, 7]]) { await q.fill(`${f}[data-pz="0"][data-i="${i}"]`, String(a)); await q.fill(`${f}[data-pz="1"][data-i="${i}"]`, String(bb)); }
  await q.click(`${f}[type=submit]`); await q.waitForTimeout(300);
  // l'admin riceve la proposta (al prossimo caricamento) e la registra subito
  await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(300);
  await p.click('nav [data-tab=online]'); await p.click('nav [data-tab=turni]'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(2500);
  t = await S();
  const reg = t.turni[0].abbinamenti.find(x => x.id === (q._mid || t.turni[0].abbinamenti.find(m => m.ris)?.id));
  console.log('registrato senza approvazione:', t.turni[0].abbinamenti.filter(m => m.ris).map(m => `${m.ris.sa}-${m.ris.sb} da ${t.atleti.find(a => a.id === m.ris.da)?.nome}`));
  // completa lo svizzero e genera la finale
  const fai = async () => { const mids = await p.$$eval('[data-m]', a => [...new Set(a.map(x => x.dataset.m))]); for (const m of mids) { if (await p.$(`#sa-${m}:not([disabled])`) && !(await p.inputValue(`#sa-${m}`))) { await p.selectOption(`#sa-${m}`, '3'); await p.selectOption(`#sb-${m}`, '0'); await p.waitForTimeout(60); } } };
  await fai(); await p.click('[data-act=genera]'); await p.waitForTimeout(300); await fai(); await p.waitForTimeout(200);
  await p.click('[data-act=genFinale]'); await p.waitForTimeout(1500);
  t = await S();
  const fin = t.finale.tabelloni[0].giri[0][0];
  const terzo = t.atleti.find(a => a.id !== fin.a && a.id !== fin.b);
  const cod3 = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb'))).codici.find(c => c.atleta_id === terzo.id);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}&a=${terzo.id}&c=${cod3.codice}`); await q.waitForTimeout(500);
  await q.goto('about:blank'); await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#turno`); await q.waitForTimeout(500);
  console.log('pub finale:', (await q.textContent('#app h2')).trim(), '| chips', await q.$$eval('.chips a', a => a.map(x => x.textContent).join(' ')));
  await q.click('[data-ins]'); await q.waitForTimeout(100);
  await q.selectOption('[data-form] [data-side=sa]', '1'); await q.selectOption('[data-form] [data-side=sb]', '3');
  await q.click('[data-form] [type=submit]'); await q.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(2500);
  t = await S();
  console.log('finale registrata:', JSON.stringify(t.finale.tabelloni[0].giri[0][0].ris));
  await p.screenshot({ path: '/tmp/ft/b3-admin-finale.png' });
  // statistiche
  await p.waitForTimeout(1500);
  await q.goto('about:blank'); await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#g-${fin.b}`); await q.waitForTimeout(500);
  console.log('scheda:', (await q.textContent('#app')).replace(/\s+/g, ' ').slice(0, 300));
  console.log('errori', errs);
  await b.close();
})();
