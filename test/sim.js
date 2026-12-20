const E = require('../js/engine.js');
let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function nuovo(n, turni, opt={}) {
  const T = { cfg: {...E.cfgDefault(), turni, tavoli: 4, ...opt}, atleti: [], turni: [] };
  for (let i=0;i<n;i++) T.atleti.push({id:'p'+i, nome:'G'+i, ranking: i < n*0.7 ? 3000 - i*50 - Math.floor(rnd()*30) : null, stato:'attivo'});
  return T;
}
function gioca(T) {
  const sx = E.seedIndex(T);
  for (const m of T.turni.at(-1).abbinamenti) {
    const pA = 1/(1+Math.exp((sx[m.a]-sx[m.b])/6));
    const aWins = rnd() < pA; const need = Math.ceil(T.cfg.bestOf/2); const l = Math.floor(rnd()*need);
    if (rnd()<0.02) m.ris = {tipo: aWins?'wo_b':'wo_a'}; else m.ris = aWins? {tipo:'normale', sa:need, sb:l} : {tipo:'normale', sa:l, sb:need};
  }
}
let problems = 0, rematchRounds=0, totalRounds=0, floaters=0, pairsTot=0, impossibili=0;
// Round 1 check: dutch 1 vs n/2+1
{ const T = nuovo(10,5); const r = E.accoppia(T); const so = E.seedOrder(T);
  const ok = r.turno.abbinamenti.every((m,k)=> m.a===so[k] && m.b===so[k+5]);
  console.log('Turno 1 olandese (1-6, 2-7, ...):', ok ? 'OK' : 'NO', r.turno.abbinamenti.map(m=>so.indexOf(m.a)+1+'-'+(so.indexOf(m.b)+1)).join(' '));
}
for (let t=0;t<400;t++){
  const n = 4 + Math.floor(rnd()*60); const maxR = Math.min(n-1, Math.ceil(Math.log2(n))+2);
  const T = nuovo(n, maxR);
  for (let r=0;r<maxR;r++){
    // assenze casuali e ritiri
    const ass = T.atleti.filter(()=>rnd()<0.03).map(a=>a.id);
    if (rnd()<0.05) T.atleti[Math.floor(rnd()*n)].stato='ritirato';
    let res = E.accoppia(T, {assenti: ass});
    if (res.errore) { if (!res.servonoRipetizioni) {problems++; console.log(res.errore);} res = E.accoppia(T,{assenti:ass, consentiRipetizioni:true}); rematchRounds++; if(res.errore){impossibili++; break;} }
    totalRounds++;
    const tr = res.turno; const st = E.calcola(T);
    // checks
    const seen = new Set();
    for (const m of tr.abbinamenti) { for (const x of [m.a,m.b]) { if (seen.has(x)) {problems++; console.log('doppio',x);} seen.add(x);} 
      if (st[m.a].incontrati.has(m.b) && !m.ripetuto) {problems++; console.log('rematch non segnalato');}
      if (st[m.a].punti !== st[m.b].punti) floaters++; pairsTot++; }
    if (tr.bye) { if (seen.has(tr.bye)) problems++; seen.add(tr.bye); }
    const attesi = T.atleti.filter(a=>a.stato!=='ritirato' && !ass.includes(a.id)).map(a=>a.id);
    if (seen.size !== attesi.length || attesi.some(a=>!seen.has(a))) { problems++; console.log('copertura errata'); }
    if (attesi.length%2===1 && !tr.bye) problems++;
    if (tr.bye && st[tr.bye].bye>0 && !res.avvisi.length) { problems++; console.log('doppio bye non segnalato'); }
    T.turni.push(tr); gioca(T);
  }
  // classifica coerente
  const cl = E.classifica(T); for (let i=1;i<cl.length;i++) if (cl[i].punti > cl[i-1].punti) { problems++; console.log('classifica non ordinata'); }
}
console.log({tornei:400, turniTotali: totalRounds, problemi: problems, turniCheHannoRichiestoRipetizioni: rematchRounds, impossibili, quotaCoppieAPunteggioDiverso: (floaters/pairsTot).toFixed(3)});
// tempo con 150 atleti
const T = nuovo(150, 9); const t0=Date.now(); for (let r=0;r<9;r++){ T.turni.push(E.accoppia(T).turno); gioca(T);} console.log('150 atleti, 9 turni: ms', Date.now()-t0);
// floater ideale: gruppo dispari -> esattamente 1 fluttuante per gruppo dispari
