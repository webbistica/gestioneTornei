// Lo stesso torneo da due dispositivi: archivio nell'account, aggiornamenti, conflitti, eliminazione.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
let db = null;   // database finto condiviso dai due "dispositivi"
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  async function dispositivo(nome, extra = '') {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(`window.MOCK_REMOTO = '/__mockdb'; ${extra}`);
    await ctx.route(/__mockdb/, r => r.request().method() === 'POST' ? (db = r.request().postData(), r.fulfill({ body: 'ok' })) : r.fulfill({ body: db || '' }));
    await ctx.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/mock-supabase.js', 'utf8') }));
    await ctx.route(/qrcode-generator/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(__dirname + '/qrcode.js', 'utf8') }));
    await ctx.route(/js\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'k'}" }));
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(nome + ': ' + e.message));
    await p.goto('http://127.0.0.1:8765/admin.html'); await p.waitForTimeout(300);
    return p;
  }
  const accedi = async p => { await p.click('nav [data-tab=online]'); await p.fill('#lEmail', 'org@example.com'); await p.fill('#lPass', 'password123'); await p.click('#fLogin button.pri'); await p.waitForTimeout(900); };
  const archivio = () => JSON.parse(db || '{}').archivio || [];
  const tornei = p => p.$$eval('#selTorneo option', o => o.map(x => x.textContent));
  const sveglia = async p => { await p.evaluate(() => dispatchEvent(new Event('focus'))); await p.waitForTimeout(900); };
  const nRis = p => p.evaluate(() => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); const t = S.tornei[S.corrente]; return t.turni.flatMap(r => r.abbinamenti).filter(m => m.ris).length; });

  // Mac: torneo creato prima di accedere, poi accesso → finisce nell'account
  const mac = await dispositivo('mac');
  await mac.click('#btnNuovo'); await mac.fill('#dlgNome', 'Torneo Mac'); await mac.click('#dlgA button.pri');
  await mac.click('nav [data-tab=atleti]'); await mac.click('summary');
  await mac.fill('#elenco', ['Anna A; X; 1500', 'Bruno B; X; 1400', 'Carla C; Y; 1300', 'Dario D; Y; 1200'].join('\n'));
  await mac.click('#btnElenco'); await mac.click('#dlgA button');
  console.log('prima di accedere, archivio:', archivio().length, '| stato:', await mac.textContent('#sync'));
  await accedi(mac);
  console.log('dopo accesso Mac, archivio:', archivio().map(r => `${r.nome} v${r.versione} atleti ${r.dati.atleti.length}`), '| esempio caricato?', archivio().some(r => r.dati.esempio));
  console.log('stato Mac:', await mac.textContent('#sync'), '| nota:', (await mac.textContent('#v-online')).includes('salvati nel tuo account'));

  // Telefono: accede e ritrova il torneo
  const tel = await dispositivo('telefono', 'window.innerWidth;');
  console.log('telefono prima:', await tornei(tel));
  await accedi(tel);
  console.log('telefono dopo accesso:', await tornei(tel), '| corrente:', await tel.$eval('#selTorneo', s => s.selectedOptions[0].textContent));

  // Telefono genera il turno 1 → il Mac lo vede
  await tel.click('nav [data-tab=turni]'); await tel.click('[data-act=genera]'); await tel.waitForTimeout(1200);
  console.log('archivio dopo turno dal telefono: v' + archivio().find(r => r.nome === 'Torneo Mac').versione, 'turni', archivio()[0].dati.turni.length);
  await sveglia(mac);
  await mac.click('nav [data-tab=turni]');
  console.log('Mac vede il turno:', await mac.$$eval('[data-m], .card[data-m]', a => a.length) > 0, '| turni locali Mac:', await mac.evaluate(() => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); return S.tornei[S.corrente].turni.length; }));

  // Conflitto: Mac senza rete inserisce un risultato, il telefono un altro
  await mac.evaluate(() => { window.MOCK_GUASTO = true; });
  const mids = await mac.$$eval('[data-m]', a => [...new Set(a.map(x => x.dataset.m))]);
  await mac.selectOption(`#sa-${mids[0]}`, '3'); await mac.selectOption(`#sb-${mids[0]}`, '0'); await mac.waitForTimeout(1200);
  console.log('Mac senza rete:', await mac.textContent('#sync'));
  await sveglia(tel); await tel.click('nav [data-tab=turni]'); await tel.waitForTimeout(200);
  await tel.selectOption(`#sa-${mids[1]}`, '1'); await tel.selectOption(`#sb-${mids[1]}`, '3'); await tel.waitForTimeout(1200);
  console.log('archivio dopo risultato telefono: v' + archivio()[0].versione);
  await mac.evaluate(() => { window.MOCK_GUASTO = false; dispatchEvent(new Event('online')); });
  await mac.waitForSelector('#dlg[open]', { timeout: 4000 });
  console.log('dialogo Mac:', await mac.textContent('#dlgT'), '|', (await mac.textContent('#dlgA')).trim());
  await mac.click('#dlgA button.pri'); await mac.waitForTimeout(1200);
  const a0 = archivio()[0];
  console.log('dopo "tieni questo": v' + a0.versione, 'risultati online', a0.dati.turni[0].abbinamenti.filter(m => m.ris).length, '| Mac', await nRis(mac));
  await sveglia(tel);
  console.log('telefono allineato:', await nRis(tel), 'risultati');

  // Secondo conflitto: questa volta il Mac sceglie la versione dell'altro dispositivo
  await mac.evaluate(() => { window.MOCK_GUASTO = true; });
  await mac.click('nav [data-tab=turni]'); await mac.waitForTimeout(100);
  await mac.selectOption(`#sa-${mids[1]}`, '3'); await mac.selectOption(`#sb-${mids[1]}`, '2'); await mac.waitForTimeout(1200);
  await tel.click('nav [data-tab=turni]'); await tel.waitForTimeout(100);
  await tel.selectOption(`#sa-${mids[1]}`, '0'); await tel.selectOption(`#sb-${mids[1]}`, '3'); await tel.waitForTimeout(1200);
  await mac.evaluate(() => { window.MOCK_GUASTO = false; dispatchEvent(new Event('online')); });
  await mac.waitForSelector('#dlg[open]', { timeout: 4000 });
  await mac.click('#dlgA button:not(.pri)'); await mac.waitForTimeout(1200);
  const ris = p => p.evaluate(m => { const S = JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')); const x = S.tornei[S.corrente].turni[0].abbinamenti.find(y => y.id === m).ris; return x && `${x.sa}-${x.sb}`; }, mids[1]);
  console.log('dopo "quella dell\'altro": Mac', await ris(mac), '| telefono', await ris(tel), '| online', (r => `${r.sa}-${r.sb}`)(archivio()[0].dati.turni[0].abbinamenti.find(y => y.id === mids[1]).ris), '| pendenti Mac', await mac.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('torneo-svizzero-pingpong-v1')).pendenti).length));

  // Eliminato dal telefono → sparisce dal Mac
  await tel.click('nav [data-tab=impostazioni]'); await tel.click('#btnElimina'); await tel.click('#dlgA button.pri'); await tel.waitForTimeout(1000);
  console.log('archivio dopo eliminazione:', archivio().map(r => r.nome));
  await sveglia(mac);
  console.log('Mac dopo eliminazione:', await tornei(mac));

  // Senza tabella archivio: si lavora come prima, con un avviso
  const vecchio = await dispositivo('senza-archivio', 'window.MOCK_SENZA_ARCHIVIO = true;');
  await accedi(vecchio);
  console.log('senza archivio:', await vecchio.textContent('#sync'), '| nota:', (await vecchio.textContent('#v-online')).includes('archivio.sql'));
  console.log('errori', errs);
  await b.close();
})();
