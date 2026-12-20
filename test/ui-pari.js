// Pareggio (set pari) e campi dei set sempre visibili.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 760, height: 1000 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova pareggi'); await p.click('#dlgA button.pri');
  console.log('PN nascosto con 5 set:', await p.isHidden('#lPN'));
  await p.selectOption('#cBestOf', '4');
  console.log('PN visibile con 4 set:', await p.isVisible('#lPN'), '|', await p.textContent('#notaPareggio'));
  await p.fill('#cPV', '3'); await p.press('#cPV', 'Tab'); await p.fill('#cPN', '1'); await p.press('#cPN', 'Tab');
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', ['Anna A; X; 1500', 'Bruno B; X; 1400', 'Carla C; Y; 1300', 'Dario D; Y; 1200'].join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(200);
  const mids = await p.$$eval('article[data-m]', a => a.map(x => x.dataset.m));
  console.log('campi set visibili subito:', await p.isVisible(`#pa-${mids[0]}-0`), 'set per partita:', await p.$$eval(`article[data-m="${mids[0]}"] [data-pz="0"]`, x => x.length));
  // partita 1: 2-2 digitando con Tab
  const tipo = async (mid, sets) => { for (let i = 0; i < sets.length; i++) { await p.click(`#pa-${mid}-${i}`); await p.keyboard.type(String(sets[i][0])); await p.keyboard.press('Tab'); await p.keyboard.type(String(sets[i][1])); await p.keyboard.press('Tab'); await p.waitForTimeout(60); } };
  await tipo(mids[0], [[11, 5], [5, 11]]);
  console.log('dopo 2 set: selettori', await p.inputValue(`#sa-${mids[0]}`), '-', await p.inputValue(`#sb-${mids[0]}`), '|', await p.textContent(`#err-${mids[0]}`));
  await tipo(mids[0].replace(/^/, ''), []);
  for (const [i, s] of [[2, [11, 9]], [3, [8, 11]]]) { await p.fill(`#pa-${mids[0]}-${i}`, String(s[0])); await p.fill(`#pb-${mids[0]}-${i}`, String(s[1])); await p.press(`#pb-${mids[0]}-${i}`, 'Tab'); await p.waitForTimeout(80); }
  console.log('partita 1:', await p.inputValue(`#sa-${mids[0]}`), '-', await p.inputValue(`#sb-${mids[0]}`), 'ok?', await p.$eval(`article[data-m="${mids[0]}"]`, x => x.classList.contains('ok')), 'focus su', await p.evaluate(() => document.activeElement.id));
  // partita 2: 3-1 dai selettori
  await p.selectOption(`#sa-${mids[1]}`, '3'); await p.selectOption(`#sb-${mids[1]}`, '1'); await p.waitForTimeout(100);
  console.log('errore 3-1:', JSON.stringify(await p.textContent(`#err-${mids[1]}`)));
  await p.selectOption(`#sa-${mids[1]}`, '2'); await p.waitForTimeout(100);
  console.log('2-1 su 4:', await p.textContent(`#err-${mids[1]}`));
  await p.selectOption(`#sa-${mids[1]}`, '3'); await p.waitForTimeout(100);
  await p.click('nav [data-tab=classifica]');
  console.log((await p.$$eval('#tabClassifica tr', r => r.map(x => [...x.cells].map(c => c.textContent.trim()).join(' | ')))).join('\n'));
  await p.screenshot({ path: '/tmp/pari-cl.png' });
  await p.click('nav [data-tab=turni]'); await p.screenshot({ path: '/tmp/pari-turno.png', fullPage: true });
  console.log('errori', errs);
  await b.close();
})();
