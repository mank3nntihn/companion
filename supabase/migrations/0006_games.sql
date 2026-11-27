-- Spielezettel: Phase 10, Phase 10 Flip, Kniffel, Qwixx.
--
-- Eine Partie steht in game_sessions, jedes einzelne Feld eines Zettels
-- (z. B. "Robin, Kniffel, Dreierpasch" oder "Fabienne, Phase 10, Runde 3")
-- ist eine eigene Zeile in game_entries. So überschreiben sich zwei Handys
-- nicht gegenseitig, wenn beide gleichzeitig eintragen.

create table if not exists public.game_sessions (
  id           uuid primary key default gen_random_uuid(),
  game         text not null check (game in ('phase10','phase10flip','kniffel','qwixx')),
  players      jsonb not null default '[]'::jsonb,   -- ["Robin","Fabienne"]
  finished_at  timestamptz,
  winner       text,                                  -- Name, bei Gleichstand mehrere mit " & "
  note         text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.game_entries (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.game_sessions(id) on delete cascade,
  player      integer not null,                       -- Index in game_sessions.players
  field       text not null,                          -- z. B. "ones", "r3", "red", "pen"
  value       jsonb,
  updated_at  timestamptz not null default now(),
  unique (session_id, player, field)
);
create index if not exists game_entries_session_idx on public.game_entries (session_id);

do $$
declare t text;
begin
  foreach t in array array['game_sessions','game_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "members all" on public.%I', t);
    execute format(
      'create policy "members all" on public.%I for all to authenticated
         using ((select private.is_member()))
         with check ((select private.is_member()))', t);
    -- Live-Sync zwischen den Handys
    execute format('alter table public.%I replica identity full', t);
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
