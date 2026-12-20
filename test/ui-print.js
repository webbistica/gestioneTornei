const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 760, height: 1000 } });
  await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
  await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(500);
  // riusa lo stato del test precedente (stesso origin? nuovo contesto: no) -> rifacciamo minimo
  await p.click('#btnNuovo'); await p.fill('#dlgNome', 'Prova stampa'); await p.click('#dlgA button.pri');
  await p.click('nav [data-tab=atleti]'); await p.click('summary');
  await p.fill('#elenco', 'Sfameni Giampiero\nFaso Danilo\nMarkova Yuliya'); await p.click('#btnElenco'); await p.click('#dlgA button');
  await p.click('nav [data-tab=online]');
  await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button[type=submit]'); await p.waitForTimeout(300);
  await p.check('#oOnline'); await p.waitForTimeout(300); await p.click('#btnCodici'); await p.waitForTimeout(1800);
  await p.evaluate(() => { window.print = () => {}; });
  await p.click('#btnStampaCodici'); await p.waitForTimeout(200);
  await p.emulateMedia({ media: 'print' });
  await p.screenshot({ path: '/tmp/pr1.png' });
  const q = await ctx.newPage();
  const tid = await p.evaluate(() => JSON.parse(localStorage.getItem('__mockdb')).tornei[0].id);
  await q.goto('http://127.0.0.1:8765/index.html?t=' + tid); await q.waitForTimeout(500);
  await q.screenshot({ path: '/tmp/pr2.png' });
  await b.close();
})();
