-- Histamin-Tagebuch: gegessene Mahlzeiten mit Bewertung, Reaktion und Fotos.
-- Die Lebensmittel-Liste zum Prüfen steckt in der App (js/modules/histamin/foods.js),
-- dafür braucht es keine Tabelle. Fotos hängen wie Tickets in public.documents.

create table if not exists public.meals (
  id           uuid primary key default gen_random_uuid(),
  eaten_at     timestamptz not null default now(),
  person       text,                                   -- für wen, z. B. "Fabienne"
  meal_type    text check (meal_type in ('breakfast','lunch','dinner','snack','drink')),
  title        text not null,                          -- "Pad Thai ohne Fischsauce"
  ingredients  text,
  leftover     boolean not null default false,         -- aufgewärmt / vom Vortag
  score        smallint check (score between 0 and 3), -- Bewertung beim Speichern (0 gut … 3 meiden)
  reaction     smallint check (reaction between 0 and 3), -- null = noch offen, 0 keine … 3 stark
  symptoms     text,
  notes        text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists meals_eaten_at_idx on public.meals (eaten_at desc);

alter table public.meals enable row level security;
drop policy if exists "members all" on public.meals;
create policy "members all" on public.meals for all to authenticated
  using ((select private.is_member()))
  with check ((select private.is_member()));

-- Fotos zur Mahlzeit
alter table public.documents add column if not exists meal_id uuid references public.meals(id) on delete cascade;
create index if not exists documents_meal_idx on public.documents (meal_id);
alter table public.documents drop constraint if exists documents_one_parent;
alter table public.documents add constraint documents_one_parent
  check (num_nonnulls(transport_id, stay_id, travel_doc_id, meal_id) = 1);
