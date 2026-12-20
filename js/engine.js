/* Motore del torneo: accoppiamenti svizzeri, punteggi, classifica.
   Nessuna dipendenza dal DOM: testabile in Node. */
const Engine = (() => {

  /* ---------- Matching di peso massimo (algoritmo di Edmonds, blossom) ----------
     Porting dell'implementazione di riferimento di J. van Rantwijk (mwmatching.py). */
  function maxWeightMatching(edges, maxcardinality) {
    const nedge = edges.length;
    let nvertex = 0;
    for (const [i, j] of edges) nvertex = Math.max(nvertex, i + 1, j + 1);
    if (!nedge) return new Array(nvertex).fill(-1);
    let maxweight = 0;
    for (const e of edges) maxweight = Math.max(maxweight, e[2]);
    const endpoint = [];
    for (let p = 0; p < 2 * nedge; p++) endpoint.push(edges[p >> 1][p % 2]);
    const neighbend = Array.from({ length: nvertex }, () => []);
    for (let k = 0; k < nedge; k++) {
      const [i, j] = edges[k];
      neighbend[i].push(2 * k + 1);
      neighbend[j].push(2 * k);
    }
    const mate = new Array(nvertex).fill(-1);
    const label = new Array(2 * nvertex).fill(0);
    const labelend = new Array(2 * nvertex).fill(-1);
    const inblossom = [...Array(nvertex).keys()];
    const blossomparent = new Array(2 * nvertex).fill(-1);
    let blossomchilds = new Array(2 * nvertex).fill(null);
    const blossombase = [...Array(nvertex).keys()].concat(new Array(nvertex).fill(-1));
    let blossomendps = new Array(2 * nvertex).fill(null);
    let bestedge = new Array(2 * nvertex).fill(-1);
    const blossombestedges = new Array(2 * nvertex).fill(null);
    const unusedblossoms = [];
    for (let b = nvertex; b < 2 * nvertex; b++) unusedblossoms.push(b);
    const dualvar = new Array(nvertex).fill(maxweight).concat(new Array(nvertex).fill(0));
    let allowedge = new Array(nedge).fill(false);
    let queue = [];

    const slack = k => { const [i, j, wt] = edges[k]; return dualvar[i] + dualvar[j] - 2 * wt; };
    function blossomLeaves(b, out = []) {
      if (b < nvertex) out.push(b);
      else for (const t of blossomchilds[b]) { if (t < nvertex) out.push(t); else blossomLeaves(t, out); }
      return out;
    }
    function assignLabel(w, t, p) {
      const b = inblossom[w];
      label[w] = label[b] = t;
      labelend[w] = labelend[b] = p;
      bestedge[w] = bestedge[b] = -1;
      if (t === 1) queue.push(...blossomLeaves(b));
      else if (t === 2) {
        const base = blossombase[b];
        assignLabel(endpoint[mate[base]], 1, mate[base] ^ 1);
      }
    }
    function scanBlossom(v, w) {
      const path = [];
      let base = -1;
      while (v !== -1 || w !== -1) {
        let b = inblossom[v];
        if (label[b] & 4) { base = blossombase[b]; break; }
        path.push(b);
        label[b] = 5;
        if (labelend[b] === -1) v = -1;
        else {
          v = endpoint[labelend[b]];
          b = inblossom[v];
          v = endpoint[labelend[b]];
        }
        if (w !== -1) { const t = v; v = w; w = t; }
      }
      for (const b of path) label[b] = 1;
      return base;
    }
    function addBlossom(base, k) {
      let [v, w] = edges[k];
      const bb = inblossom[base];
      let bv = inblossom[v], bw = inblossom[w];
      const b = unusedblossoms.pop();
      blossombase[b] = base;
      blossomparent[b] = -1;
      blossomparent[bb] = b;
      let path = [], endps = [];
      while (bv !== bb) {
        blossomparent[bv] = b;
        path.push(bv);
        endps.push(labelend[bv]);
        v = endpoint[labelend[bv]];
        bv = inblossom[v];
      }
      path.push(bb);
      path.reverse();
      endps.reverse();
      endps.push(2 * k);
      while (bw !== bb) {
        blossomparent[bw] = b;
        path.push(bw);
        endps.push(labelend[bw] ^ 1);
        w = endpoint[labelend[bw]];
        bw = inblossom[w];
      }
      blossomchilds[b] = path;
      blossomendps[b] = endps;
      label[b] = 1;
      labelend[b] = labelend[bb];
      dualvar[b] = 0;
      for (const x of blossomLeaves(b)) {
        if (label[inblossom[x]] === 2) queue.push(x);
        inblossom[x] = b;
      }
      const bestedgeto = new Array(2 * nvertex).fill(-1);
      for (const c of path) {
        let nblists;
        if (blossombestedges[c] === null) nblists = blossomLeaves(c).map(x => neighbend[x].map(p => p >> 1));
        else nblists = [blossombestedges[c]];
        for (const nblist of nblists) for (const kk of nblist) {
          let [i, j] = edges[kk];
          if (inblossom[j] === b) { const t = i; i = j; j = t; }
          const bj = inblossom[j];
          if (bj !== b && label[bj] === 1 && (bestedgeto[bj] === -1 || slack(kk) < slack(bestedgeto[bj])))
            bestedgeto[bj] = kk;
        }
        blossombestedges[c] = null;
        bestedge[c] = -1;
      }
      blossombestedges[b] = bestedgeto.filter(x => x !== -1);
      bestedge[b] = -1;
      for (const kk of blossombestedges[b])
        if (bestedge[b] === -1 || slack(kk) < slack(bestedge[b])) bestedge[b] = kk;
    }
    function expandBlossom(b, endstage) {
      for (const s of blossomchilds[b]) {
        blossomparent[s] = -1;
        if (s < nvertex) inblossom[s] = s;
        else if (endstage && dualvar[s] === 0) expandBlossom(s, endstage);
        else for (const v of blossomLeaves(s)) inblossom[v] = s;
      }
      if (!endstage && label[b] === 2) {
        const ch = blossomchilds[b], ep = blossomendps[b];
        const entrychild = inblossom[endpoint[labelend[b] ^ 1]];
        let j = ch.indexOf(entrychild), jstep, endptrick;
        if (j & 1) { j -= ch.length; jstep = 1; endptrick = 0; }
        else { jstep = -1; endptrick = 1; }
        let p = labelend[b];
        while (j !== 0) {
          label[endpoint[p ^ 1]] = 0;
          label[endpoint[ep.at(j - endptrick) ^ endptrick ^ 1]] = 0;
          assignLabel(endpoint[p ^ 1], 2, p);
          allowedge[ep.at(j - endptrick) >> 1] = true;
          j += jstep;
          p = ep.at(j - endptrick) ^ endptrick;
          allowedge[p >> 1] = true;
          j += jstep;
        }
        let bv = ch.at(j);
        label[endpoint[p ^ 1]] = label[bv] = 2;
        labelend[endpoint[p ^ 1]] = labelend[bv] = p;
        bestedge[bv] = -1;
        j += jstep;
        while (ch.at(j) !== entrychild) {
          bv = ch.at(j);
          if (label[bv] === 1) { j += jstep; continue; }
          let v = -1;
          for (const x of blossomLeaves(bv)) { v = x; if (label[x] !== 0) break; }
          if (label[v] !== 0) {
            label[v] = 0;
            label[endpoint[mate[blossombase[bv]]]] = 0;
            assignLabel(v, 2, labelend[v]);
          }
          j += jstep;
        }
      }
      label[b] = labelend[b] = -1;
      blossomchilds[b] = blossomendps[b] = null;
      blossombase[b] = -1;
      blossombestedges[b] = null;
      bestedge[b] = -1;
      unusedblossoms.push(b);
    }
    function augmentBlossom(b, v) {
      let t = v;
      while (blossomparent[t] !== b) t = blossomparent[t];
      if (t >= nvertex) augmentBlossom(t, v);
      const ch = blossomchilds[b], ep = blossomendps[b];
      const i = ch.indexOf(t);
      let j = i, jstep, endptrick;
      if (i & 1) { j -= ch.length; jstep = 1; endptrick = 0; }
      else { jstep = -1; endptrick = 1; }
      while (j !== 0) {
        j += jstep;
        t = ch.at(j);
        const p = ep.at(j - endptrick) ^ endptrick;
        if (t >= nvertex) augmentBlossom(t, endpoint[p]);
        j += jstep;
        t = ch.at(j);
        if (t >= nvertex) augmentBlossom(t, endpoint[p ^ 1]);
        mate[endpoint[p]] = p ^ 1;
        mate[endpoint[p ^ 1]] = p;
      }
      blossomchilds[b] = ch.slice(i).concat(ch.slice(0, i));
      blossomendps[b] = ep.slice(i).concat(ep.slice(0, i));
      blossombase[b] = blossombase[blossomchilds[b][0]];
    }
    function augmentMatching(k) {
      const [v, w] = edges[k];
      for (let [s, p] of [[v, 2 * k + 1], [w, 2 * k]]) {
        for (;;) {
          const bs = inblossom[s];
          if (bs >= nvertex) augmentBlossom(bs, s);
          mate[s] = p;
          if (labelend[bs] === -1) break;
          const t = endpoint[labelend[bs]];
          const bt = inblossom[t];
          s = endpoint[labelend[bt]];
          const j = endpoint[labelend[bt] ^ 1];
          if (bt >= nvertex) augmentBlossom(bt, j);
          mate[j] = labelend[bt];
          p = labelend[bt] ^ 1;
        }
      }
    }

    for (let t = 0; t < nvertex; t++) {
      label.fill(0);
      bestedge.fill(-1);
      for (let b = nvertex; b < 2 * nvertex; b++) blossombestedges[b] = null;
      allowedge.fill(false);
      queue = [];
      for (let v = 0; v < nvertex; v++)
        if (mate[v] === -1 && label[inblossom[v]] === 0) assignLabel(v, 1, -1);
      let augmented = false;
      for (;;) {
        while (queue.length && !augmented) {
          const v = queue.pop();
          for (const p of neighbend[v]) {
            const k = p >> 1, w = endpoint[p];
            if (inblossom[v] === inblossom[w]) continue;
            let kslack;
            if (!allowedge[k]) { kslack = slack(k); if (kslack <= 0) allowedge[k] = true; }
            if (allowedge[k]) {
              if (label[inblossom[w]] === 0) assignLabel(w, 2, p ^ 1);
              else if (label[inblossom[w]] === 1) {
                const base = scanBlossom(v, w);
                if (base >= 0) addBlossom(base, k);
                else { augmentMatching(k); augmented = true; break; }
              } else if (label[w] === 0) { label[w] = 2; labelend[w] = p ^ 1; }
            } else if (label[inblossom[w]] === 1) {
              const b = inblossom[v];
              if (bestedge[b] === -1 || kslack < slack(bestedge[b])) bestedge[b] = k;
            } else if (label[w] === 0) {
              if (bestedge[w] === -1 || kslack < slack(bestedge[w])) bestedge[w] = k;
            }
          }
        }
        if (augmented) break;
        let deltatype = -1, delta = null, deltaedge = null, deltablossom = null;
        if (!maxcardinality) { deltatype = 1; delta = Math.min(...dualvar.slice(0, nvertex)); }
        for (let v = 0; v < nvertex; v++) {
          if (label[inblossom[v]] === 0 && bestedge[v] !== -1) {
            const d = slack(bestedge[v]);
            if (deltatype === -1 || d < delta) { delta = d; deltatype = 2; deltaedge = bestedge[v]; }
          }
        }
        for (let b = 0; b < 2 * nvertex; b++) {
          if (blossomparent[b] === -1 && label[b] === 1 && bestedge[b] !== -1) {
            const d = slack(bestedge[b]) / 2;
            if (deltatype === -1 || d < delta) { delta = d; deltatype = 3; deltaedge = bestedge[b]; }
          }
        }
        for (let b = nvertex; b < 2 * nvertex; b++) {
          if (blossombase[b] >= 0 && blossomparent[b] === -1 && label[b] === 2 && (deltatype === -1 || dualvar[b] < delta)) {
            delta = dualvar[b]; deltatype = 4; deltablossom = b;
          }
        }
        if (deltatype === -1) { deltatype = 1; delta = Math.max(0, Math.min(...dualvar.slice(0, nvertex))); }
        for (let v = 0; v < nvertex; v++) {
          if (label[inblossom[v]] === 1) dualvar[v] -= delta;
          else if (label[inblossom[v]] === 2) dualvar[v] += delta;
        }
        for (let b = nvertex; b < 2 * nvertex; b++) {
          if (blossombase[b] >= 0 && blossomparent[b] === -1) {
            if (label[b] === 1) dualvar[b] += delta;
            else if (label[b] === 2) dualvar[b] -= delta;
          }
        }
        if (deltatype === 1) break;
        else if (deltatype === 2) {
          allowedge[deltaedge] = true;
          let [i, j] = edges[deltaedge];
          if (label[inblossom[i]] === 0) i = j;
          queue.push(i);
        } else if (deltatype === 3) {
          allowedge[deltaedge] = true;
          queue.push(edges[deltaedge][0]);
        } else if (deltatype === 4) expandBlossom(deltablossom, false);
      }
      if (!augmented) break;
      for (let b = nvertex; b < 2 * nvertex; b++) {
        if (blossomparent[b] === -1 && blossombase[b] >= 0 && label[b] === 1 && dualvar[b] === 0)
          expandBlossom(b, true);
      }
    }
    for (let v = 0; v < nvertex; v++) if (mate[v] >= 0) mate[v] = endpoint[mate[v]];
    return mate;
  }

  /* ---------- Configurazione ---------- */
  const SPAREGGI = {
    buch: 'Buchholz',
    buchc1: 'Buchholz Cut-1',
    sb: 'Sonneborn-Berger',
    diretto: 'Scontro diretto',
    diffset: 'Differenza set',
    diffpunti: 'Differenza punti (dei set)',
    puntifatti: 'Punti fatti (dei set)',
    setvinti: 'Set vinti',
    vittorie: 'Vittorie',
  };
  const SIGLE = { buch: 'Bu', buchc1: 'Bu-1', sb: 'SB', diretto: 'SD', diffset: '±Set', diffpunti: '±Pt', puntifatti: 'PtF', setvinti: 'SetV', vittorie: 'V' };

  function cfgDefault() {
    return {
      turni: 5, tavoli: 4, bestOf: 5,
      pV: 1, pN: 0.5, pS: 0, pSet: 0, pBye: 1, pForfait: 0,
      rankingOrdine: 'desc',
      spareggi: ['buch', 'diretto', 'diffset', 'diffpunti'],
      puntiSet: 11,
    };
  }

  const haRanking = a => a.ranking !== null && a.ranking !== undefined && a.ranking !== '' && !isNaN(a.ranking);

  /* Ordine di testa di serie: chi ha ranking FITeT prima, poi chi non ce l'ha (in ordine d'iscrizione). */
  function seedOrder(T) {
    const desc = T.cfg.rankingOrdine !== 'asc';
    return T.atleti.map((a, idx) => ({ a, idx })).sort((x, y) => {
      const hx = haRanking(x.a), hy = haRanking(y.a);
      if (hx !== hy) return hx ? -1 : 1;
      if (hx && +x.a.ranking !== +y.a.ranking) return desc ? y.a.ranking - x.a.ranking : x.a.ranking - y.a.ranking;
      return x.idx - y.idx;
    }).map(o => o.a.id);
  }
  function seedIndex(T) {
    const m = {};
    seedOrder(T).forEach((id, i) => { m[id] = i; });
    return m;
  }

  /* Set necessari per vincere. Con un numero pari di set (2, 4, 6) si gioca fino in fondo
     e a metà set ciascuno è pareggio: vince chi arriva a metà + 1. */
  const setPerVincere = bestOf => Math.floor(bestOf / 2) + 1;
  const ammettePareggio = bestOf => bestOf % 2 === 0;
  const pareggio = (sa, sb, bestOf) => ammettePareggio(bestOf) && sa === sb && sa === bestOf / 2;

  /* Verifica un risultato: null se valido, altrimenti messaggio d'errore. */
  function erroreRisultato(sa, sb, bestOf) {
    const need = setPerVincere(bestOf);
    if (!Number.isInteger(sa) || !Number.isInteger(sb) || sa < 0 || sb < 0) return 'Set non validi';
    if (pareggio(sa, sb, bestOf)) return null;
    if (Math.max(sa, sb) !== need) return ammettePareggio(bestOf) ? `Chi vince deve arrivare a ${need} set, il pareggio è ${bestOf / 2}-${bestOf / 2}` : `Chi vince deve arrivare a ${need} set`;
    if (Math.min(sa, sb) > bestOf - need) return 'Un solo giocatore può vincere';
    return null;
  }

  /* Punteggio di un singolo set (es. 11-8, 12-10): null se valido. */
  function erroreSet(a, b, alPunto = 11) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return 'Punteggio non valido';
    const w = Math.max(a, b), l = Math.min(a, b);
    if (w < alPunto) return `Il set si vince a ${alPunto}`;
    if (l >= alPunto - 1) { if (w - l !== 2) return `Ai vantaggi si vince con 2 punti di scarto (es. ${l + 2}-${l})`; }
    else if (w !== alPunto) return `Sotto ${alPunto - 1} pari il set finisce a ${alPunto} (es. ${alPunto}-${l})`;
    return null;
  }
  /* Analizza i parziali [[a,b],...]: restituisce {sa, sb, finita, errore, set}. */
  function analizzaParziali(parz, bestOf, alPunto = 11) {
    const need = setPerVincere(bestOf);
    let sa = 0, sb = 0;
    const set = (parz || []).filter(p => p && p[0] !== '' && p[0] !== null && p[1] !== '' && p[1] !== null && p[0] !== undefined && p[1] !== undefined);
    for (let i = 0; i < set.length; i++) {
      if (sa === need || sb === need || sa + sb >= bestOf) return { errore: `Set ${i + 1} di troppo: la partita era già finita` };
      const [a, b] = set[i].map(Number);
      const er = erroreSet(a, b, alPunto);
      if (er) return { errore: `Set ${i + 1}: ${er}` };
      if (a > b) sa++; else sb++;
    }
    return { sa, sb, finita: sa === need || sb === need || pareggio(sa, sb, bestOf), set: set.map(p => p.map(Number)) };
  }

  /* Esito di una partita: null se manca il risultato. */
  function esito(m, cfg) {
    const r = m.ris;
    if (!r) return null;
    const need = setPerVincere(cfg.bestOf);
    if (r.tipo === 'wo_a' || r.tipo === 'wo_b') {
      const vinceA = r.tipo === 'wo_b';
      return {
        vincitore: vinceA ? 'a' : 'b', wo: true,
        setA: vinceA ? need : 0, setB: vinceA ? 0 : need,
        pfA: vinceA ? need * (cfg.puntiSet || 11) : 0, pfB: vinceA ? 0 : need * (cfg.puntiSet || 11),
        ptsA: vinceA ? cfg.pV + cfg.pSet * need : cfg.pForfait,
        ptsB: vinceA ? cfg.pForfait : cfg.pV + cfg.pSet * need,
      };
    }
    if (r.tipo === 'wo_2') return { vincitore: null, wo: true, setA: 0, setB: 0, pfA: 0, pfB: 0, ptsA: cfg.pForfait, ptsB: cfg.pForfait };
    const vinceA = r.sa > r.sb;
    const pari = r.sa === r.sb;
    const p = r.parziali && r.parziali.length ? r.parziali : null;
    const pn = cfg.pN ?? 0.5;
    return {
      vincitore: pari ? null : vinceA ? 'a' : 'b', pari, wo: false, setA: r.sa, setB: r.sb,
      pfA: p ? p.reduce((t, s) => t + s[0], 0) : null, pfB: p ? p.reduce((t, s) => t + s[1], 0) : null,
      parziali: p,
      ptsA: (pari ? pn : vinceA ? cfg.pV : cfg.pS) + cfg.pSet * r.sa,
      ptsB: (pari ? pn : vinceA ? cfg.pS : cfg.pV) + cfg.pSet * r.sb,
    };
  }

  /* Statistiche di ogni atleta sui primi `finoA` turni. */
  function calcola(T, finoA) {
    const cfg = T.cfg, n = finoA ?? T.turni.length;
    const st = {};
    for (const a of T.atleti) st[a.id] = {
      id: a.id, punti: 0, giocate: 0, vittorie: 0, pareggi: 0, sconfitte: 0, setV: 0, setP: 0, pf: 0, ps: 0, senzaParziali: 0,
      avv: [], battuti: [], pareggiati: [], incontrati: new Set(), bye: 0, floatGiu: new Set(), floatSu: new Set(), storia: [],
    };
    for (let r = 0; r < n; r++) {
      const t = T.turni[r];
      const pre = {};
      for (const id in st) pre[id] = st[id].punti;
      for (const m of t.abbinamenti) {
        const A = st[m.a], B = st[m.b];
        if (!A || !B) continue;
        if (pre[m.a] > pre[m.b]) { A.floatGiu.add(r); B.floatSu.add(r); }
        if (pre[m.b] > pre[m.a]) { B.floatGiu.add(r); A.floatSu.add(r); }
        const e = esito(m, cfg);
        if (!e) {
          A.storia.push({ turno: r + 1, avv: m.b, tipo: 'attesa' });
          B.storia.push({ turno: r + 1, avv: m.a, tipo: 'attesa' });
          continue;
        }
        A.punti += e.ptsA; B.punti += e.ptsB;
        A.setV += e.setA; A.setP += e.setB; B.setV += e.setB; B.setP += e.setA;
        if (e.pfA === null) { A.senzaParziali++; B.senzaParziali++; }
        else { A.pf += e.pfA; A.ps += e.pfB; B.pf += e.pfB; B.ps += e.pfA; }
        if (!e.wo) {
          A.giocate++; B.giocate++;
          A.avv.push(m.b); B.avv.push(m.a);
          A.incontrati.add(m.b); B.incontrati.add(m.a);
        }
        if (e.vincitore === 'a') { A.vittorie++; B.sconfitte++; if (!e.wo) A.battuti.push(m.b); }
        if (e.vincitore === 'b') { B.vittorie++; A.sconfitte++; if (!e.wo) B.battuti.push(m.a); }
        if (e.pari) { A.pareggi++; B.pareggi++; A.pareggiati.push(m.b); B.pareggiati.push(m.a); }
        const tipo = v => e.pari ? 'N' : e.vincitore === null ? 'wo2' : (e.vincitore === v ? 'V' : 'P');
        const pz = rev => e.parziali ? e.parziali.map(s => rev ? `${s[1]}-${s[0]}` : `${s[0]}-${s[1]}`).join(', ') : '';
        A.storia.push({ turno: r + 1, avv: m.b, tipo: tipo('a'), set: `${e.setA}-${e.setB}`, wo: e.wo, parziali: pz(false) });
        B.storia.push({ turno: r + 1, avv: m.a, tipo: tipo('b'), set: `${e.setB}-${e.setA}`, wo: e.wo, parziali: pz(true) });
      }
      if (t.bye && st[t.bye]) {
        st[t.bye].punti += cfg.pBye;
        st[t.bye].bye++;
        st[t.bye].storia.push({ turno: r + 1, tipo: 'bye' });
      }
      for (const id of t.assenti || []) if (st[id]) st[id].storia.push({ turno: r + 1, tipo: 'assente' });
    }
    return st;
  }

  /* ---------- Classifica con spareggi ---------- */
  function valoreSpareggio(c, id, gruppo, st) {
    const s = st[id];
    switch (c) {
      case 'buch': return s.avv.reduce((t, o) => t + st[o].punti, 0);
      case 'buchc1': {
        if (!s.avv.length) return 0;
        const v = s.avv.map(o => st[o].punti);
        return v.reduce((a, b) => a + b, 0) - Math.min(...v);
      }
      case 'sb': return s.battuti.reduce((t, o) => t + st[o].punti, 0) + s.pareggiati.reduce((t, o) => t + st[o].punti / 2, 0);
      case 'diretto': {
        const g = new Set(gruppo);
        return s.battuti.filter(o => g.has(o)).length + s.pareggiati.filter(o => g.has(o)).length / 2;
      }
      case 'diffset': return s.setV - s.setP;
      case 'diffpunti': return s.pf - s.ps;
      case 'puntifatti': return s.pf;
      case 'setvinti': return s.setV;
      case 'vittorie': return s.vittorie;
    }
    return 0;
  }
  const arr = x => Math.round(x * 1e6) / 1e6;
  function dividi(ids, f) {
    const v = new Map(ids.map(id => [id, arr(f(id))]));
    const ord = [...ids].sort((a, b) => v.get(b) - v.get(a));
    const gruppi = [];
    for (const id of ord) {
      const last = gruppi[gruppi.length - 1];
      if (last && v.get(last[0]) === v.get(id)) last.push(id); else gruppi.push([id]);
    }
    return gruppi;
  }

  function classifica(T, finoA) {
    const st = calcola(T, finoA);
    const seed = seedIndex(T);
    const crit = (T.cfg.spareggi || []).filter(c => SPAREGGI[c]);
    const rec = (g, k) => {
      if (g.length <= 1 || k >= crit.length) return [...g].sort((a, b) => seed[a] - seed[b]);
      return dividi(g, id => valoreSpareggio(crit[k], id, g, st)).flatMap(sub => rec(sub, k + 1));
    };
    const ids = T.atleti.map(a => a.id);
    const ordine = dividi(ids, id => st[id].punti).flatMap(g => {
      // calcola i valori di spareggio rispetto al gruppo a pari punti (serve allo scontro diretto)
      for (const id of g) st[id].spareggi = crit.map(c => valoreSpareggio(c, id, g, st));
      return rec(g, 0);
    });
    return ordine.map((id, i) => ({ pos: i + 1, ...st[id], seed: seed[id] + 1 }));
  }

  /* ---------- Accoppiamenti svizzeri ----------
     Gli accoppiamenti sono calcolati come matching perfetto di costo minimo
     (come fanno i motori omologati FIDE, es. bbpPairings per il sistema olandese):
       1. vincolo assoluto: nessuno scontro ripetuto, al massimo un bye per atleta;
       2. minima differenza di punteggio tra avversari (meno "fluttuanti" possibili);
       3. evitare che lo stesso atleta fluttui nella stessa direzione due turni di fila;
       4. dentro ogni gruppo di punteggio: metà alta contro metà bassa (1ª vs N/2+1, ...)
          come nel sistema olandese; il fluttuante è l'ultimo del gruppo e incontra il primo del gruppo sotto;
       5. il bye va all'atleta con meno punti e ranking più basso che non l'ha ancora avuto. */
  function accoppia(T, opz = {}) {
    const cfg = T.cfg;
    const r = T.turni.length;
    const st = calcola(T);
    const seed = seedIndex(T);
    const assenti = new Set(opz.assenti || []);
    const ids = T.atleti.filter(a => a.stato !== 'ritirato' && !assenti.has(a.id)).map(a => a.id);
    if (ids.length < 2) return { errore: 'Servono almeno 2 atleti presenti per accoppiare un turno.' };
    ids.sort((x, y) => st[y].punti - st[x].punti || seed[x] - seed[y]);
    const N = ids.length;
    const pos = {}, gSize = {}, gIdx = {};
    const gruppi = [];
    for (const id of ids) {
      const last = gruppi[gruppi.length - 1];
      if (last && arr(st[last[0]].punti) === arr(st[id].punti)) last.push(id); else gruppi.push([id]);
    }
    gruppi.forEach((g, gi) => g.forEach((id, i) => { pos[id] = i; gSize[id] = g.length; gIdx[id] = gi; }));
    const overall = {};
    ids.forEach((id, i) => { overall[id] = i; });
    const unit = (cfg.pV - cfg.pS) > 0 ? (cfg.pV - cfg.pS) : 1;
    const minS = st[ids[N - 1]].punti;
    const prev = r - 1;

    const C_SCORE = 1e6, C_FLOAT = 1e4, C_REMATCH = 1e13;
    const costoCoppia = (x, y) => {
      let hi = x, lo = y;
      if (st[y].punti > st[x].punti || (st[y].punti === st[x].punti && pos[y] < pos[x])) { hi = y; lo = x; }
      const d = Math.min(10, (st[hi].punti - st[lo].punti) / unit);
      let c = Math.round(d * d * 100) * C_SCORE;
      if (gIdx[hi] === gIdx[lo]) {
        const h = Math.floor(gSize[hi] / 2);
        c += Math.abs(pos[lo] - pos[hi] - h);
      } else {
        if (st[hi].floatGiu.has(prev)) c += C_FLOAT;
        if (st[lo].floatSu.has(prev)) c += C_FLOAT;
        c += 2 * ((gSize[hi] - 1 - pos[hi]) + pos[lo]);
      }
      return c;
    };
    const costoBye = x => {
      const d = Math.min(10, (st[x].punti - minS) / unit + 1);
      return Math.round(d * d * 100) * C_SCORE + (N - 1 - overall[x]);
    };

    const tenta = (consentiRipetizioni, consentiDoppioBye) => {
      const edges = [], costs = [];
      const dispari = N % 2 === 1;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const x = ids[i], y = ids[j];
        let c = costoCoppia(x, y);
        if (st[x].incontrati.has(y)) { if (!consentiRipetizioni) continue; c += C_REMATCH; }
        edges.push([i, j]); costs.push(c);
      }
      if (dispari) for (let i = 0; i < N; i++) {
        const x = ids[i];
        let c = costoBye(x);
        if (st[x].bye > 0) { if (!consentiDoppioBye) continue; c += C_REMATCH * (st[x].bye); }
        edges.push([i, N]); costs.push(c);
      }
      if (!edges.length) return null;
      const maxC = Math.max(...costs);
      const w = edges.map((e, k) => [e[0], e[1], maxC + 1 - costs[k]]);
      const mate = maxWeightMatching(w, true);
      const tot = dispari ? N + 1 : N;
      for (let i = 0; i < tot; i++) if (mate[i] === undefined || mate[i] < 0) return null;
      const coppie = [];
      let bye = null;
      for (let i = 0; i < N; i++) {
        const j = mate[i];
        if (j === N) bye = ids[i];
        else if (i < j) coppie.push([ids[i], ids[j]]);
      }
      return { coppie, bye };
    };

    let ris = tenta(false, false), avvisi = [];
    if (!ris) {
      ris = tenta(false, true);
      if (ris) avvisi.push('Un atleta riceve il secondo bye: non c\'era altro modo di evitare scontri ripetuti.');
    }
    if (!ris) {
      if (!opz.consentiRipetizioni) return {
        errore: 'Non esiste un accoppiamento senza scontri ripetuti per questo turno.',
        servonoRipetizioni: true,
      };
      ris = tenta(true, false) || tenta(true, true);
      if (!ris) return { errore: 'Accoppiamento impossibile.' };
      avvisi.push('Alcuni atleti si incontrano di nuovo: non esisteva un accoppiamento senza ripetizioni.');
    }

    // ordina i tavoli: prima gli incontri con punteggio più alto
    const coppie = ris.coppie.map(([x, y]) => {
      // il giocatore "a" è quello con più punti (o testa di serie migliore)
      if (st[y].punti > st[x].punti || (st[y].punti === st[x].punti && seed[y] < seed[x])) [x, y] = [y, x];
      return { a: x, b: y, pa: st[x].punti, pb: st[y].punti, rip: st[x].incontrati.has(y) };
    }).sort((m, n) => (n.pa - m.pa) || (n.pb - m.pb) || (Math.min(seed[m.a], seed[m.b]) - Math.min(seed[n.a], seed[n.b])));
    const tav = Math.max(1, cfg.tavoli | 0);
    const abbinamenti = coppie.map((c, k) => ({
      id: `r${r + 1}m${k + 1}`, a: c.a, b: c.b, tavolo: (k % tav) + 1, batteria: Math.floor(k / tav) + 1,
      puntiPrima: [c.pa, c.pb], ris: null, ...(c.rip ? { ripetuto: true } : {}),
    }));
    return { turno: { n: r + 1, abbinamenti, bye: ris.bye, assenti: [...assenti] }, avvisi };
  }

  function turnoCompleto(t) { return t.abbinamenti.every(m => m.ris); }

  return { setPerVincere, ammettePareggio, maxWeightMatching, erroreSet, analizzaParziali, SPAREGGI, SIGLE, cfgDefault, seedOrder, seedIndex, erroreRisultato, esito, calcola, classifica, accoppia, turnoCompleto, haRanking };
})();
if (typeof module !== 'undefined') module.exports = Engine;
