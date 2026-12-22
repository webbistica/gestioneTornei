-- Iscrizione dal link e arbitri di tavolo.
-- Da eseguire una volta in Supabase > SQL Editor (è incluso anche in schema.sql).

-- Richieste di iscrizione dalla pagina pubblica: le legge e le cancella solo l'organizzatore.
create table if not exists public.iscrizioni (
  id          uuid primary key default gen_random_uuid(),
  torneo_id   text not null references public.tornei (id) on delete cascade,
  nome        text not null check (char_length(nome) between 2 and 80),
  societa     text check (char_length(societa) <= 80),
  ranking     numeric check (ranking >= 0 and ranking < 100000),
  fitet_id    int,
  anno        int check (anno between 1900 and 2100),
  quando      timestamptz not null default now()
);
create index if not exists iscrizioni_torneo on public.iscrizioni (torneo_id);
alter table public.iscrizioni enable row level security;
drop policy if exists iscrizioni_organizzatore on public.iscrizioni;
create policy iscrizioni_organizzatore on public.iscrizioni for all to authenticated
  using (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()))
  with check (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()));

-- Il giocatore chiede di iscriversi: solo se l'organizzatore ha aperto le iscrizioni.
create or replace function public.richiedi_iscrizione(p_torneo text, p_nome text, p_societa text, p_ranking numeric, p_fitet int, p_anno int)
returns uuid language plpgsql security definer set search_path = public as $$
declare aperte boolean; nuovo uuid;
begin
  select coalesce((dati->'cfg'->>'iscrizioniAperte')::boolean, false) into aperte from tornei where id = p_torneo;
  if not coalesce(aperte, false) then
    raise exception 'Le iscrizioni a questo torneo sono chiuse';
  end if;
  if (select count(*) from iscrizioni where torneo_id = p_torneo) >= 300 then
    raise exception 'Troppe richieste in attesa: rivolgiti all''organizzatore';
  end if;
  if p_fitet is not null and exists (select 1 from iscrizioni where torneo_id = p_torneo and fitet_id = p_fitet) then
    raise exception 'Hai già chiesto l''iscrizione: aspetta la conferma dell''organizzatore';
  end if;
  insert into iscrizioni (torneo_id, nome, societa, ranking, fitet_id, anno)
  values (p_torneo, btrim(p_nome), nullif(btrim(coalesce(p_societa, '')), ''), p_ranking, p_fitet, p_anno)
  returning id into nuovo;
  return nuovo;
end $$;
grant execute on function public.richiedi_iscrizione(text, text, text, numeric, int, int) to anon, authenticated;

do $$ begin
  alter publication supabase_realtime add table public.iscrizioni;
exception when others then null;
end $$;

-- Risultati inseriti dai giocatori: ora anche per la fase finale e, con gli arbitri di tavolo
-- attivi (impostazione dell'organizzatore), per qualunque partita in corso.
create or replace function public.proponi_risultato(p_torneo text, p_atleta text, p_codice text, p_match text, p_sa int, p_sb int, p_parziali jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare d jsonb; ultimo jsonb; m jsonb; arbitri boolean;
begin
  if not public._codice_ok(p_torneo, p_atleta, p_codice) then
    return false;
  end if;
  select dati into d from tornei where id = p_torneo;
  arbitri := coalesce((d->'cfg'->>'arbitri')::boolean, false);
  ultimo := d->'turni'->(jsonb_array_length(coalesce(d->'turni', '[]'::jsonb)) - 1);
  select x into m from jsonb_array_elements(coalesce(ultimo->'abbinamenti', '[]'::jsonb)) x where x->>'id' = p_match;
  if m is null and d->'finale' is not null then
    select x into m from jsonb_array_elements(coalesce(d->'finale'->'tabelloni', '[]'::jsonb)) tab,
      jsonb_array_elements(tab->'giri') g, jsonb_array_elements(g) x where x->>'id' = p_match;
    if m is null and d->'finale'->'terzo'->>'id' = p_match then m := d->'finale'->'terzo'; end if;
  end if;
  if m is null or coalesce(m->>'a', '') = '' or coalesce(m->>'b', '') = '' then
    raise exception 'Partita non trovata tra quelle in corso';
  end if;
  if not arbitri and m->>'a' is distinct from p_atleta and m->>'b' is distinct from p_atleta then
    raise exception 'Puoi inserire solo il risultato della tua partita';
  end if;
  if m->'ris' is not null and m->'ris' <> 'null'::jsonb then
    raise exception 'Il risultato di questa partita è già stato registrato';
  end if;
  if p_parziali is not null and (jsonb_typeof(p_parziali) <> 'array' or jsonb_array_length(p_parziali) > 9 or length(p_parziali::text) > 400) then
    raise exception 'Punteggi dei set non validi';
  end if;
  insert into proposte (torneo_id, match_id, atleta_id, sa, sb, parziali, creato)
  values (p_torneo, p_match, p_atleta, p_sa, p_sb, p_parziali, now())
  on conflict (torneo_id, match_id) do update
    set atleta_id = excluded.atleta_id, sa = excluded.sa, sb = excluded.sb, parziali = excluded.parziali, creato = now();
  return true;
end $$;
grant execute on function public.proponi_risultato(text, text, text, text, int, int, jsonb) to anon, authenticated;
