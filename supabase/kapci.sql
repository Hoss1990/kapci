-- Kapci : nuancier de formules dans le projet Supabase de Labotech.
-- À exécuter une fois : Supabase > SQL Editor > New query > coller > Run.
-- Toutes les tables sont préfixées « kapci_ » : aucune table de Labotech n'est touchée.

-- 1) Formules ------------------------------------------------------------
create table if not exists public.kapci_colors (
  id            text primary key,
  maker         text not null,
  code          text not null,
  name          text not null default '',
  line          text not null check (line in ('660', '670')),
  years         text not null default '',
  reference_hex text check (reference_hex ~* '^#[0-9a-f]{6}$'),
  recipe        jsonb not null,           -- { "C010": 25.7, ... } en % du poids total
  created_at    timestamptz not null default now()
);
create index if not exists kapci_colors_code_idx on public.kapci_colors (upper(code));

-- 2) Administrateurs du nuancier ----------------------------------------
-- Indépendant des rôles de Labotech : seuls les comptes listés ici peuvent écrire.
create table if not exists public.kapci_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- 3) Sécurité (RLS) ------------------------------------------------------
alter table public.kapci_colors enable row level security;
alter table public.kapci_admins enable row level security;

drop policy if exists "kapci_colors_lecture_publique" on public.kapci_colors;
create policy "kapci_colors_lecture_publique" on public.kapci_colors
  for select using (true);

drop policy if exists "kapci_colors_ecriture_admin" on public.kapci_colors;
create policy "kapci_colors_ecriture_admin" on public.kapci_colors
  for all to authenticated
  using      (exists (select 1 from public.kapci_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.kapci_admins a where a.user_id = (select auth.uid())));

-- Un utilisateur connecté peut seulement voir s'il est lui-même administrateur.
drop policy if exists "kapci_admins_sa_ligne" on public.kapci_admins;
create policy "kapci_admins_sa_ligne" on public.kapci_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 4) Votre compte administrateur -----------------------------------------
-- Remplacez par l'e-mail de votre compte Labotech, puis exécutez.
insert into public.kapci_admins (user_id)
select id from auth.users where email = 'VOTRE_EMAIL@exemple.com'
on conflict do nothing;

-- 5) Formules déjà présentes dans colors.js / recipes.js ------------------
insert into public.kapci_colors (id, maker, code, name, line, years, recipe) values
  ('volkswagen-lb9a-y-l-660', 'VOLKSWAGEN', 'LB9A (Y.L)', 'CANDYWEISS', '660', '1993 - 2010', '{"C010": 98.3253, "C650": 0.099, "C221": 0.2893, "C390": 0.4948, "C230": 0.7917}'::jsonb),
  ('bmw-036-660', 'BMW', '036', 'RIVIERA', '660', '1970 - 1974', '{"C390": 42.8, "C760": 0.7, "C474": 0.8, "C653": 11.0, "C471": 19.0, "C010": 25.7}'::jsonb)
on conflict (id) do nothing;
