-- Threaded replies for Ward Chronicles comments and Yearbook Sign-Out Wall notes.
-- Run in the Supabase SQL editor, or with `supabase db push`.

alter table public.post_comments
  add column if not exists parent_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'post_comments_id_post_unique'
  ) then
    alter table public.post_comments
      add constraint post_comments_id_post_unique unique (id, post_id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'post_comments_parent_same_post_fkey'
  ) then
    alter table public.post_comments
      add constraint post_comments_parent_same_post_fkey
      foreign key (parent_id, post_id)
      references public.post_comments (id, post_id)
      on delete cascade;
  end if;
end $$;

create index if not exists post_comments_parent_id_idx
  on public.post_comments (parent_id)
  where parent_id is not null;

alter table public.signout_notes
  add column if not exists parent_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'signout_notes_id_target_unique'
  ) then
    alter table public.signout_notes
      add constraint signout_notes_id_target_unique unique (id, target_member_id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'signout_notes_parent_same_wall_fkey'
  ) then
    alter table public.signout_notes
      add constraint signout_notes_parent_same_wall_fkey
      foreign key (parent_id, target_member_id)
      references public.signout_notes (id, target_member_id)
      on delete cascade;
  end if;
end $$;

create index if not exists signout_notes_parent_id_idx
  on public.signout_notes (parent_id)
  where parent_id is not null;
