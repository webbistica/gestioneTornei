/* Funzioni condivise tra pagina pubblica e pagina organizzatore. */
const Comune = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = x => { const r = Math.round(x * 100) / 100; return String(r).replace('.', ','); };

  /* Avatar a emoji, divisi per gruppi (i primi 30 sono quelli originali: restano validi). */
  const GRUPPI = [
    ['Sport', ['🏓', '🎯', '🏆', '🥇', '🏅', '⚽', '🏀', '🎾', '🏐', '🥊', '🥋', '🏋️', '🚴', '🏄', '⛷️', '🤸', '🎳', '♟️']],
    ['Energia', ['🔥', '⚡', '🚀', '🌟', '💎', '👑', '💪', '🧠', '💥', '🌪️', '☄️', '🌈', '🎆', '🧨', '⏱️', '🔱']],
    ['Animali', ['🦁', '🐯', '🦊', '🐺', '🦅', '🐬', '🐙', '🦈', '🐼', '🐸', '🐻', '🐨', '🐵', '🦍', '🐘', '🦒', '🦓', '🐆', '🦬', '🐗', '🦉', '🦜', '🐧', '🐢', '🐊', '🦖', '🦕', '🐝', '🦋', '🐞', '🦀', '🐌', '🐱', '🐶', '🐰', '🦔', '🦦', '🦥']],
    ['Fantasia', ['🐉', '🦄', '👽', '🤖', '👾', '👻', '🧙', '🧛', '🧜', '🧞', '🥷', '🦸', '🦹', '🧚', '💀', '🎃', '🛸', '🪄']],
    ['Facce', ['😎', '🤠', '🥳', '🤓', '😈', '🤡', '🥶', '🥵', '🤯', '😤', '🤩', '😜', '🧐', '😏', '🫡', '🤪']],
    ['Cibo', ['🍕', '🍔', '🌮', '🍣', '🍩', '🍪', '🧁', '🍦', '🍉', '🍓', '🍋', '🥑', '🌶️', '🥨', '🍿', '☕', '🍝', '🧀']],
    ['Natura', ['🍀', '🌊', '🌋', '🌵', '🌻', '🌹', '🍄', '🌙', '☀️', '❄️', '🌲', '🪐']],
    ['Oggetti', ['🎸', '🎧', '🎮', '🎲', '🧩', '🎨', '📷', '🔮', '🗿', '⚓', '🧲', '🛹', '🏎️', '🏍️', '⛵', '🎩', '🕶️', '🎺']],
  ];
  const EMOJI = [...new Set(GRUPPI.flatMap(g => g[1]))];
  /* Avatar illustrati (SVG in img/avatar, generati con DiceBear: vedi img/avatar/CREDITI.md). */
  const GRUPPI_IMG = [
    ['Robot', ["bottts-1", "bottts-2", "bottts-3", "bottts-4", "bottts-5", "bottts-6", "bottts-7", "bottts-8", "bottts-9", "bottts-10", "bottts-11", "bottts-12", "bottts-13", "bottts-14", "bottts-15", "bottts-16", "bottts-17", "bottts-18"]],
    ['Faccine', ["fun-emoji-1", "fun-emoji-2", "fun-emoji-3", "fun-emoji-4", "fun-emoji-5", "fun-emoji-6", "fun-emoji-7", "fun-emoji-8", "fun-emoji-9", "fun-emoji-10", "fun-emoji-11", "fun-emoji-12", "fun-emoji-13", "fun-emoji-14", "fun-emoji-15", "fun-emoji-16", "fun-emoji-17", "fun-emoji-18"]],
    ['Avventurieri', ["adventurer-1", "adventurer-2", "adventurer-3", "adventurer-4", "adventurer-5", "adventurer-6", "adventurer-7", "adventurer-8", "adventurer-9", "adventurer-10", "adventurer-11", "adventurer-12", "adventurer-13", "adventurer-14", "adventurer-15", "adventurer-16", "adventurer-17", "adventurer-18"]],
    ['Sorrisi', ["big-smile-1", "big-smile-2", "big-smile-3", "big-smile-4", "big-smile-5", "big-smile-6", "big-smile-7", "big-smile-8", "big-smile-9", "big-smile-10", "big-smile-11", "big-smile-12", "big-smile-13", "big-smile-14", "big-smile-15", "big-smile-16", "big-smile-17", "big-smile-18"]],
    ['Cartoon', ["toon-head-1", "toon-head-2", "toon-head-3", "toon-head-4", "toon-head-5", "toon-head-6", "toon-head-7", "toon-head-8", "toon-head-9", "toon-head-10", "toon-head-11", "toon-head-12"]],
    ['Pixel', ["pixel-art-1", "pixel-art-2", "pixel-art-3", "pixel-art-4", "pixel-art-5", "pixel-art-6", "pixel-art-7", "pixel-art-8", "pixel-art-9", "pixel-art-10", "pixel-art-11", "pixel-art-12", "pixel-art-13", "pixel-art-14", "pixel-art-15", "pixel-art-16", "pixel-art-17", "pixel-art-18"]],
    ['Ritratti', ["lorelei-1", "lorelei-2", "lorelei-3", "lorelei-4", "lorelei-5", "lorelei-6", "lorelei-7", "lorelei-8", "lorelei-9", "lorelei-10", "lorelei-11", "lorelei-12"]],
    ['Schizzi', ["notionists-1", "notionists-2", "notionists-3", "notionists-4", "notionists-5", "notionists-6", "notionists-7", "notionists-8", "notionists-9", "notionists-10", "notionists-11", "notionists-12"]],
    ['Persone', ["open-peeps-1", "open-peeps-2", "open-peeps-3", "open-peeps-4", "open-peeps-5", "open-peeps-6", "open-peeps-7", "open-peeps-8", "open-peeps-9", "open-peeps-10", "open-peeps-11", "open-peeps-12"]],
    ['Scarabocchi', ["croodles-1", "croodles-2", "croodles-3", "croodles-4", "croodles-5", "croodles-6", "croodles-7", "croodles-8", "croodles-9", "croodles-10", "croodles-11", "croodles-12"]],
  ];
  const AVATAR_IMG = new Set(GRUPPI_IMG.flatMap(g => g[1]));
  const CREDITI_IMG = ["Adventurer di Lisa Wischofsky (CC BY 4.0)", "Bottts di Pablo Stanley (Free for personal and commercial use)", "Croodles - Doodle your face di vijay verma (CC BY 4.0)", "Custom Avatar di Ashley Seo (CC BY 4.0)", "Fun Emoji Set di Davis Uche (CC BY 4.0)", "Lorelei di Lisa Wischofsky (CC0 1.0)", "Notionists di Zoish (CC0 1.0)", "Open Peeps di Pablo Stanley (CC0 1.0)", "Pixel Art di DiceBear (CC0 1.0)", "ToonHead di Johan Melin (CC BY 4.0)"];
  const COLORI = ['#174f96', '#ff6b1a', '#1d7a46', '#b42318', '#6d3fc0', '#0e8a8a', '#c4890a', '#c2185b', '#37474f', '#5d4037', '#1565c0', '#2e7d32', '#ad1457', '#e65100', '#4527a0', '#00838f', '#9e9d24', '#000000'];

  /* avatar = "emoji|colore"; senza avatar mostra le iniziali */
  function avatar(av, nome, size = 44) {
    let [e, c] = String(av || '').split('|');
    const img = AVATAR_IMG.has(e) ? e : '';
    if (!EMOJI.includes(e)) e = '';
    if (!COLORI.includes(c)) c = COLORI[Math.abs([...String(nome)].reduce((h, ch) => h * 31 + ch.charCodeAt(0) | 0, 7)) % COLORI.length];
    const ini = String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    if (img) return `<span class="av img" style="--c:${c};width:${size}px;height:${size}px" aria-hidden="true"><img src="img/avatar/${img}.svg" alt="" loading="lazy" width="${size}" height="${size}"></span>`;
    return `<span class="av" style="--c:${c};width:${size}px;height:${size}px;font-size:${Math.round(size * (e ? .55 : .4))}px" aria-hidden="true">${e || esc(ini)}</span>`;
  }

  /* Istantanea pubblica: niente codici, niente dati interni. */
  function pubblico(T) {
    return {
      id: T.id, nome: T.nome, data: T.data, cfg: T.cfg,
      atleti: T.atleti.map(a => ({ id: a.id, nome: a.nome, societa: a.societa || '', ranking: a.ranking ?? null, stato: a.stato, ...(a.assente ? { assente: true } : {}), ...(a.daTurno > 1 ? { daTurno: a.daTurno } : {}), ...(a.cat ? { cat: a.cat } : {}) })),
      turni: T.turni,
      ...(T.categorie && T.categorie.length ? { categorie: T.categorie.map(c => ({ id: c.id, nome: c.nome, premi: c.premi ?? 3 })) } : {}),
      ...(T.finale ? { finale: T.finale } : {}), aggiornato: T.aggiornato || Date.now(),
      ...(T.logo ? { logo: T.logo } : {}),
    };
  }

  /* Logo del torneo: ridimensionato a max 240 px e salvato come immagine incorporata (data URL)
     dentro i dati del torneo, così non serve nessun archivio di file. */
  const LOGO_MAX = 240, LOGO_BYTES = 120000;
  const logoValido = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= LOGO_BYTES * 1.4;
  async function preparaLogo(file) {
    if (!/^image\//.test(file.type)) throw new Error('Scegli un file immagine (PNG, JPG, WebP o SVG).');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Immagine non leggibile.')); i.src = url; });
      const w0 = img.naturalWidth || LOGO_MAX, h0 = img.naturalHeight || LOGO_MAX;
      const k = Math.min(1, LOGO_MAX / Math.max(w0, h0));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let out = c.toDataURL('image/webp', 0.9);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
      if (out.length > LOGO_BYTES * 1.33) out = c.toDataURL('image/jpeg', 0.85);
      if (!logoValido(out)) throw new Error('Il logo è troppo pesante anche dopo il ridimensionamento.');
      return out;
    } finally { URL.revokeObjectURL(url); }
  }

  function client() {
    const c = window.CONFIG || {};
    if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return null;
    return window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
  }

  /* Codice personale: 5 caratteri senza lettere/numeri ambigui. */
  function nuovoCodice() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const r = crypto.getRandomValues(new Uint32Array(5));
    return [...r].map(x => A[x % A.length]).join('');
  }

  function urlPubblico(idTorneo, extra = {}) {
    const u = new URL('index.html', location.href);
    u.search = new URLSearchParams({ t: idTorneo, ...extra }).toString();
    u.hash = '';
    return u.toString();
  }

  function qrSvg(testo, px = 180) {
    if (!window.qrcode) return '';
    const q = qrcode(0, 'M'); q.addData(testo); q.make();
    const n = q.getModuleCount(), s = px / (n + 8);
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${(c + 4) * s},${(r + 4) * s}h${s}v${s}h-${s}z`;
    return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" role="img" aria-label="Codice QR"><rect width="${px}" height="${px}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  /* ---------- Andamento: posizione in classifica dopo ogni turno ----------
     Grafico "a salti" (bump chart): una linea per atleta, tutte grigie tranne quella scelta,
     più la tabella dei piazzamenti turno per turno (stessi dati, leggibile senza grafico). */
  function andamento(T, { sel = null, nome = id => T.atleti.find(a => a.id === id)?.nome || '—', mio = null } = {}) {
    const n = T.turni.length;
    if (!n) return '';
    // colonna 0 = ordine di partenza (testa di serie), colonne 1..n = classifica dopo ogni turno
    const cls = Array.from({ length: n }, (_, r) => Engine.classifica(T, r + 1));
    // con la fase finale un'ultima colonna "Finale": l'ordine del tabellone (e della consolation)
    const conFin = !!T.finale;
    if (conFin) cls.push(Engine.classificaGenerale(T));
    const m = cls.length;
    const seed = Engine.seedIndex(T), atl = Object.fromEntries(T.atleti.map(a => [a.id, a]));
    const pos = [Object.fromEntries(T.atleti.map(a => [a.id, { pos: seed[a.id] + 1, punti: 0 }])), ...cls.map(cl => Object.fromEntries(cl.map(c => [c.id, c])))];
    const K = m + 1, fin = cls[m - 1], N = fin.length;
    if (!sel || !pos[m][sel]) sel = mio && pos[m][mio] ? mio : fin[0].id;
    const etich = k => (!k ? 'Partenza' : conFin && k === m ? 'Finale' : `T${k}`), corta = k => (!k ? 'Part.' : conFin && k === m ? 'Fin.' : `T${k}`);
    const faseDi = Object.fromEntries(fin.map(c => [c.id, c.fase || '']));
    // si adatta alla larghezza dello schermo (sul telefono colonne e nomi più stretti)
    const largo = Math.min(typeof innerWidth === 'number' ? innerWidth - 32 : 1000, 1040);
    const rowH = 24, top = 34, left = 34, labW = largo < 600 ? 130 : 190;
    const colW = Math.max(40, Math.min(150, (largo - left - 24 - labW) / (K - 1)));
    const W = left + colW * (K - 1) + 16 + labW + 10, H = top + rowH * N + 8;
    const x = k => left + 14 + colW * k, y = p => top + rowH * (p - 1) + rowH / 2;
    const storia = Object.fromEntries(fin.map(c => [c.id, c.storia]));
    const esito = (id, k) => {
      if (!k) { const a = atl[id]; return `testa di serie n. ${seed[id] + 1}${Engine.haRanking(a) ? ` (${fmt(a.ranking)} pt FITeT)` : ' (senza ranking)'}`; }
      if (conFin && k === m) return faseDi[id] || 'non qualificato al tabellone';
      const s = (storia[id] || []).find(z => z.turno === k);
      if (!s) return '';
      if (s.tipo === 'bye') return 'bye';
      if (s.tipo === 'assente') return 'assente';
      if (s.tipo === 'tardivo') return 'non ancora iscritto';
      if (s.tipo === 'attesa') return `contro ${nome(s.avv)}, in corso`;
      const t = { V: 'vinta', P: 'persa', N: 'pari', wo2: 'forfait doppio' }[s.tipo] || '';
      return `${t} ${s.wo ? 'a forfait' : s.set} contro ${nome(s.avv)}`;
    };
    const punti = (id, k) => fmt(pos[k][id].punti);
    const corto = t => (labW < 190 && t.length > 17 ? t.slice(0, 16) + '…' : t);
    const linea = id => Array.from({ length: K }, (_, k) => `${x(k)},${y(pos[k][id].pos)}`).join(' ');
    const ordine = [...fin.map(c => c.id).filter(id => id !== sel), sel];
    let g = '';
    // griglia e assi (recessivi); la colonna di partenza è tratteggiata
    for (let k = 0; k < K; k++) g += `<line x1="${x(k)}" y1="${top - 6}" x2="${x(k)}" y2="${H - 6}" class="bg"${k ? '' : ' stroke-dasharray="3 4"'}/><text x="${x(k)}" y="${top - 14}" class="ax" text-anchor="middle">${corta(k)}</text>`;
    for (let p = 1; p <= N; p++) g += `<text x="${left - 8}" y="${y(p) + 4}" class="ax" text-anchor="end">${p}</text>`;
    for (const id of ordine) {
      const on = id === sel;
      g += `<g class="ln${on ? ' on' : ''}${id === mio ? ' mio' : ''}" data-sel="${esc(id)}"><title>${esc(nome(id))}</title>
        <polyline points="${linea(id)}" class="hit"/><polyline points="${linea(id)}" class="vis"/>
        ${on ? Array.from({ length: K }, (_, k) => `<circle cx="${x(k)}" cy="${y(pos[k][id].pos)}" r="5"${k ? '' : ' class="p0"'}><title>${etich(k)}: ${pos[k][id].pos}°${k && !(conFin && k === m) ? ` con ${punti(id, k)} pt` : ''} · ${esc(esito(id, k))}</title></circle>`).join('') : ''}
        <text x="${x(m) + 14}" y="${y(pos[m][id].pos) + 4}" class="nm">${esc(corto(nome(id)))}</text></g>`;
    }
    const svg = `<svg class="bump" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Posizione di ogni atleta alla partenza e dopo ciascun turno. Evidenziato: ${esc(nome(sel))}">${g}</svg>`;
    // riepilogo dell'atleta scelto
    const traiettoria = Array.from({ length: K }, (_, k) => `${etich(k)} ${pos[k][sel].pos}°`).join(' → ');
    const dettaglio = `<div class="bsel"><b>${esc(nome(sel))}</b>: ${traiettoria}<br><span>${esc(esito(sel, 0))} · ${Array.from({ length: n }, (_, r) => `T${r + 1}: ${esc(esito(sel, r + 1))} (${punti(sel, r + 1)} pt)`).join(' · ')}${conFin ? ` · Fase finale: ${esc(esito(sel, m))}` : ''}</span></div>`;
    // tabella progressiva
    const freccia = (id, k) => {
      if (!k) return '';
      const d = pos[k - 1][id].pos - pos[k][id].pos;
      return d > 0 ? `<span class="su" title="sale di ${d}">▲${d}</span>` : d < 0 ? `<span class="giu" title="scende di ${-d}">▼${-d}</span>` : '';
    };
    const tab = `<div class="scroll"><table class="prog"><thead><tr><th class="n">Pos</th><th>Atleta</th>${Array.from({ length: K }, (_, k) => `<th class="n">${etich(k)}</th>`).join('')}</tr></thead><tbody>
      ${fin.map(c => `<tr data-sel="${esc(c.id)}" class="${c.id === sel ? 'on' : ''}${c.id === mio ? ' mio' : ''}"><td class="n pos">${c.pos}</td><td><b>${esc(nome(c.id))}</b></td>${Array.from({ length: K }, (_, k) => `<td class="n" title="${esc(esito(c.id, k))}">${k ? `${pos[k][c.id].pos}° ${freccia(c.id, k)}<small>${conFin && k === m ? esc(faseDi[c.id].split(' · ')[0] || '—') : `${punti(c.id, k)} pt`}</small>` : `#${pos[0][c.id].pos}<small>${Engine.haRanking(atl[c.id]) ? fmt(atl[c.id].ranking) : '—'}</small>`}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
    return `<div class="scroll bumpw">${svg}</div>${dettaglio}
      <p class="note">"Partenza" è l'ordine di testa di serie (ranking FITeT); T1, T2… la classifica dopo ogni turno${T.finale ? `; "Finale" la classifica finale con il tabellone` : ''}, con gli spareggi. Tocca una linea, un nome o una riga della tabella per seguire un atleta. Nella tabella: posizione, punti a quel momento e posizioni guadagnate (▲) o perse (▼).</p>${tab}`;
  }
  const CSS_ANDAMENTO = `.bumpw{margin:8px 0}.bump{display:block;max-width:none;font-family:Inter,sans-serif}
.bump .bg{stroke:var(--line);stroke-width:1}.bump .ax{fill:var(--mut);font-size:12px}
.bump .ln{cursor:pointer}.bump .hit{fill:none;stroke:transparent;stroke-width:14}
.bump .vis{fill:none;stroke:var(--mut);stroke-opacity:.35;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.bump .nm{fill:var(--mut);font-size:12px}
.bump .ln:hover .vis{stroke-opacity:.8}.bump .ln:hover .nm{fill:var(--ink)}
.bump .ln.on .vis{stroke:var(--acc);stroke-opacity:1;stroke-width:3}
.bump .ln.on circle{fill:var(--acc);stroke:var(--bg);stroke-width:2}.bump .ln.on circle.p0{fill:var(--bg);stroke:var(--acc);stroke-width:2.5}
.bump .ln.on .nm{fill:var(--ink);font-weight:700;font-size:13px}
.bsel{background:var(--pan);border-left:4px solid var(--acc);border-radius:6px;padding:10px 14px;margin:6px 0;font-size:15px}.bsel span{color:var(--mut);font-size:13px}
.prog td small{display:block;color:var(--mut);font-size:12px}.prog tr{cursor:pointer}.prog tr.on td{background:light-dark(#fff1e8,#3a1d0c)}
.prog .su{color:var(--ok);font-size:12px;font-weight:600}.prog .giu{color:var(--bad);font-size:12px;font-weight:600}
.av.img{overflow:hidden;padding:0}.av.img img{width:100%;height:100%;display:block}
.vist{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.vist button{border:0;border-radius:0;min-height:40px}.vist button[aria-pressed=true]{background:var(--acc);color:#1b0b00}`;

  /* Tabellone della fase finale (sola lettura; con `cliccabile` ogni partita pronta o giocata ha data-fm). */
  function tabellone(T, opz = {}) {
    const F = T.finale; if (!F) return '';
    const nome = opz.nome || (id => (T.atleti.find(a => a.id === id) || {}).nome || '—');
    const cfg = Engine.cfgFinale(T.cfg), vis = Engine.visibiliFinale(T);
    const riga = (m, lato, e) => {
      const id = m[lato];
      const testo = id === '' ? '<i>bye</i>' : id === null || id === undefined ? '<i>da definire</i>' : esc(nome(id));
      const w = e && e.vincitore === lato;
      const set = e ? (e.wo ? (w ? 'W' : 'F') : (lato === 'a' ? e.setA : e.setB)) : '';
      return `<div class="tbR ${w ? 'w' : ''} ${id ? '' : 'vuoto'}"><span>${testo}</span><b>${set}</b></div>`;
    };
    const box = m => {
      const e = m.a && m.b && m.ris ? Engine.esito(m, cfg) : null;
      const pronta = m.a && m.b && !m.ris && vis.has(m.id);
      if (m.a === '' || m.b === '') { if (!m.a && !m.b) return `<div class="tbM nulla"></div>`; }
      const click = opz.cliccabile && m.a && m.b;
      const pz = e && e.parziali ? e.parziali.map(s => `${s[0]}-${s[1]}`).join(' ') : '';
      return `<${click ? 'button type="button"' : 'div'} class="tbM ${pronta ? 'pronta' : ''} ${e ? 'fatta' : ''}" ${click ? `data-fm="${esc(m.id)}" aria-label="${esc(`${nome(m.a)} contro ${nome(m.b)}: ${e ? 'modifica risultato' : 'inserisci risultato'}`)}"` : ''}>
        ${pronta && m.tavolo ? `<small class="tbT">Tavolo ${m.tavolo}</small>` : pronta ? '<small class="tbT">in attesa di tavolo</small>' : ''}
        ${riga(m, 'a', e)}${riga(m, 'b', e)}${pz ? `<small class="tbP">${pz}</small>` : ''}</${click ? 'button' : 'div'}>`;
    };
    const pod = Engine.podioFinale(T);
    return F.tabelloni.map(tab => {
      const cols = tab.giri.map((g, k) => `<div class="tbC"><h4>${Engine.nomeGiro(tab.giri.length - k)}</h4><div class="tbL">${g.map(box).join('')}</div></div>`).join('');
      const terzo = tab.id === 'p' && F.terzo ? `<div class="tbC tb3"><h4>Finale 3° posto</h4><div class="tbL">${box(F.terzo)}</div></div>` : '';
      const fin = tab.giri[tab.giri.length - 1][0], vince = Engine.vincitore(fin, T.cfg);
      return `<section class="tbS"><h3>${esc(tab.nome)}${vince ? ` · vince ${esc(nome(vince))}` : ''}</h3>
        ${tab.id === 'p' && pod ? `<p class="tbPod">🥇 ${esc(nome(pod.primo))} &nbsp; 🥈 ${esc(nome(pod.secondo))}${pod.terzi.length ? ` &nbsp; 🥉 ${pod.terzi.map(x => esc(nome(x))).join(', ')}` : ''}</p>` : ''}
        <div class="tbW"><div class="tbG">${cols}${terzo}</div></div></section>`;
    }).join('');
  }
  /* Statistiche di un giocatore: turni svizzeri e fase finale. */
  function statistiche(T, id) {
    const st = Engine.calcola(T)[id];
    if (!st) return null;
    const atl = Object.fromEntries(T.atleti.map(a => [a.id, a]));
    const partite = st.storia.filter(x => ['V', 'N', 'P', 'wo2'].includes(x.tipo)).map(x => ({ fase: `Turno ${x.turno}`, avv: x.avv, esito: x.tipo === 'wo2' ? 'P' : x.tipo, set: x.wo ? 'forfait' : x.set, parziali: x.parziali || '', wo: x.wo }));
    let { vittorie, pareggi, sconfitte, setV, setP, pf, ps } = st;
    if (T.finale) {
      const cfg = Engine.cfgFinale(T.cfg);
      for (const x of Engine.partiteFinale(T)) {
        const m = x.m; if (!m.ris || (m.a !== id && m.b !== id) || !m.a || !m.b) continue;
        const e = Engine.esito(m, cfg); if (!e) continue;
        const io = m.a === id ? 'a' : 'b', av = io === 'a' ? m.b : m.a;
        const mieiSet = io === 'a' ? e.setA : e.setB, suoiSet = io === 'a' ? e.setB : e.setA;
        const vinta = e.vincitore === io;
        if (vinta) vittorie++; else sconfitte++;
        setV += mieiSet; setP += suoiSet;
        if (e.parziali) { pf += io === 'a' ? e.pfA : e.pfB; ps += io === 'a' ? e.pfB : e.pfA; }
        partite.push({ fase: x.tab.id === 'p' ? x.giro : `${x.tab.nome}, ${x.giro}`, avv: av, esito: vinta ? 'V' : 'P', set: e.wo ? 'forfait' : `${mieiSet}-${suoiSet}`, parziali: e.parziali ? e.parziali.map(s => io === 'a' ? `${s[0]}-${s[1]}` : `${s[1]}-${s[0]}`).join(', ') : '', wo: e.wo });
      }
    }
    let serie = 0, cur = 0;
    for (const p of partite) { if (p.esito === 'V') { cur++; serie = Math.max(serie, cur); } else cur = 0; }
    const battuti = [...new Set(partite.filter(p => p.esito === 'V' && !p.wo).map(p => p.avv))]
      .filter(x => atl[x]).sort((x, y) => (+atl[y].ranking || 0) - (+atl[x].ranking || 0)).slice(0, 3);
    return { partite, vittorie, pareggi, sconfitte, setV, setP, pf, ps, serie, serieAttuale: cur, battuti, bye: st.bye, conParziali: partite.some(p => p.parziali) };
  }
  function schedaGiocatore(T, id, opz = {}) {
    const s = statistiche(T, id); if (!s) return '';
    const nome = opz.nome || (x => (T.atleti.find(a => a.id === x) || {}).nome || '—');
    const atl = Object.fromEntries(T.atleti.map(a => [a.id, a]));
    const g = s.vittorie + s.pareggi + s.sconfitte;
    if (!g) return `<p class="note">Nessuna partita giocata finora${s.bye ? ` (${s.bye} bye)` : ''}.</p>`;
    const perc = (a, b) => a + b ? Math.round(a * 100 / (a + b)) + '%' : '—';
    const box = (v, t) => `<div class="stB"><b>${v}</b><span>${t}</span></div>`;
    return `<div class="stG">
      ${box(`${s.vittorie}-${s.pareggi ? s.pareggi + '-' : ''}${s.sconfitte}`, s.pareggi ? 'vinte, pari, perse' : 'vinte e perse')}
      ${box(perc(s.vittorie, s.sconfitte), 'partite vinte')}
      ${box(`${s.setV}-${s.setP}`, `set (${perc(s.setV, s.setP)})`)}
      ${s.conParziali ? box(`${s.pf}-${s.ps}`, 'punti fatti e subiti') : ''}
      ${box(s.serie, 'miglior serie di vittorie')}
      </div>
      ${s.battuti.length ? `<p class="stBat"><b>Vittorie più belle:</b> ${s.battuti.map(x => `${esc(nome(x))}${atl[x].ranking ? ` <small>(${fmt(+atl[x].ranking)} pt)</small>` : ''}`).join(', ')}</p>` : ''}
      <div class="scroll"><table class="stT"><thead><tr><th>Fase</th><th>Avversario</th><th></th><th>Set</th>${s.conParziali ? '<th class="hide-s">Punteggi</th>' : ''}</tr></thead><tbody>
      ${s.partite.map(p => `<tr><td>${esc(p.fase)}</td><td>${esc(nome(p.avv))}</td><td><span class="stE ${p.esito}">${p.esito}</span></td><td>${esc(p.set)}</td>${s.conParziali ? `<td class="hide-s"><small>${esc(p.parziali)}</small></td>` : ''}</tr>`).join('')}
      </tbody></table></div>`;
  }
  const CSS_STAT = `.stG{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin:0 0 14px}
.stB{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--pan)}.stB b{display:block;font:700 26px/1.1 "Barlow Semi Condensed",Inter,sans-serif}.stB span{font-size:13px;color:var(--mut)}
.stBat{margin:0 0 12px}.stT{width:100%;border-collapse:collapse}.stT th{text-align:left;font-size:13px;color:var(--mut);padding:6px 8px}.stT td{padding:6px 8px;border-top:1px solid var(--line)}
.stE{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:6px;font-weight:700;color:#fff;background:var(--mut)}.stE.V{background:var(--ok)}.stE.P{background:var(--bad)}`;
  const CSS_TAB = `.tbS{margin:18px 0 26px}.tbS h3{font-size:24px;margin:0 0 8px}.tbPod{font-weight:600;margin:0 0 10px}
.tbW{overflow-x:auto;padding-bottom:6px}.tbG{display:flex;gap:18px;align-items:stretch;min-width:max-content}
.tbC{display:flex;flex-direction:column;width:220px}.tbC h4{margin:0 0 8px;font:600 13px/1.2 Inter,system-ui,sans-serif;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.tbL{display:flex;flex-direction:column;justify-content:space-around;flex:1;gap:10px}
.tbM{display:block;width:100%;text-align:left;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);font:inherit;color:inherit;min-height:0;font-weight:400}
button.tbM{cursor:pointer}button.tbM:hover{border-color:var(--acc)}
.tbM.pronta{border-color:var(--acc);border-width:2px}.tbM.nulla{visibility:hidden;min-height:58px}
.tbR{display:flex;justify-content:space-between;gap:8px;font-size:14px;line-height:1.5}.tbR span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbR.w{font-weight:700}.tbR.vuoto{color:var(--mut)}.tbR b{min-width:1ch;text-align:right}
.tbT,.tbP{display:block;font-size:11px;color:var(--mut)}.tbT{color:var(--accInk);font-weight:600}
.tb3{justify-content:flex-end}.tb3 .tbL{flex:0}
@media (max-width:600px){.tbC{width:170px}.tbG{gap:10px}}`;
  if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>${CSS_ANDAMENTO}${CSS_TAB}${CSS_STAT}</style>`);

  return { andamento, logoValido, preparaLogo, esc, fmt, GRUPPI, GRUPPI_IMG, AVATAR_IMG, CREDITI_IMG, EMOJI, COLORI, avatar, pubblico, client, nuovoCodice, urlPubblico, qrSvg, tabellone, statistiche, schedaGiocatore };
})();
