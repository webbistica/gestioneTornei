-- Torneo svizzero ping pong: schema del database Supabase.
-- Da incollare una sola volta in Supabase > SQL Editor > New query, poi "Run".

-- Tornei: l'istantanea pubblica del torneo (atleti, turni, risultati, regole).
create table if not exists public.tornei (
  id          text primary key,
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome        text not null check (char_length(nome) <= 120),
  dati        jsonb not null,
  aggiornato  timestamptz not null default now()
);

-- Profili scelti dai partecipanti: nickname, motto, avatar (emoji + colore).
create table if not exists public.profili (
  torneo_id   text not null references public.tornei (id) on delete cascade,
  atleta_id   text not null,
  nickname    text check (char_length(nickname) <= 24),
  motto       text check (char_length(motto) <= 80),
  avatar      text check (char_length(avatar) <= 40),
  aggiornato  timestamptz not null default now(),
  primary key (torneo_id, atleta_id)
);

-- Codici personali consegnati agli atleti al check-in. Leggibili solo dall'organizzatore.
create table if not exists public.codici (
  torneo_id   text not null references public.tornei (id) on delete cascade,
  atleta_id   text not null,
  codice      text not null,
  primary key (torneo_id, atleta_id)
);

alter table public.tornei  enable row level security;
alter table public.profili enable row level security;
alter table public.codici  enable row level security;

-- Tornei: tutti leggono, solo chi l'ha creato scrive.
drop policy if exists tornei_lettura on public.tornei;
create policy tornei_lettura on public.tornei for select using (true);
drop policy if exists tornei_inserimento on public.tornei;
create policy tornei_inserimento on public.tornei for insert to authenticated with check (owner = auth.uid());
drop policy if exists tornei_modifica on public.tornei;
create policy tornei_modifica on public.tornei for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists tornei_eliminazione on public.tornei;
create policy tornei_eliminazione on public.tornei for delete to authenticated using (owner = auth.uid());

-- Profili: tutti leggono; l'organizzatore può correggere o cancellare (moderazione).
-- I partecipanti scrivono solo attraverso la funzione salva_profilo, che controlla il codice.
drop policy if exists profili_lettura on public.profili;
create policy profili_lettura on public.profili for select using (true);
drop policy if exists profili_moderazione on public.profili;
create policy profili_moderazione on public.profili for all to authenticated
  using (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()))
  with check (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()));

-- Codici: solo l'organizzatore del torneo.
drop policy if exists codici_organizzatore on public.codici;
create policy codici_organizzatore on public.codici for all to authenticated
  using (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()))
  with check (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()));

-- Tentativi di codice sbagliati, per fermare chi prova a indovinare.
create table if not exists public.tentativi (
  torneo_id text not null,
  atleta_id text not null,
  quando    timestamptz not null default now()
);
alter table public.tentativi enable row level security;  -- nessuna policy: accessibile solo alle funzioni

