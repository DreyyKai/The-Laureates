-- Feed + Yearbook data layer
-- Adds editable yearbook profiles, photo metadata, the chairman role, private
-- storage for yearbook photos, and anonymous superlative nominations.

-- ---------------------------------------------------------------------------
-- Editable profile fields
-- ---------------------------------------------------------------------------
alter table public.members add column if not exists nickname text;
alter table public.members add column if not exists clinical_bio text;

-- Cohort reads are column-restricted: members can see profile fields needed by
-- the feed and directory, but not each other's email or gala pass token.
revoke select on public.members from authenticated;
grant select (
  id,
  matric_no,
  name,
  short_name,
  initials,
  firm,
  specialty,
  role,
  avatar_path,
  nickname,
  clinical_bio,
  created_at
) on public.members to authenticated;

-- Profile photo lives in members.avatar_path; these are the then/now photos.
create table if not exists public.member_photos (
  member_id uuid not null references public.members (id) on delete cascade,
  kind text not null check (kind in ('first_year', 'final_year')),
  storage_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (member_id, kind)
);

drop trigger if exists member_photos_set_updated_at on public.member_photos;
create trigger member_photos_set_updated_at
  before update on public.member_photos
  for each row execute function public.set_updated_at();

alter table public.member_photos enable row level security;

grant select, insert, update, delete on public.member_photos to authenticated;

create policy "member photos read"
  on public.member_photos for select to authenticated
  using (public.is_member());

create policy "member photos insert own"
  on public.member_photos for insert to authenticated
  with check (
    member_id = auth.uid()
    and storage_path like auth.uid()::text || '/%'
  );

create policy "member photos update own"
  on public.member_photos for update to authenticated
  using (member_id = auth.uid())
  with check (
    member_id = auth.uid()
    and storage_path like auth.uid()::text || '/%'
  );

create policy "member photos delete own"
  on public.member_photos for delete to authenticated
  using (member_id = auth.uid());

-- Profile edits are funnelled through this RPC so members cannot modify
-- identity, role, gala, or roster fields.
create or replace function public.update_my_profile(
  p_nickname text,
  p_clinical_bio text,
  p_avatar_path text,
  p_specialty text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_avatar_path is not null
     and btrim(p_avatar_path) <> ''
     and btrim(p_avatar_path) not like auth.uid()::text || '/%' then
    raise exception 'invalid avatar path';
  end if;

  update public.members
  set nickname = left(nullif(btrim(p_nickname), ''), 40),
      clinical_bio = left(nullif(btrim(p_clinical_bio), ''), 600),
      avatar_path = nullif(btrim(p_avatar_path), ''),
      specialty = left(
        coalesce(nullif(btrim(p_specialty), ''), specialty),
        80
      )
  where id = auth.uid();
end;
$$;

revoke all on function public.update_my_profile(text, text, text, text) from public;
grant execute on function public.update_my_profile(text, text, text, text) to authenticated;

-- The header avatar quick-edit updates only the photo.
create or replace function public.set_my_avatar(p_avatar_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_avatar_path is not null
     and btrim(p_avatar_path) <> ''
     and btrim(p_avatar_path) not like auth.uid()::text || '/%' then
    raise exception 'invalid avatar path';
  end if;

  update public.members
  set avatar_path = nullif(btrim(p_avatar_path), '')
  where id = auth.uid();
end;
$$;

revoke all on function public.set_my_avatar(text) from public;
grant execute on function public.set_my_avatar(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Award committee chairman role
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

-- ---------------------------------------------------------------------------
-- Superlative nominations
-- ---------------------------------------------------------------------------
alter table public.superlative_nominees
  add column if not exists created_at timestamptz not null default now();

create policy "superlative categories insert rep"
  on public.superlative_categories for insert to authenticated
  with check (public.is_rep());

create policy "superlative categories update rep"
  on public.superlative_categories for update to authenticated
  using (public.is_rep())
  with check (public.is_rep());

create policy "superlative categories delete rep"
  on public.superlative_categories for delete to authenticated
  using (public.is_rep());

create policy "superlative nominees insert member"
  on public.superlative_nominees for insert to authenticated
  with check (
    public.is_member()
    and coalesce(
      (
        select (value ->> 'nominations_open')::boolean
        from public.app_settings
        where key = 'superlatives'
      ),
      false
    )
  );

create policy "superlative nominees delete rep"
  on public.superlative_nominees for delete to authenticated
  using (public.is_rep());

create policy "app settings manage rep"
  on public.app_settings for all to authenticated
  using (public.is_rep())
  with check (public.is_rep());

-- ---------------------------------------------------------------------------
-- Private storage bucket for profile + first/final year photos
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'yearbook',
  'yearbook',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "yearbook read" on storage.objects;
create policy "yearbook read"
  on storage.objects for select to authenticated
  using (bucket_id = 'yearbook' and public.is_member());

drop policy if exists "yearbook insert own" on storage.objects;
create policy "yearbook insert own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'yearbook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "yearbook update own" on storage.objects;
create policy "yearbook update own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'yearbook'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'yearbook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "yearbook delete own" on storage.objects;
create policy "yearbook delete own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'yearbook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
