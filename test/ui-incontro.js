// Incontro aggiunto a mano a turno generato (ritardatari, bye).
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
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return s.tornei[s.corrente]; });
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(400);
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova incontro'); await p.click('#dlgA button.pri');
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', Array.from({ length: 7 }, (_, i) => `Giocatore ${String.fromCharCode(65 + i)}; Club${i}; ${2000 - i * 100}`).join('\n'));
  await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=turni]'); await p.click('[data-act=genera]'); await p.waitForTimeout(150);
  console.log('bottone senza ritardatari:', !!(await p.$('[data-act=aggIncontro]')));
  // arriva un ritardatario a turno generato
  await p.click('nav [data-tab=atleti]'); await p.fill('#elenco', 'Ritardo Uno; ClubR; 1500'); await p.click('#btnElenco'); await p.click('#dlgA button');
  let s = await S(); const rit = s.atleti.find(a => a.nome === 'Ritardo Uno'), bye = s.turni[0].bye;
  console.log('ritardatario daTurno:', rit.daTurno, '| bye:', s.atleti.find(a => a.id === bye).nome);
  await p.click('nav [data-tab=turni]'); await p.waitForTimeout(100);
  await p.click('[data-act=aggIncontro]'); await p.waitForTimeout(100);
  console.log('opzioni:', await p.$$eval('#aiA option', o => o.map(x => x.textContent)));
  await p.selectOption('#aiA', bye); await p.selectOption('#aiB', rit.id); await p.waitForTimeout(50);
  await p.screenshot({ path: '/tmp/ft/incontro.png' });
  await p.click('#dlgA button.pri'); await p.waitForTimeout(150);
  s = await S(); let r = s.turni[0], m = r.abbinamenti.find(x => x.manuale);
  console.log('dopo:', r.abbinamenti.length, 'partite | bye:', r.bye, '| manuale:', m.id, 'tav', m.tavolo, '| daTurno:', s.atleti.find(a => a.id === rit.id).daTurno, '| card:', await p.textContent(`[data-m="${m.id}"] .mh`));
  // togli e rimetti
  await p.click(`[data-m="${m.id}"] [data-act=togliIncontro]`); await p.click('#dlgA button.pri'); await p.waitForTimeout(150);
  s = await S(); r = s.turni[0];
  console.log('tolto:', r.abbinamenti.length, 'partite | bye ripristinato:', r.bye === bye, '| daTurno:', s.atleti.find(a => a.id === rit.id).daTurno);
  await p.click('[data-act=aggIncontro]'); await p.selectOption('#aiA', bye); await p.selectOption('#aiB', rit.id); await p.click('#dlgA button.pri'); await p.waitForTimeout(150);
  // tutti i risultati: vince sempre "a" 3-0
  s = await S();
  for (const x of s.turni[0].abbinamenti) { await p.selectOption(`#sa-${x.id}`, '3'); await p.selectOption(`#sb-${x.id}`, '0'); await p.waitForTimeout(40); }
  await p.waitForTimeout(100);
  const cl = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); const t = s.tornei[s.corrente]; return Engine.classifica(t).map(c => t.atleti.find(a => a.id === c.id).nome + ':' + c.punti + ':' + c.storia.map(z => z.tipo).join('')); });
  console.log('classifica:', cl.join(' | '));
  console.log('genera T2 attivo:', await p.isEnabled('[data-act=genera]'));
  await p.click('[data-act=genera]'); await p.waitForTimeout(150);
  s = await S(); console.log('T2:', s.turni[1].abbinamenti.length, 'partite, bye', s.turni[1].bye);
  console.log('errori', errs);
  await b.close();
})();
