// Vista Lista della scheda Turni: inserimento veloce da tastiera.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova lista'); await p.click('#dlgA button.pri');
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', Array.from({ length: 9 }, (_, i) => `Giocatore ${String.fromCharCode(65 + i)}; Club; ${2000 - i * 100}`).join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(150);
  await p.click('[data-vt=lista]'); await p.waitForTimeout(100);
  const mids = await p.$$eval('tbody[data-m]', a => a.map(x => x.dataset.m));
  console.log('righe:', mids.length, '| bye mostrato:', await p.isVisible('.byec'));
  // riga 1: solo tastiera, Tab tra i campi
  await p.click(`#pa-${mids[0]}-0`);
  for (const [x, y] of [[11, 4], [11, 6], [9, 11], [11, 8]]) { await p.keyboard.type(String(x)); await p.keyboard.press('Tab'); await p.keyboard.type(String(y)); await p.keyboard.press('Tab'); await p.waitForTimeout(40); }
  await p.waitForTimeout(150);
  console.log('riga 1:', await p.inputValue(`#sa-${mids[0]}`), '-', await p.inputValue(`#sb-${mids[0]}`), '| ok:', await p.$eval(`tbody[data-m="${mids[0]}"]`, x => x.classList.contains('ok')), '| focus:', await p.evaluate(() => document.activeElement.id));
  // riga 2: solo set vinti
  await p.selectOption(`#sa-${mids[1]}`, '1'); await p.selectOption(`#sb-${mids[1]}`, '3'); await p.waitForTimeout(100);
  // riga 3: forfait
  await p.selectOption(`#tp-${mids[2]}`, 'wo_a'); await p.waitForTimeout(100);
  // riga 4: errore
  await p.fill(`#pa-${mids[3]}-0`, '11'); await p.fill(`#pb-${mids[3]}-0`, '10'); await p.press(`#pb-${mids[3]}-0`, 'Tab'); await p.waitForTimeout(100);
  console.log('errore riga 4:', await p.textContent(`#err-${mids[3]}`));
  const loc = JSON.parse(await p.evaluate(() => localStorage.getItem('torneo-svizzero-pingpong-v1')));
  const r = loc.tornei[loc.corrente].turni[0].abbinamenti;
  console.log('salvati:', r.slice(0, 3).map(m => JSON.stringify(m.ris)).join(' | '));
  await p.screenshot({ path: '/tmp/lista.png', fullPage: true });
  await p.reload(); await p.waitForTimeout(400); await p.click('nav [data-tab=turni]');
  console.log('vista ricordata:', await p.isVisible('table.lista'));
  await p.click('[data-vt=griglia]'); console.log('griglia:', await p.isVisible('.grid article'));
  console.log('errori', errs);
  await b.close();
})();
