// Finto client Supabase in memoria (persistito in localStorage) per i test dell'interfaccia.
(function () {
  const K = '__mockdb';
  // Con window.MOCK_REMOTO il database sta fuori dal browser (in un URL servito dal test):
  // così due contesti, come due dispositivi, condividono gli stessi dati. La sessione resta locale.
  const vuoto = '{"tornei":[],"profili":[],"codici":[],"proposte":[],"archivio":[]}';
  const xhr = (m, body) => { const x = new XMLHttpRequest(); x.open(m, window.MOCK_REMOTO, false); x.send(body); return x.responseText; };
  const load = () => {
    const d = JSON.parse((window.MOCK_REMOTO ? xhr('GET') : localStorage.getItem(K)) || vuoto);
    d.archivio = d.archivio || []; d.proposte = d.proposte || []; d.presenze = d.presenze || []; d.iscrizioni = d.iscrizioni || [];
    if (window.MOCK_REMOTO) d.sess = JSON.parse(localStorage.getItem(K + 'sess') || 'null');
    return d;
  };
  const save = d => {
    if (!window.MOCK_REMOTO) return localStorage.setItem(K, JSON.stringify(d));
    localStorage.setItem(K + 'sess', JSON.stringify(d.sess)); const { sess, ...resto } = d; xhr('POST', JSON.stringify(resto));
  };
  const pk = { tornei: ['id'], profili: ['torneo_id', 'atleta_id'], codici: ['torneo_id', 'atleta_id'], proposte: ['torneo_id', 'match_id'], archivio: ['id'], presenze: ['torneo_id', 'atleta_id'], iscrizioni: ['id'] };
  function builder(table) {
    const st = { op: 'select', filters: [], rows: null, single: false, lim: null, ret: false };
    const b = {
      select() { if (st.op !== 'select') st.ret = true; return b; },
      insert(rows) { st.op = 'insert'; st.rows = Array.isArray(rows) ? rows : [rows]; return b; },
      update(v) { st.op = 'update'; st.val = v; return b; }, order() { return b; }, limit(n) { st.lim = n; return b; },
      eq(c, v) { st.filters.push([c, v]); return b; },
      in(c, v) { st.filters.push([c, v, 'in']); return b; },
      maybeSingle() { st.single = true; return b; },
      upsert(rows) { st.op = 'upsert'; st.rows = Array.isArray(rows) ? rows : [rows]; return b; },
      delete() { st.op = 'delete'; return b; },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); },
    };
    function run() {
      const d = load(); const uid = d.sess?.user.id;
      if (window.MOCK_GUASTO) return { data: null, error: { message: 'Failed to fetch' } };
      if (table === 'archivio' && window.MOCK_SENZA_ARCHIVIO) return { data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.archivio' in the schema cache" } };
      const match = r => st.filters.every(([c, v, op]) => op === 'in' ? v.includes(r[c]) : r[c] === v);
      if (st.op === 'select') {
        let rows = d[table].filter(match);
        if (table === 'codici') rows = rows.filter(r => d.tornei.some(t => t.id === r.torneo_id && t.owner === uid));
        if (table === 'archivio') rows = rows.filter(r => r.owner === uid);
        if (table === 'iscrizioni') rows = rows.filter(r => d.tornei.some(t => t.id === r.torneo_id && t.owner === uid));
        if (st.lim) rows = rows.slice(0, st.lim);
        return { data: st.single ? (rows[0] || null) : rows, error: null };
      }
      if (!uid) return { data: null, error: { message: 'new row violates row-level security policy' } };
      if (st.op === 'upsert') {
        for (const r of st.rows) {
          const row = table === 'tornei' ? { owner: uid, ...r } : r;
          const i = d[table].findIndex(x => pk[table].every(k => x[k] === row[k]));
          if (table === 'tornei' && i >= 0 && d.tornei[i].owner !== uid) return { data: null, error: { message: 'RLS' } };
          if (i >= 0) d[table][i] = { ...d[table][i], ...row }; else d[table].push(row);
        }
      }
      let out = null;
      if (st.op === 'insert') {
        for (const r of st.rows) {
          const row = { owner: uid, ...r };
          if (d[table].some(x => pk[table].every(k => x[k] === row[k]))) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
          d[table].push(row);
        }
        out = st.rows.map(r => ({ ...r }));
      }
      if (st.op === 'update') {
        const own = r => table !== 'archivio' && table !== 'tornei' || r.owner === uid;
        out = [];
        d[table] = d[table].map(r => { if (match(r) && own(r)) { const n = { ...r, ...st.val }; out.push(n); return n; } return r; });
      }
      if (st.op === 'delete') d[table] = d[table].filter(r => !(match(r) && (table !== 'archivio' || r.owner === uid)));
      save(d); return { data: st.ret ? out : null, error: null };
    }
    return b;
  }
  const listeners = [];
  const client = {
    from: builder,
    rpc: async (fn, a) => {
      const d = load();
      const ok = d.codici.some(c => c.torneo_id === a.p_torneo && c.atleta_id === a.p_atleta && c.codice === String(a.p_codice).trim().toUpperCase());
      if (fn === 'verifica_codice') return { data: ok, error: null };
      if (fn === 'conferma_presenza') {
        if (!ok) return { data: false, error: null };
        d.presenze = d.presenze || [];
        if (!d.presenze.some(x => x.torneo_id === a.p_torneo && x.atleta_id === a.p_atleta)) d.presenze.push({ torneo_id: a.p_torneo, atleta_id: a.p_atleta, quando: new Date().toISOString() });
        save(d); return { data: true, error: null };
      }
      if (fn === 'proponi_risultato') {
        if (!ok) return { data: false, error: null };
        const t = d.tornei.find(x => x.id === a.p_torneo); const ult = t.dati.turni[t.dati.turni.length - 1];
        let m = ult && ult.abbinamenti.find(x => x.id === a.p_match);
        const F = t.dati.finale;
        if (!m && F) m = F.tabelloni.flatMap(tb => tb.giri.flat()).find(x => x.id === a.p_match) || (F.terzo && F.terzo.id === a.p_match ? F.terzo : null);
        if (!m || !m.a || !m.b) return { data: null, error: { message: 'Partita non trovata tra quelle in corso' } };
        if (!t.dati.cfg.arbitri && m.a !== a.p_atleta && m.b !== a.p_atleta) return { data: null, error: { message: 'Puoi inserire solo il risultato della tua partita' } };
        if (m.ris) return { data: null, error: { message: 'Il risultato di questa partita è già stato registrato' } };
        d.proposte = (d.proposte || []).filter(x => !(x.torneo_id === a.p_torneo && x.match_id === a.p_match));
        d.proposte.push({ torneo_id: a.p_torneo, match_id: a.p_match, atleta_id: a.p_atleta, sa: a.p_sa, sb: a.p_sb, parziali: a.p_parziali, creato: new Date().toISOString() });
        save(d); return { data: true, error: null };
      }
      if (fn === 'richiedi_iscrizione') {
        const t = d.tornei.find(x => x.id === a.p_torneo);
        if (!t || !t.dati.cfg.iscrizioniAperte) return { data: null, error: { message: 'Le iscrizioni a questo torneo sono chiuse' } };
        if (a.p_fitet && d.iscrizioni.some(x => x.torneo_id === a.p_torneo && x.fitet_id === a.p_fitet)) return { data: null, error: { message: 'Hai già chiesto l\'iscrizione: aspetta la conferma dell\'organizzatore' } };
        const id = 'i' + Math.random().toString(36).slice(2, 10);
        d.iscrizioni.push({ id, torneo_id: a.p_torneo, nome: a.p_nome.trim(), societa: a.p_societa || null, ranking: a.p_ranking, fitet_id: a.p_fitet, anno: a.p_anno, quando: new Date().toISOString() });
        save(d); return { data: id, error: null };
      }
      if (fn === 'salva_profilo') {
        if (!ok) return { data: false, error: null };
        const row = { torneo_id: a.p_torneo, atleta_id: a.p_atleta, nickname: a.p_nickname || null, motto: a.p_motto || null, avatar: a.p_avatar || null };
        const i = d.profili.findIndex(x => x.torneo_id === row.torneo_id && x.atleta_id === row.atleta_id);
        if (i >= 0) d.profili[i] = row; else d.profili.push(row);
        save(d); return { data: true, error: null };
      }
    },
    auth: {
      getSession: async () => ({ data: { session: load().sess } }),
      onAuthStateChange: cb => { listeners.push(cb); },
      signInWithPassword: async ({ email, password }) => {
        if (password !== 'password123') return { error: { message: 'Invalid login credentials' } };
        const d = load(); d.sess = { user: { id: 'u-' + email, email } }; save(d);
        listeners.forEach(f => f('SIGNED_IN', d.sess)); return { data: { session: d.sess }, error: null };
      },
      signUp: async () => ({ data: { session: null }, error: null }),
      resetPasswordForEmail: async (email, o) => { window.__reset = { email, ...o }; return { data: {}, error: null }; },
      updateUser: async u => { window.__nuovaPw = u.password; return { data: {}, error: null }; },
      signOut: async () => { const d = load(); d.sess = null; save(d); listeners.forEach(f => f('SIGNED_OUT', null)); },
    },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
  };
  window.supabase = { createClient: () => client };
})();