create or replace function public._codice_ok(p_torneo text, p_atleta text, p_codice text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if (select count(*) from tentativi where torneo_id = p_torneo and atleta_id = p_atleta and quando > now() - interval '15 minutes') >= 10 then
    raise exception 'Troppi tentativi: riprova tra 15 minuti';
  end if;
  select exists (select 1 from codici where torneo_id = p_torneo and atleta_id = p_atleta and codice = upper(trim(p_codice))) into ok;
  if not ok then insert into tentativi (torneo_id, atleta_id) values (p_torneo, p_atleta); end if;
  return ok;
end $$;
revoke all on function public._codice_ok(text, text, text) from public, anon, authenticated;

-- Verifica il codice (per "Sono io").
create or replace function public.verifica_codice(p_torneo text, p_atleta text, p_codice text)
returns boolean language sql security definer set search_path = public as $$
  select public._codice_ok(p_torneo, p_atleta, p_codice);
$$;

-- Salva il profilo di un atleta se il codice è giusto (restituisce false se è sbagliato).
drop function if exists public.salva_profilo(text, text, text, text, text, text);
create or replace function public.salva_profilo(p_torneo text, p_atleta text, p_codice text, p_nickname text, p_motto text, p_avatar text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public._codice_ok(p_torneo, p_atleta, p_codice) then
    return false;
  end if;
  insert into profili (torneo_id, atleta_id, nickname, motto, avatar, aggiornato)
  values (p_torneo, p_atleta, nullif(left(trim(p_nickname), 24), ''), nullif(left(trim(p_motto), 80), ''), nullif(left(trim(p_avatar), 40), ''), now())
  on conflict (torneo_id, atleta_id) do update
    set nickname = excluded.nickname, motto = excluded.motto, avatar = excluded.avatar, aggiornato = now();
  return true;
end $$;

grant execute on function public.verifica_codice(text, text, text) to anon, authenticated;
grant execute on function public.salva_profilo(text, text, text, text, text, text) to anon, authenticated;

-- Risultati proposti dai giocatori: restano in attesa finché l'organizzatore non li approva
-- (li copia nel torneo) o li rifiuta. Una proposta per partita: l'ultima sostituisce la precedente.
create table if not exists public.proposte (
  torneo_id   text not null references public.tornei (id) on delete cascade,
  match_id    text not null,
  atleta_id   text not null,               -- chi l'ha inserita
  sa          int  not null check (sa between 0 and 9),
  sb          int  not null check (sb between 0 and 9),
  parziali    jsonb,
  creato      timestamptz not null default now(),
  primary key (torneo_id, match_id)
);
alter table public.proposte enable row level security;
drop policy if exists proposte_lettura on public.proposte;
create policy proposte_lettura on public.proposte for select using (true);
drop policy if exists proposte_organizzatore on public.proposte;
create policy proposte_organizzatore on public.proposte for delete to authenticated
  using (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()));

-- Il giocatore propone il risultato della sua partita del turno in corso (serve il suo codice).
-- Restituisce false se il codice è sbagliato.
create or replace function public.proponi_risultato(p_torneo text, p_atleta text, p_codice text, p_match text, p_sa int, p_sb int, p_parziali jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare ultimo jsonb; m jsonb;
begin
  if not public._codice_ok(p_torneo, p_atleta, p_codice) then
    return false;
  end if;
  select dati->'turni'->(jsonb_array_length(dati->'turni') - 1) into ultimo from tornei where id = p_torneo;
  select x into m from jsonb_array_elements(coalesce(ultimo->'abbinamenti', '[]'::jsonb)) x where x->>'id' = p_match;
  if m is null or (m->>'a' is distinct from p_atleta and m->>'b' is distinct from p_atleta) then
    raise exception 'Puoi inserire solo il risultato della tua partita del turno in corso';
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

-- Aggiornamenti in diretta sulla pagina pubblica.
do $$ begin
  alter publication supabase_realtime add table public.tornei, public.profili;
exception when others then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.proposte;
exception when others then null;
end $$;


-- Archivio privato dei tornei (copia completa per l'organizzatore, da più dispositivi).
create table if not exists public.archivio (
  id          text primary key,
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome        text not null check (char_length(nome) <= 120),
  dati        jsonb not null check (octet_length(dati::text) < 3000000),
  versione    int  not null default 1 check (versione > 0),
  aggiornato  timestamptz not null default now()
);
create index if not exists archivio_owner on public.archivio (owner);
alter table public.archivio enable row level security;

drop policy if exists archivio_lettura on public.archivio;
create policy archivio_lettura on public.archivio for select to authenticated using (owner = auth.uid());
drop policy if exists archivio_inserimento on public.archivio;
create policy archivio_inserimento on public.archivio for insert to authenticated with check (owner = auth.uid());
drop policy if exists archivio_modifica on public.archivio;
create policy archivio_modifica on public.archivio for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists archivio_eliminazione on public.archivio;
create policy archivio_eliminazione on public.archivio for delete to authenticated using (owner = auth.uid());

-- Aggiornamenti in diretta tra i dispositivi dello stesso organizzatore
-- (il tempo reale rispetta le regole qui sopra: ognuno riceve solo i suoi tornei).
do $$ begin
  alter publication supabase_realtime add table public.archivio;
exception when others then null;
end $$;


-- Check-in dei giocatori prima del torneo.
create table if not exists public.presenze (
  torneo_id   text not null references public.tornei (id) on delete cascade,
  atleta_id   text not null,
  quando      timestamptz not null default now(),
  primary key (torneo_id, atleta_id)
);
alter table public.presenze enable row level security;
drop policy if exists presenze_lettura on public.presenze;
create policy presenze_lettura on public.presenze for select using (true);
drop policy if exists presenze_organizzatore on public.presenze;
create policy presenze_organizzatore on public.presenze for all to authenticated
  using (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()))
  with check (exists (select 1 from public.tornei t where t.id = torneo_id and t.owner = auth.uid()));

-- Il giocatore conferma la sua presenza (serve il codice). Restituisce false se il codice è sbagliato.
create or replace function public.conferma_presenza(p_torneo text, p_atleta text, p_codice text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public._codice_ok(p_torneo, p_atleta, p_codice) then
    return false;
  end if;
  insert into presenze (torneo_id, atleta_id) values (p_torneo, p_atleta)
  on conflict (torneo_id, atleta_id) do nothing;
  return true;
end $$;
grant execute on function public.conferma_presenza(text, text, text) to anon, authenticated;

do $$ begin
  alter publication supabase_realtime add table public.presenze;
exception when others then null;
end $$;
