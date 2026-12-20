const E = require('../js/engine.js');
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
// 1) matching vs brute force
function brute(n, edges, maxcard) {
  const w = {}; for (const [i,j,x] of edges) w[i+','+j]=w[j+','+i]=x;
  let best = {card:-1, wt:-Infinity};
  const used = new Array(n).fill(false);
  function go(i, card, wt) {
    while (i<n && used[i]) i++;
    if (i>=n) { if (maxcard ? (card>best.card || (card===best.card && wt>best.wt)) : wt>best.wt) best={card,wt}; return; }
    used[i]=true;
    go(i+1, card, wt);
    for (let j=i+1;j<n;j++) if(!used[j] && w[i+','+j]!==undefined){used[j]=true; go(i+1,card+1,wt+w[i+','+j]); used[j]=false;}
    used[i]=false;
  }
  go(0,0,0); return best;
}
let bad=0;
for (let t=0;t<3000;t++){
  const n = 2+Math.floor(rnd()*9); const edges=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++) if(rnd()<0.6) edges.push([i,j,1+Math.floor(rnd()*(rnd()<0.5?10:1000))]);
  if(!edges.length) continue;
  const mc = rnd()<0.5;
  const mate = E.maxWeightMatching(edges, mc);
  let card=0, wt=0; const w={}; for(const [i,j,x] of edges) w[i+','+j]=x;
  for(let i=0;i<mate.length;i++){ if(mate[i]>i){card++; wt+=w[i+','+mate[i]];} if(mate[i]>=0 && mate[mate[i]]!==i) bad++; }
  const b = brute(n, edges, mc);
  if (wt!==b.wt || (mc && card!==b.card)) { bad++; if(bad<5) console.log('MISMATCH', n, JSON.stringify(edges), mc, wt, b); }
}
console.log('matching test mismatches:', bad);
