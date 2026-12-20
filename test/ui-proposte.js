// Risultato proposto dal giocatore e approvato dall'organizzatore.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 800, height: 1000 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('admin: ' + e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova proposte'); await p.click('#dlgA button.pri');
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', ['Anna A; X; 1500', 'Bruno B; X; 1400', 'Carla C; Y; 1300', 'Dario D; Y; 1200'].join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]');
  await p.click('nav [data-tab=online]');
  await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(300);
  await p.check('#oOnline'); await p.waitForTimeout(300); await p.click('#btnCodici'); await p.waitForTimeout(1800);
  const db = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  const t = db.tornei[0].dati, m = t.turni[0].abbinamenti[0];
  const cod = db.codici.find(c => c.atleta_id === m.b);
  // giocatore B della partita 1 entra col suo QR personale
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('pub: ' + e.message));
  await q.goto(`http://127.0.0.1:8765/index.html?t=${t.id}&a=${m.b}&c=${cod.codice}`); await q.waitForTimeout(600);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${t.id}#turno`); await q.waitForTimeout(600);
  console.log('pulsanti inserisci visibili:', await q.$$eval('[data-ins]', x => x.map(b => b.dataset.ins)));
  await q.click('[data-ins]'); await q.waitForTimeout(100);
  const f = `[data-form="${m.id}"]`;
  const sets = [[11, 7], [9, 11], [11, 4], [12, 10]];
  for (let i = 0; i < sets.length; i++) { await q.fill(`${f} [data-pz="0"][data-i="${i}"]`, String(sets[i][0])); await q.fill(`${f} [data-pz="1"][data-i="${i}"]`, String(sets[i][1])); }
  console.log('set calcolati:', await q.inputValue(`${f} [data-side=sa]`), '-', await q.inputValue(`${f} [data-side=sb]`));
  await q.click(`${f} [type=submit]`); await q.waitForTimeout(400);
  console.log('pubblica:', (await q.textContent('.prop')));
  await q.screenshot({ path: '/tmp/prop-pub.png', fullPage: true });
  // organizzatore: ricarica e approva
  await p.reload(); await p.waitForTimeout(800);
  await p.click('nav [data-tab=turni]'); await p.waitForTimeout(200);
  console.log('badge:', await p.textContent('nav [data-tab=turni]'), '| sub:', await p.textContent('#v-turni .sub'));
  console.log('box:', (await p.textContent('.prop')).replace(/\s+/g, ' '));
  await p.screenshot({ path: '/tmp/prop-adm.png', fullPage: true });
  await p.click('[data-act=approva]'); await p.waitForTimeout(1800);
  const db2 = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  const loc = JSON.parse(await p.evaluate(() => localStorage.getItem('torneo-svizzero-pingpong-v1')));
  console.log('ris locale:', JSON.stringify(loc.tornei[t.id].turni[0].abbinamenti[0].ris), '| proposte rimaste:', db2.proposte.length, '| ris pubblicato:', JSON.stringify(db2.tornei[0].dati.turni[0].abbinamenti[0].ris), '| badge:', await p.textContent('nav [data-tab=turni]'));
  // rifiuto: giocatore della partita 2 propone, organizzatore rifiuta
  const m2 = t.turni[0].abbinamenti[1], c2 = db.codici.find(c => c.atleta_id === m2.a);
  await q.evaluate(id => localStorage.removeItem('pp-mio-' + id), t.id);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${t.id}&a=${m2.a}&c=${c2.codice}`); await q.waitForTimeout(500);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${t.id}#turno`); await q.waitForTimeout(500);
  await q.click('[data-ins]'); const f2 = `[data-form="${m2.id}"]`;
  await q.selectOption(`${f2} [data-side=sa]`, '2'); await q.selectOption(`${f2} [data-side=sb]`, '1'); await q.click(`${f2} [type=submit]`); await q.waitForTimeout(200);
  console.log('errore 2-1:', await q.textContent(`${f2} .err`));
  await q.selectOption(`${f2} [data-side=sa]`, '3'); await q.click(`${f2} [type=submit]`); await q.waitForTimeout(300);
  console.log('dopo invio 3-1:', await q.$eval('main', x => x.innerText.slice(0, 400).replace(/\s+/g, ' ')));
  await p.reload(); await p.waitForTimeout(800); await p.click('nav [data-tab=turni]');
  await p.click('[data-act=rifiuta]'); await p.waitForTimeout(500);
  const db3 = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  console.log('dopo rifiuto: proposte', db3.proposte.length, 'ris', JSON.stringify(db3.tornei[0].dati.turni[0].abbinamenti[1].ris));
  console.log('errori', errs);
  await b.close();
})();
