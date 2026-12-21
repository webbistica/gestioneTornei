-- Archivio privato dei tornei: la copia completa (atleti con date di nascita, codici, turni,
-- impostazioni) salvata nell'account dell'organizzatore, così lo stesso torneo si apre da
-- più dispositivi. La leggono e la scrivono solo il proprietario.
-- Da eseguire una volta in Supabase > SQL Editor (è incluso anche in schema.sql).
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
