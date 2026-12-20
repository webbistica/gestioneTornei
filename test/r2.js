const E = require('../js/engine.js');
const T = { cfg: {...E.cfgDefault(), turni:3, tavoli:3}, atleti: [], turni: [] };
for (let i=0;i<9;i++) T.atleti.push({id:'p'+(i+1), nome:'G'+(i+1), ranking: 2000-i*10, stato:'attivo'});
const so=E.seedOrder(T), s=id=>so.indexOf(id)+1;
for (let r=0;r<3;r++){ const res=E.accoppia(T); const t=res.turno;
  console.log('Turno',r+1, t.abbinamenti.map(m=>`T${m.tavolo}/b${m.batteria}: ${s(m.a)}(${m.puntiPrima[0]})-${s(m.b)}(${m.puntiPrima[1]})`).join('  '), 'bye', t.bye && s(t.bye));
  for (const m of t.abbinamenti) m.ris = s(m.a)<s(m.b)?{tipo:'normale',sa:3,sb:1}:{tipo:'normale',sa:0,sb:3};
  T.turni.push(t);
}
console.log(E.classifica(T).map(c=>`${c.pos}. G${s(c.id)} ${c.punti} [${c.spareggi}]`).join('\n'));
