// Cambio di un atleta scelto per errore dalla classifica FITeT, a torneo iniziato.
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
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova cambia'); await p.click('#dlgA button.pri');
  await p.click('nav [data-tab=atleti]');
  // due tesserati FITeT dalla ricerca + altri a mano
  for (const q of ['amato', 'lo ']) { await p.fill('#fCerca', q); await p.waitForTimeout(100); await p.click('#fRis li[data-i="0"]'); }
  await p.click('summary');
  await p.fill('#elenco', ['Giocatore C; Club; 1500', 'Giocatore D; Club; 1400'].join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(150);
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return s.tornei[s.corrente]; });
  const s0 = await S(), a0 = s0.atleti[0];
  const m0 = s0.turni[0].abbinamenti.find(m => m.a === a0.id || m.b === a0.id);
  await p.selectOption(`#sa-${m0.id}`, '3'); await p.selectOption(`#sb-${m0.id}`, '1'); await p.waitForTimeout(100);
  console.log('prima:', a0.nome, a0.fitetId, a0.societa);
  await p.click('nav [data-tab=atleti]');
  await p.click(`tr[data-a="${a0.id}"] [data-act=cambia]`); await p.waitForTimeout(100);
  await p.fill('#cfCerca', 'amato'); await p.waitForTimeout(100);
  await p.screenshot({ path: '/tmp/ft/cambia.png' });
  console.log('risultati ricerca:', await p.$$eval('#cfRis li', l => l.length));
  await p.click('#cfRis li[data-i="1"]'); await p.waitForTimeout(150);
  const s1 = await S(), a1 = s1.atleti.find(a => a.id === a0.id);
  console.log('dopo:', a1.nome, a1.fitetId, a1.societa, '| id uguale:', a1.id === a0.id, '| risultato tenuto:', JSON.stringify(s1.turni[0].abbinamenti.find(m => m.id === m0.id).ris), '| dialog chiuso:', !(await p.$('#dlg[open]')));
  console.log('nome in riga:', await p.inputValue(`#n-${a0.id}`));
  // nome corretto a mano: scollega il tesserato
  const a2 = s1.atleti[1];
  await p.fill(`#n-${a2.id}`, 'Nome Inventato'); await p.press(`#n-${a2.id}`, 'Tab'); await p.waitForTimeout(100);
  const s2 = await S();
  console.log('a mano:', s2.atleti[1].nome, '| fitetId:', s2.atleti[1].fitetId ?? 'scollegato');
  console.log('errori', errs);
  await b.close();
})();
