-- Check-in: il giocatore conferma la presenza dal telefono con il suo codice.
-- Da eseguire una volta in Supabase > SQL Editor (è incluso anche in schema.sql).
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
