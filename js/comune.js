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
    };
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

  return { esc, fmt, EMOJI, COLORI, avatar, pubblico, client, nuovoCodice, urlPubblico, qrSvg };
})();
