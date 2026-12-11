-- FYB Superlatives: enforce one nomination per member per category, add
-- authorised open/close voting session controls, and expose anonymous tallies.
-- Run in the Supabase SQL editor, or with `supabase db push`.

-- ---------------------------------------------------------------------------
-- 1. Track individual nominations (1 per member per category)
-- ---------------------------------------------------------------------------
create table if not exists public.superlative_nominations (
  nominator_id uuid not null default auth.uid()
    references public.members (id) on delete cascade,
  category_id uuid not null
    references public.superlative_categories (id) on delete cascade,
  nominee_id uuid not null
    references public.superlative_nominees (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (nominator_id, category_id)
);

create index if not exists superlative_nominations_nominee_idx
  on public.superlative_nominations (nominee_id);

alter table public.superlative_nominations enable row level security;

grant select on public.superlative_nominations to authenticated;

drop policy if exists "superlative nominations read own" on public.superlative_nominations;
create policy "superlative nominations read own"
  on public.superlative_nominations for select to authenticated
  using (nominator_id = auth.uid());

-- Prevent direct inserts on superlative_nominees so callers must go through
-- public.nominate_superlative(), which enforces 1 nomination per category.
drop policy if exists "superlative nominees insert member" on public.superlative_nominees;

create or replace function public.nominate_superlative(
  p_category_id uuid,
  p_member_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_open boolean;
  v_nominee_id uuid;
begin
  if v_uid is null or not public.is_member() then
    raise exception 'Only verified class members can nominate.';
  end if;

  select coalesce((value ->> 'nominations_open')::boolean, false)
  into v_open
  from public.app_settings
  where key = 'superlatives';

  if not coalesce(v_open, false) then
    raise exception 'Nominations are currently closed.';
  end if;

  if not exists (
    select 1 from public.superlative_categories where id = p_category_id
  ) then
    raise exception 'Award category was not found.';
  end if;

  if not exists (
    select 1 from public.members where id = p_member_id
  ) then
    raise exception 'Selected classmate was not found.';
  end if;

  if exists (
    select 1
    from public.superlative_nominations
    where nominator_id = v_uid
      and category_id = p_category_id
  ) then
    raise exception 'You can only nominate one classmate per category.';
  end if;

  insert into public.superlative_nominees (category_id, member_id)
  values (p_category_id, p_member_id)
  on conflict (category_id, member_id) do nothing;

  select id
  into v_nominee_id
  from public.superlative_nominees
  where category_id = p_category_id
    and member_id = p_member_id;

  insert into public.superlative_nominations (nominator_id, category_id, nominee_id)
  values (v_uid, p_category_id, v_nominee_id);

  return v_nominee_id;
end;
$$;

revoke all on function public.nominate_superlative(uuid, uuid) from public;
grant execute on function public.nominate_superlative(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Superlatives phase flags (nominations_open, voting_open, results_published)
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value)
values (
  'superlatives',
  '{"nominations_open": false, "voting_open": false, "results_published": false}'::jsonb
)
on conflict (key) do update
  set value = jsonb_build_object(
    'nominations_open', coalesce((app_settings.value ->> 'nominations_open')::boolean, false),
    'voting_open', coalesce((app_settings.value ->> 'voting_open')::boolean, false),
    'results_published', coalesce((app_settings.value ->> 'results_published')::boolean, false)
  );

-- ---------------------------------------------------------------------------
-- 3. Voting RLS + anonymous tally aggregation
-- ---------------------------------------------------------------------------
grant select, insert on public.superlative_votes to authenticated;

drop policy if exists "superlative votes insert own" on public.superlative_votes;
create policy "superlative votes insert own"
  on public.superlative_votes for insert to authenticated
  with check (
    voter_id = auth.uid()
    and public.is_member()
    and coalesce(
      (
        select (value ->> 'voting_open')::boolean
        from public.app_settings
        where key = 'superlatives'
      ),
      false
    )
    and exists (
      select 1
      from public.superlative_nominees sn
      where sn.id = nominee_id
        and sn.category_id = category_id
    )
  );

create or replace function public.get_superlative_tallies()
returns table (
  category_id uuid,
  nominee_id uuid,
  vote_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select sv.category_id, sv.nominee_id, count(*)::bigint as vote_count
  from public.superlative_votes sv
  where public.can_manage_superlatives()
     or (
       public.is_member()
       and coalesce(
         (
           select (value ->> 'results_published')::boolean
           from public.app_settings
           where key = 'superlatives'
         ),
         false
       )
     )
  group by sv.category_id, sv.nominee_id;
$$;

revoke all on function public.get_superlative_tallies() from public;
grant execute on function public.get_superlative_tallies() to authenticated;
