// Logo del torneo e vista "Andamento" della classifica.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const LOGO = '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';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 1100 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('admin: ' + e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  // torneo con 10 atleti e 4 turni giocati a caso
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova andamento'); await p.click('#dlgA button.pri');
  await p.setInputFiles('#cLogo', { name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(LOGO, 'base64') }); await p.waitForFunction(() => !document.getElementById('cLogoPrev').hidden, null, { timeout: 5000 });
  const loc0 = JSON.parse(await p.evaluate(() => localStorage.getItem('torneo-svizzero-pingpong-v1')));
  const lg = loc0.tornei[loc0.corrente].logo || '';
  console.log('logo salvato:', lg.slice(0, 22), Math.round(lg.length / 1024) + ' KB', '| in testata:', await p.isVisible('#logo'));
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', Array.from({ length: 10 }, (_, i) => `Atleta ${String.fromCharCode(65 + i)}; Club; ${2000 - i * 100}`).join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 4; r++) {
    await p.click('[data-act=genera]'); await p.waitForTimeout(150);
    const mids = await p.$$eval('article[data-m]', a => a.map(x => x.dataset.m));
    for (const mid of mids) { const w = rnd() < .5; await p.selectOption(`#sa-${mid}`, w ? '3' : String(Math.floor(rnd() * 3))); await p.selectOption(`#sb-${mid}`, w ? String(Math.floor(rnd() * 3)) : '3'); await p.waitForTimeout(30); }
  }
  await p.click('nav [data-tab=classifica]'); await p.click('[data-vis=andamento]'); await p.waitForTimeout(150);
  console.log('linee:', await p.$$eval('.bump .ln', x => x.length), '| righe tabella:', await p.$$eval('.prog tbody tr', x => x.length));
  console.log('dettaglio:', (await p.textContent('.bsel')).slice(0, 120));
  await p.click('.prog tbody tr:nth-child(6)'); await p.waitForTimeout(100);
  console.log('dopo clic riga 6:', (await p.textContent('.bsel')).slice(0, 60));
  await p.screenshot({ path: '/tmp/and-adm.png', fullPage: true });
  // pubblica e guarda dal telefono
  await p.click('nav [data-tab=online]');
  await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(300);
  await p.check('#oOnline'); await p.waitForTimeout(1800);
  const db = JSON.parse(await p.evaluate(() => localStorage.getItem('__mockdb')));
  const m = await b.newContext({ viewport: { width: 390, height: 844 } });
  for (const [re, f] of [[/supabase-js/, 'mock-supabase.js']]) await m.route(re, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/' + f, 'utf8') }));
  await m.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await m.route(/fonts\./, r => r.abort());
  const q = await m.newPage(); q.on('pageerror', e => errs.push('pub: ' + e.message));
  await q.goto('http://127.0.0.1:8765/index.html'); await q.evaluate(d => localStorage.setItem('__mockdb', d), JSON.stringify(db));
  await q.goto(`http://127.0.0.1:8765/index.html?t=${db.tornei[0].id}#classifica`); await q.waitForTimeout(600);
  console.log('logo pubblico:', await q.isVisible('#logo'));
  await q.click('[data-vis=andamento]'); await q.waitForTimeout(150);
  await q.screenshot({ path: '/tmp/and-pub.png', fullPage: true });
  console.log('errori', errs);
  await b.close();
})();
