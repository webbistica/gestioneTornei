/* Funzioni condivise tra pagina pubblica e pagina organizzatore. */
const Comune = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = x => { const r = Math.round(x * 100) / 100; return String(r).replace('.', ','); };

  const EMOJI = ['🏓', '🔥', '⚡', '🚀', '🦁', '🐯', '🦊', '🐺', '🦅', '🐬', '🐙', '🦈', '🐉', '🦄', '🐼', '🐸', '🌟', '🎯', '💎', '👑', '🍀', '🌊', '🌋', '🎸', '🥷', '🤖', '👽', '😎', '💪', '🧠'];
  const COLORI = ['#174f96', '#ff6b1a', '#1d7a46', '#b42318', '#6d3fc0', '#0e8a8a', '#c4890a', '#c2185b', '#37474f', '#5d4037'];

  /* avatar = "emoji|colore"; senza avatar mostra le iniziali */
  function avatar(av, nome, size = 44) {
    let [e, c] = String(av || '').split('|');
    if (!EMOJI.includes(e)) e = '';
    if (!COLORI.includes(c)) c = COLORI[Math.abs([...String(nome)].reduce((h, ch) => h * 31 + ch.charCodeAt(0) | 0, 7)) % COLORI.length];
    const ini = String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    return `<span class="av" style="--c:${c};width:${size}px;height:${size}px;font-size:${Math.round(size * (e ? .55 : .4))}px" aria-hidden="true">${e || esc(ini)}</span>`;
  }

  /* Istantanea pubblica: niente codici, niente dati interni. */
  function pubblico(T) {
    return {
      id: T.id, nome: T.nome, data: T.data, cfg: T.cfg,
      atleti: T.atleti.map(a => ({ id: a.id, nome: a.nome, societa: a.societa || '', ranking: a.ranking ?? null, stato: a.stato, ...(a.assente ? { assente: true } : {}) })),
      turni: T.turni, aggiornato: T.aggiornato || Date.now(),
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
    const cls = Array.from({ length: n }, (_, r) => Engine.classifica(T, r + 1));
    const pos = cls.map(cl => Object.fromEntries(cl.map(c => [c.id, c])));
    const fin = cls[n - 1], N = fin.length;
    if (!sel || !pos[n - 1][sel]) sel = mio && pos[n - 1][mio] ? mio : fin[0].id;
    // si adatta alla larghezza dello schermo (sul telefono colonne e nomi più stretti)
    const largo = Math.min(typeof innerWidth === 'number' ? innerWidth - 32 : 1000, 1040);
    const rowH = 24, top = 34, left = 34, labW = largo < 600 ? 130 : 190;
    const colW = n > 1 ? Math.max(40, Math.min(150, (largo - left - 24 - labW) / (n - 1))) : 60;
    const W = left + colW * Math.max(n - 1, 0) + 16 + labW, H = top + rowH * N + 8;
    const x = r => left + 8 + colW * r, y = p => top + rowH * (p - 1) + rowH / 2;
    const storia = Object.fromEntries(fin.map(c => [c.id, c.storia]));
    const esito = (id, r) => {
      const s = (storia[id] || []).find(z => z.turno === r + 1);
      if (!s) return '';
      if (s.tipo === 'bye') return 'bye';
      if (s.tipo === 'assente') return 'assente';
      if (s.tipo === 'attesa') return `contro ${nome(s.avv)}, in corso`;
      const t = { V: 'vinta', P: 'persa', N: 'pari', wo2: 'forfait doppio' }[s.tipo] || '';
      return `${t} ${s.wo ? 'a forfait' : s.set} contro ${nome(s.avv)}`;
    };
    const punti = (id, r) => fmt(pos[r][id].punti);
    const corto = t => (labW < 190 && t.length > 17 ? t.slice(0, 16) + '…' : t);
    const linea = id => Array.from({ length: n }, (_, r) => `${x(r)},${y(pos[r][id].pos)}`).join(' ');
    const ordine = [...fin.map(c => c.id).filter(id => id !== sel), sel];
    let g = '';
    // griglia e assi (recessivi)
    for (let r = 0; r < n; r++) g += `<line x1="${x(r)}" y1="${top - 6}" x2="${x(r)}" y2="${H - 6}" class="bg"/><text x="${x(r)}" y="${top - 14}" class="ax" text-anchor="middle">T${r + 1}</text>`;
    for (let p = 1; p <= N; p++) g += `<text x="${left - 8}" y="${y(p) + 4}" class="ax" text-anchor="end">${p}</text>`;
    for (const id of ordine) {
      const on = id === sel;
      g += `<g class="ln${on ? ' on' : ''}${id === mio ? ' mio' : ''}" data-sel="${esc(id)}"><title>${esc(nome(id))}</title>
        <polyline points="${linea(id)}" class="hit"/><polyline points="${linea(id)}" class="vis"/>
        ${on ? Array.from({ length: n }, (_, r) => `<circle cx="${x(r)}" cy="${y(pos[r][id].pos)}" r="5"><title>T${r + 1}: ${pos[r][id].pos}° con ${punti(id, r)} pt · ${esc(esito(id, r))}</title></circle>`).join('') : ''}
        <text x="${x(n - 1) + 14}" y="${y(pos[n - 1][id].pos) + 4}" class="nm">${esc(corto(nome(id)))}</text></g>`;
    }
    const svg = `<svg class="bump" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Posizione in classifica di ogni atleta dopo ciascun turno. Evidenziato: ${esc(nome(sel))}">${g}</svg>`;
    // riepilogo dell'atleta scelto
    const traiettoria = Array.from({ length: n }, (_, r) => `T${r + 1} ${pos[r][sel].pos}°`).join(' → ');
    const dettaglio = `<div class="bsel"><b>${esc(nome(sel))}</b>: ${traiettoria}<br><span>${Array.from({ length: n }, (_, r) => `T${r + 1}: ${esc(esito(sel, r))} (${punti(sel, r)} pt)`).join(' · ')}</span></div>`;
    // tabella progressiva
    const freccia = (id, r) => {
      if (!r) return '';
      const d = pos[r - 1][id].pos - pos[r][id].pos;
      return d > 0 ? `<span class="su" title="sale di ${d}">▲${d}</span>` : d < 0 ? `<span class="giu" title="scende di ${-d}">▼${-d}</span>` : '';
    };
    const tab = `<div class="scroll"><table class="prog"><thead><tr><th class="n">Pos</th><th>Atleta</th>${Array.from({ length: n }, (_, r) => `<th class="n">T${r + 1}</th>`).join('')}</tr></thead><tbody>
      ${fin.map(c => `<tr data-sel="${esc(c.id)}" class="${c.id === sel ? 'on' : ''}${c.id === mio ? ' mio' : ''}"><td class="n pos">${c.pos}</td><td><b>${esc(nome(c.id))}</b></td>${Array.from({ length: n }, (_, r) => `<td class="n" title="${esc(esito(c.id, r))}">${pos[r][c.id].pos}° ${freccia(c.id, r)}<small>${punti(c.id, r)} pt</small></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
    return `<div class="scroll bumpw">${svg}</div>${dettaglio}
      <p class="note">Tocca una linea, un nome o una riga della tabella per seguire un atleta. Nella tabella: posizione dopo ogni turno, punti a quel momento e posizioni guadagnate (▲) o perse (▼).</p>${tab}`;
  }
  const CSS_ANDAMENTO = `.bumpw{margin:8px 0}.bump{display:block;max-width:none;font-family:Inter,sans-serif}
.bump .bg{stroke:var(--line);stroke-width:1}.bump .ax{fill:var(--mut);font-size:12px}
.bump .ln{cursor:pointer}.bump .hit{fill:none;stroke:transparent;stroke-width:14}
.bump .vis{fill:none;stroke:var(--mut);stroke-opacity:.35;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.bump .nm{fill:var(--mut);font-size:12px}
.bump .ln:hover .vis{stroke-opacity:.8}.bump .ln:hover .nm{fill:var(--ink)}
.bump .ln.on .vis{stroke:var(--acc);stroke-opacity:1;stroke-width:3}
.bump .ln.on circle{fill:var(--acc);stroke:var(--bg);stroke-width:2}
.bump .ln.on .nm{fill:var(--ink);font-weight:700;font-size:13px}
.bsel{background:var(--pan);border-left:4px solid var(--acc);border-radius:6px;padding:10px 14px;margin:6px 0;font-size:15px}.bsel span{color:var(--mut);font-size:13px}
.prog td small{display:block;color:var(--mut);font-size:12px}.prog tr{cursor:pointer}.prog tr.on td{background:light-dark(#fff1e8,#3a1d0c)}
.prog .su{color:var(--ok);font-size:12px;font-weight:600}.prog .giu{color:var(--bad);font-size:12px;font-weight:600}
.vist{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.vist button{border:0;border-radius:0;min-height:40px}.vist button[aria-pressed=true]{background:var(--acc);color:#1b0b00}`;

  if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>${CSS_ANDAMENTO}</style>`);

  return { andamento, logoValido, preparaLogo, esc, fmt, EMOJI, COLORI, avatar, pubblico, client, nuovoCodice, urlPubblico, qrSvg };
})();
