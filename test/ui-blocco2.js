// Formula e premi: categorie, stessa società, turni accelerati, fase finale con consolation e 3° posto.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1300, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('admin: ' + e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Torneo blocco 2'); await p.click('#dlgA button.pri'); await p.waitForTimeout(200);
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  const soc = ['Aurora', 'Aurora', 'Spin', 'Spin', 'Lago', 'Lago', 'Aurora', 'Spin', 'Lago', 'Mare'];
  await p.fill('#elenco', soc.map((s, i) => `Atleta ${String.fromCharCode(65 + i)}; ${s}; ${2000 - i * 100}`).join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  // Impostazioni
  await p.click('nav [data-tab=impostazioni]');
  await p.fill('#cTurni', '3'); await p.press('#cTurni', 'Tab');
  await p.selectOption('#cSoc', '1'); await p.waitForTimeout(80);
  await p.selectOption('#cFin', '8'); await p.waitForTimeout(80);
  await p.selectOption('#cCons', 'perdenti'); await p.waitForTimeout(80);
  await p.check('#cTerzo'); await p.waitForTimeout(80);
  console.log('nota formula:', await p.textContent('#notaFormula'));
  console.log('nota finale:', await p.textContent('#notaFinale'));
  console.log('tab finale visibile:', await p.isVisible('nav [data-tab=finale]'));
  await p.click('#btnCat'); await p.waitForTimeout(80);
  let ids = await p.$$eval('#categorie tr[data-c]', r => r.map(x => x.dataset.c));
  await p.fill(`#cn-${ids[0]}`, 'Over 1600'); await p.press(`#cn-${ids[0]}`, 'Tab');
  await p.fill(`#cd-${ids[0]}`, '1600'); await p.press(`#cd-${ids[0]}`, 'Tab'); await p.waitForTimeout(80);
  await p.click('#btnCat'); await p.waitForTimeout(80);
  ids = await p.$$eval('#categorie tr[data-c]', r => r.map(x => x.dataset.c));
  await p.fill(`#cn-${ids[1]}`, 'Under 1600'); await p.press(`#cn-${ids[1]}`, 'Tab');
  await p.fill(`#ca-${ids[1]}`, '1599'); await p.press(`#ca-${ids[1]}`, 'Tab');
  await p.fill(`#cp-${ids[1]}`, '2'); await p.press(`#cp-${ids[1]}`, 'Tab'); await p.waitForTimeout(80);
  await p.click('#btnCatAuto'); await p.click('#dlgA button.pri'); await p.waitForTimeout(100);
  console.log('atleti per categoria:', await p.$$eval('#categorie tbody tr', r => r.map(x => x.querySelector('td.n').textContent)));
  await p.screenshot({ path: '/tmp/ft/b2-impostazioni.png', fullPage: true });
  // Turno 1: stessa società evitata
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(200);
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return s.tornei[s.corrente]; });
  let t = await S();
  const socDi = id => t.atleti.find(a => a.id === id).societa;
  console.log('turno 1 stessa società:', t.turni[0].abbinamenti.filter(m => socDi(m.a) === socDi(m.b)).length, 'su', t.turni[0].abbinamenti.length);
  for (let k = 0; k < 3; k++) {
    if (k) { await p.click('[data-act=genera]'); await p.waitForTimeout(200); }
    const mids = await p.$$eval('[data-m]', a => [...new Set(a.map(x => x.dataset.m))]);
    for (const m of mids) { await p.selectOption(`#sa-${m}`, '3'); await p.selectOption(`#sb-${m}`, '1'); await p.waitForTimeout(60); }
  }
  console.log('fine svizzero:', (await p.textContent('#v-turni .bar')).replace(/\s+/g, ' ').trim());
  // Classifica per categoria
  await p.click('nav [data-tab=classifica]'); await p.waitForTimeout(150);
  t = await S();
  await p.selectOption('#selCat', t.categorie[1].id); await p.waitForTimeout(150);
  console.log('classifica Under:', await p.textContent('#v-classifica h2'), '| righe', await p.$$eval('#tabClassifica tbody tr', r => r.length), '| premiati', await p.$$eval('#tabClassifica tr.premio', r => r.length));
  await p.screenshot({ path: '/tmp/ft/b2-classifica.png' });
  // Fase finale come turni aggiuntivi
  await p.click('nav [data-tab=turni]'); await p.waitForTimeout(100);
  console.log('bottone fase finale:', await p.textContent('[data-act=genFinale]'));
  await p.click('[data-act=genFinale]'); await p.waitForTimeout(200);
  let giro = 0;
  while (giro++ < 10) {
    console.log('fase', giro, (await p.textContent('#v-turni h2')).trim(), '| chips', await p.$$eval('#v-turni .chips button', b => b.map(x => x.textContent).join(' ')));
    const ids = await p.$$eval('#v-turni article[data-m]', b => b.filter(x => !x.classList.contains('ok') && x.querySelector('[data-side=sa]')).map(x => x.dataset.m));
    for (const id of ids) {
      if (giro === 1 && id === ids[0]) { // prima partita: punteggi dei set nei campi
        for (const [i, a, bb] of [[0, 11, 9], [1, 11, 7], [2, 11, 5]]) { await p.fill(`#pa-${id}-${i}`, String(a)); await p.fill(`#pb-${id}-${i}`, String(bb)); await p.press(`#pb-${id}-${i}`, 'Tab'); await p.waitForTimeout(60); }
        console.log('parziali finale:', JSON.stringify((await S()).finale.tabelloni[0].giri[0].find(m => m.id === id).ris));
      } else { await p.selectOption(`#sa-${id}`, '3'); await p.selectOption(`#sb-${id}`, String(giro % 3)); await p.waitForTimeout(80); }
    }
    if (giro === 1) await p.screenshot({ path: '/tmp/ft/b2-finale1.png', fullPage: true });
    if (!(await p.$('[data-act=genFase]'))) break;
    await p.click('[data-act=genFase]'); await p.waitForTimeout(150);
  }
  console.log('fine:', (await p.textContent('#v-turni .bar')).replace(/\s+/g, ' ').trim());
  await p.click('[data-act=fase][data-f=tab]'); await p.waitForTimeout(100);
  console.log('podio:', (await p.textContent('.tbPod')).trim());
  await p.screenshot({ path: '/tmp/ft/b2-finale.png', fullPage: true });
  t = await S();
  console.log('consolation:', JSON.stringify(t.finale.tabelloni[1].giri.map(g => g.map(m => [m.a && socDi(m.a), m.b && socDi(m.b), !!m.ris]))));
  await p.click('[data-act=fase][data-f="3"]'); await p.waitForTimeout(100); await p.click('[data-act=msgFinale]'); await p.waitForTimeout(100);
  console.log('messaggio finale:', JSON.stringify(await p.evaluate(() => navigator.clipboard.readText())));
  await p.click('nav [data-tab=classifica]'); await p.waitForTimeout(150);
  await p.evaluate(() => { const s = document.getElementById('selCat'); if (s && s.value) { s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await p.waitForTimeout(150);
  console.log('classifica generale:', await p.textContent('#v-classifica h2'), '|', await p.$$eval('#tabClassifica tbody tr', r => r.slice(0, 6).map(x => x.querySelector('td:nth-child(2)').textContent.trim().slice(0, 10) + ' → ' + x.querySelector('.fasecl').textContent)));
  await p.screenshot({ path: '/tmp/ft/b2-generale.png', fullPage: true });
  console.log('opzioni menu:', await p.$$eval('#selFino option', o => o.map(x => x.value + '=' + x.textContent)));
  await p.selectOption('#selFino', '3'); await p.waitForTimeout(150);
  console.log('dopo T3:', await p.textContent('#v-classifica h2'), '| colonna fase:', !!(await p.$('.fasecl')));
  await p.selectOption('#selFino', 'fin'); await p.waitForTimeout(150);
  await p.click('[data-vis=andamento]'); await p.waitForTimeout(150);
  console.log('andamento colonne:', await p.$$eval('table.prog thead th', t => t.map(x => x.textContent).join(',')), '| primo:', await p.$eval('table.prog tbody tr', r => r.textContent.replace(/\s+/g, ' ').slice(0, 90)));
  await p.screenshot({ path: '/tmp/ft/b2-andamento.png', fullPage: true });
  await p.click('[data-vis=tabella]'); await p.waitForTimeout(100);
  await p.click('nav [data-tab=turni]'); await p.waitForTimeout(100);
  console.log('annulla svizzero nascosto:', !(await p.$('[data-act=annulla]')));
  fs.writeFileSync('/tmp/ft/b2-torneo.json', JSON.stringify(await S()));
  // Online: pagina pubblica e schermo in sala
  await p.click('nav [data-tab=online]'); await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(400);
  await p.check('#oOnline'); await p.waitForTimeout(1500);
  const tid = (await S()).id;
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('pub: ' + e.message));
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#classifica`); await q.waitForTimeout(600);
  console.log('pub chips categorie:', await q.$$eval('[data-cat]', a => a.map(x => x.textContent)));
  console.log('pub generale:', await q.$$eval('#app tbody tr', r => r.slice(0, 4).map(x => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 70))));
  await q.click('[data-cat]:nth-child(3)'); await q.waitForTimeout(150);
  console.log('pub categoria:', await q.textContent('#app h2'), '| righe', await q.$$eval('#app tbody tr', r => r.length), '| trofei', await q.$$eval('#app tbody td.pos', r => r.filter(x => x.textContent.includes('🏆')).length));
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#turno`); await q.waitForTimeout(500);
  console.log('pub turno:', (await q.textContent('#app')).replace(/\s+/g, ' ').slice(0, 200));
  await q.click('.chips a:last-child'); await q.waitForTimeout(150);
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#giocatori`); await q.waitForTimeout(300);
  await q.click('a.card'); await q.waitForTimeout(200);
  console.log('scheda giocatore:', (await q.textContent('#app')).replace(/\s+/g, ' ').slice(0, 260));
  await q.screenshot({ path: '/tmp/ft/b3-scheda.png', fullPage: true });
  await q.goto(`http://127.0.0.1:8765/index.html?t=${tid}#turno`); await q.waitForTimeout(300); await q.click('.chips a:last-child'); await q.waitForTimeout(150);
  await q.setViewportSize({ width: 390, height: 900 }); await q.screenshot({ path: '/tmp/ft/b2-pub-finale.png', fullPage: true });
  const sc = await ctx.newPage(); sc.on('pageerror', e => errs.push('schermo: ' + e.message));
  await sc.setViewportSize({ width: 1600, height: 900 });
  await sc.goto(`http://127.0.0.1:8765/schermo.html?t=${tid}`); await sc.waitForTimeout(600);
  for (let i = 0; i < 3; i++) { console.log('schermo', i, (await sc.textContent('#app')).replace(/\s+/g, ' ').slice(0, 90)); await sc.screenshot({ path: `/tmp/ft/b2-schermo${i}.png` }); await sc.keyboard.press('ArrowRight'); await sc.waitForTimeout(200); }
  console.log('errori', errs);
  await b.close();
})();
