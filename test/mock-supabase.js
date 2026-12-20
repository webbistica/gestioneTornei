// Finto client Supabase in memoria (persistito in localStorage) per i test dell'interfaccia.
(function () {
  const K = '__mockdb';
  const load = () => JSON.parse(localStorage.getItem(K) || '{"tornei":[],"profili":[],"codici":[],"proposte":[],"sess":null}');
  const load0 = load;
  const save = d => localStorage.setItem(K, JSON.stringify(d));
  const pk = { tornei: ['id'], profili: ['torneo_id', 'atleta_id'], codici: ['torneo_id', 'atleta_id'], proposte: ['torneo_id', 'match_id'] };
  function builder(table) {
    const st = { op: 'select', filters: [], rows: null, single: false, lim: null };
    const b = {
      select() { return b; }, order() { return b; }, limit(n) { st.lim = n; return b; },
      eq(c, v) { st.filters.push([c, v]); return b; },
      in(c, v) { st.filters.push([c, v, 'in']); return b; },
      maybeSingle() { st.single = true; return b; },
      upsert(rows) { st.op = 'upsert'; st.rows = Array.isArray(rows) ? rows : [rows]; return b; },
      delete() { st.op = 'delete'; return b; },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); },
    };
    function run() {
      const d = load(); d.proposte = d.proposte || []; const uid = d.sess?.user.id;
      const match = r => st.filters.every(([c, v, op]) => op === 'in' ? v.includes(r[c]) : r[c] === v);
      if (st.op === 'select') {
        let rows = d[table].filter(match);
        if (table === 'codici') rows = rows.filter(r => d.tornei.some(t => t.id === r.torneo_id && t.owner === uid));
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
      if (st.op === 'delete') d[table] = d[table].filter(r => !match(r));
      save(d); return { data: null, error: null };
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
      if (fn === 'proponi_risultato') {
        if (!ok) return { data: false, error: null };
        const t = d.tornei.find(x => x.id === a.p_torneo); const ult = t.dati.turni[t.dati.turni.length - 1];
        const m = ult && ult.abbinamenti.find(x => x.id === a.p_match);
        if (!m || (m.a !== a.p_atleta && m.b !== a.p_atleta)) return { data: null, error: { message: 'Puoi inserire solo il risultato della tua partita del turno in corso' } };
        if (m.ris) return { data: null, error: { message: 'Il risultato di questa partita è già stato registrato' } };
        d.proposte = (d.proposte || []).filter(x => !(x.torneo_id === a.p_torneo && x.match_id === a.p_match));
        d.proposte.push({ torneo_id: a.p_torneo, match_id: a.p_match, atleta_id: a.p_atleta, sa: a.p_sa, sb: a.p_sb, parziali: a.p_parziali, creato: new Date().toISOString() });
        save(d); return { data: true, error: null };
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
      signOut: async () => { const d = load(); d.sess = null; save(d); listeners.forEach(f => f('SIGNED_OUT', null)); },
    },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
  };
  window.supabase = { createClient: () => client };
})();
