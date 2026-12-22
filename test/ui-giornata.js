// Giornata del torneo: orari, check-in, assenti, messaggio del turno, iscrizioni tardive, schermo in sala.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('admin: ' + e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Torneo giornata'); await p.click('#dlgA button.pri'); await p.waitForTimeout(200);
  // Impostazioni: orari e punti per i ritardatari
  await p.fill('#cTavoli', '2'); await p.press('#cTavoli', 'Tab');
  await p.fill('#cOra', '09:30'); await p.press('#cOra', 'Tab');
  await p.fill('#cPTar', '0.5'); await p.press('#cPTar', 'Tab'); await p.waitForTimeout(150);
  console.log('nota orari (senza atleti):', await p.textContent('#notaOrari'));
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', ['Anna A; X; 1500', 'Bruno B; X; 1400', 'Carla C; Y; 1300', 'Dario D; Y; 1200', 'Elena E; Z; 1100', 'Fabio F; Z; 1000'].join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=impostazioni]'); await p.waitForTimeout(100);
  console.log('nota orari:', await p.textContent('#notaOrari'));
  // online + codici
  await p.click('nav [data-tab=online]'); await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(400);
  await p.check('#oOnline'); await p.waitForTimeout(1500); await p.click('#btnCodici'); await p.waitForTimeout(1500);
  let mock = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  const tid = mock.tornei[0].id, cod = mock.codici;
  // due giocatori fanno il check-in dalla pagina pubblica
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('pub: ' + e.message));
  for (const c of cod.slice(0, 2)) {
    await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}&a=${c.atleta_id}&c=${c.codice}`); await q.waitForTimeout(500);
    await q.click('[data-checkin]'); await q.waitForTimeout(200);
  }
  console.log('profilo dopo check-in:', (await q.textContent('.ci')).replace(/\s+/g, ' ').trim());
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#turno`); await q.waitForTimeout(500);
  console.log('attesa pubblica:', (await q.textContent('#app .sub')).replace(/\s+/g, ' ').trim().slice(0, 120), '| programma:', (await q.textContent('.prog')).replace(/\s+/g, ' ').trim());
  // admin: check-in e assenti
  await p.click('nav [data-tab=atleti]'); await p.waitForTimeout(400);
  console.log('box check-in:', (await p.textContent('.ci b')).trim(), '| colonne ✓:', await p.$$eval('.okci', a => a.length));
  // gioca solo chi ha fatto il check-in; l'organizzatore lo fa a mano per Carla
  const idDi = nome => p.evaluate(n => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return S.tornei[S.corrente].atleti.find(a => a.nome === n).id; }, nome);
  await p.check('#ciObbl'); await p.waitForTimeout(100);
  await p.click(`tr[data-a="${await idDi('Carla C')}"] [data-act=ci]`); await p.waitForTimeout(300);
  console.log('dopo check-in manuale:', (await p.textContent('.ci b')).trim(), '| in presenze online:', JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb'))).presenze.length);
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(300);
  console.log('avviso:', (await p.textContent('#dlgB')).replace(/\s+/g, ' ').trim()); await p.click('#dlgA button.pri'); await p.waitForFunction(n => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return S.tornei[S.corrente].turni.length >= n; }, 1, { timeout: 5000 });
  console.log('turno 1 partite:', await p.$$eval('[data-m]', a => new Set(a.map(x => x.dataset.m)).size), '| orario:', (await p.textContent('#v-turni .row .note')).trim());
  await p.click('[data-act=msgTurno]'); await p.waitForTimeout(150);
  console.log('messaggio:\n' + await p.evaluate(() => navigator.clipboard.readText()));
  // iscrizione tardiva
  await p.click('nav [data-tab=atleti]'); if (!(await p.isVisible('#elenco'))) await p.click('summary');
  await p.fill('#elenco', 'Gino G; W; 900'); await p.click('#btnElenco'); await p.click('#dlgA button');
  console.log('nota tardivi:', (await p.textContent('#listaAtleti .sub')).includes('entra dal turno 2'), '| etichetta:', await p.$$eval('#listaAtleti small.note', a => a.map(x => x.textContent)));
  // completa il turno 1 e guarda la classifica
  await p.click('nav [data-tab=turni]'); await p.waitForTimeout(100);
  const mids = await p.$$eval('[data-m]', a => [...new Set(a.map(x => x.dataset.m))]);
  for (const m of mids) { await p.selectOption(`#sa-${m}`, '3'); await p.selectOption(`#sb-${m}`, '1'); await p.waitForTimeout(80); }
  await p.click('nav [data-tab=classifica]'); await p.waitForTimeout(200);
  const riga = await p.$$eval('#v-classifica tbody tr', rs => rs.map(r => r.textContent.replace(/\s+/g, ' ')).find(t => t.includes('Gino')));
  console.log('Gino in classifica:', riga);
  // Dario arriva in ritardo, Gino (iscritto dopo) pure: check-in dell'organizzatore
  await p.click('nav [data-tab=atleti]'); await p.waitForTimeout(200);
  for (const n of ['Dario D', 'Gino G']) { await p.click(`tr[data-a="${await idDi(n)}"] [data-act=ci]`); await p.waitForTimeout(250); }
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(300);
  if (await p.isVisible('#dlg')) { console.log('avviso 2:', (await p.textContent('#dlgB')).replace(/\s+/g, ' ').trim()); await p.click('#dlgA button.pri'); } await p.waitForFunction(n => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return S.tornei[S.corrente].turni.length >= n; }, 2, { timeout: 5000 });
  console.log('daTurno:', await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return S.tornei[S.corrente].atleti.map(a => a.nome[0] + (a.daTurno || 1)).join(' '); }));
  const st = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); const t = S.tornei[S.corrente]; const g = t.atleti.find(a => a.nome === 'Gino G'); return { inT2: t.turni[1].abbinamenti.some(m => m.a === g.id || m.b === g.id) || t.turni[1].bye === g.id, inizio: !!t.turni[1].inizio }; });
  console.log('turno 2:', st);
  await p.waitForTimeout(1500);
  // schermo in sala
  const s = await ctx.newPage(); s.on('pageerror', e => errs.push('schermo: ' + e.message));
  await s.setViewportSize({ width: 1600, height: 900 });
  await s.goto(`http://127.0.0.1:8765/schermo.html?t=${tid}&s=5`); await s.waitForTimeout(700);
  console.log('schermo 1:', (await s.textContent('main h2')).replace(/\s+/g, ' '), '| tavoli:', await s.$$eval('.m', a => a.length));
  await s.screenshot({ path: '/tmp/ft/schermo-turno.png' });
  await s.keyboard.press('ArrowRight'); await s.waitForTimeout(300);
  console.log('schermo 2:', (await s.textContent('main h2')).replace(/\s+/g, ' '), '| righe:', await s.$$eval('tbody tr', a => a.length));
  await s.screenshot({ path: '/tmp/ft/schermo-classifica.png' });
  await p.screenshot({ path: '/tmp/ft/admin-turno.png', fullPage: false });
  console.log('errori', errs);
  await b.close();
})();
