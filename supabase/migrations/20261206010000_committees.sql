-- Committees and chairpersons.
-- Each committee chair can oversee their committee's features. FYB Superlatives
-- belongs to the Awards committee; the class rep keeps overall access.

create table if not exists public.committees (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.committee_members (
  member_id uuid not null references public.members (id) on delete cascade,
  committee_id uuid not null references public.committees (id) on delete cascade,
  is_chair boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (member_id, committee_id)
);

create index if not exists committee_members_committee_idx
  on public.committee_members (committee_id);

-- ---------------------------------------------------------------------------
-- Helpers (defined before any policy that references them)
-- ---------------------------------------------------------------------------
create or replace function public.is_rep()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.members
    where id = auth.uid() and role = 'rep'
  );
$$;

revoke all on function public.is_rep() from public;
grant execute on function public.is_rep() to authenticated;

create or replace function public.is_committee_chair(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.committee_members cm
    join public.committees c on c.id = cm.committee_id
    where cm.member_id = auth.uid()
      and cm.is_chair
      and c.slug = p_slug
  );
$$;

revoke all on function public.is_committee_chair(text) from public;
grant execute on function public.is_committee_chair(text) to authenticated;

create or replace function public.can_manage_superlatives()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_rep() or public.is_committee_chair('awards');
$$;

revoke all on function public.can_manage_superlatives() from public;
grant execute on function public.can_manage_superlatives() to authenticated;

-- ---------------------------------------------------------------------------
-- Committee tables: members can read; the class rep manages assignments
-- ---------------------------------------------------------------------------
alter table public.committees enable row level security;
alter table public.committee_members enable row level security;

grant select, insert, update, delete on public.committees to authenticated;
grant select, insert, update, delete on public.committee_members to authenticated;

drop policy if exists "committees read" on public.committees;
create policy "committees read"
  on public.committees for select to authenticated
  using (public.is_member());

drop policy if exists "committees manage rep" on public.committees;
create policy "committees manage rep"
  on public.committees for all to authenticated
  using (public.is_rep())
  with check (public.is_rep());

drop policy if exists "committee members read" on public.committee_members;
create policy "committee members read"
  on public.committee_members for select to authenticated
  using (public.is_member());

drop policy if exists "committee members manage rep" on public.committee_members;
create policy "committee members manage rep"
  on public.committee_members for all to authenticated
  using (public.is_rep())
  with check (public.is_rep());

-- ---------------------------------------------------------------------------
-- Superlatives: rep + Awards committee chair
-- ---------------------------------------------------------------------------
drop policy if exists "superlative categories insert rep" on public.superlative_categories;
drop policy if exists "superlative categories update rep" on public.superlative_categories;
drop policy if exists "superlative categories delete rep" on public.superlative_categories;
drop policy if exists "superlative nominees delete rep" on public.superlative_nominees;
drop policy if exists "app settings manage rep" on public.app_settings;

drop policy if exists "superlative categories manage" on public.superlative_categories;
create policy "superlative categories manage"
  on public.superlative_categories for all to authenticated
  using (public.can_manage_superlatives())
  with check (public.can_manage_superlatives());

drop policy if exists "superlative nominees delete managers" on public.superlative_nominees;
create policy "superlative nominees delete managers"
  on public.superlative_nominees for delete to authenticated
  using (public.can_manage_superlatives());

drop policy if exists "app settings manage managers" on public.app_settings;
create policy "app settings manage managers"
  on public.app_settings for all to authenticated
  using (public.can_manage_superlatives())
  with check (public.can_manage_superlatives());

-- ---------------------------------------------------------------------------
-- Seed committees
-- ---------------------------------------------------------------------------
insert into public.committees (slug, name, sort_order)
values
  ('media', 'Media & Publicity', 1),
  ('transport', 'Transport', 2),
  ('awards', 'Awards', 3),
  ('dinner', 'Dinner', 4),
  ('finance', 'Finance', 5),
  ('outfit', 'Outfit', 6)
on conflict (slug) do update
  set name = excluded.name,
      sort_order = excluded.sort_order;

-- Chairpersons (only rows for members who have activated an account).
insert into public.committee_members (member_id, committee_id, is_chair)
select m.id, c.id, true
from (
  values
    ('CLS/19/MBB/00552', 'media'),      -- Gbenga Yanmida
    ('CLS/19/MBB/00499', 'transport'),  -- Olajide Oke Samuel
    ('CLS/19/MBB/00478', 'awards'),     -- Bara'atu Mohammed Abdul
    ('CLS/19/MBB/00504', 'dinner'),     -- Taofiqah Oyeniyi Gbemisola
    ('CLS/19/MBB/00513', 'finance'),    -- Said Said Aminu
    ('CLS/19/MBB/00538', 'outfit')      -- Godwin Tolly
) as v(matric_no, slug)
join public.members m on m.matric_no = v.matric_no
join public.committees c on c.slug = v.slug
on conflict (member_id, committee_id) do update
  set is_chair = true;
