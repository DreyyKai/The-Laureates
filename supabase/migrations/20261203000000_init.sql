-- The Laureates — initial schema
-- Run in the Supabase SQL editor, or with `supabase db push`.
-- Intentionally contains no seed/demo rows.

-- ---------------------------------------------------------------------------
-- Approved cohort roster
-- Populate this with real records only. Emails must be lowercase and matric
-- numbers uppercase, e.g.:
--   insert into public.roster (matric_no, email, full_name)
--   values ('MED/20/001', 'member@example.com', 'Member Name');
-- ---------------------------------------------------------------------------
create table public.roster (
  matric_no text primary key,
  email text not null,
  full_name text not null,
  claimed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint roster_matric_uppercase check (matric_no = upper(matric_no)),
  constraint roster_email_lowercase check (email = lower(email))
);

create unique index roster_email_unique on public.roster (lower(email));
create unique index roster_claimed_by_unique
  on public.roster (claimed_by)
  where claimed_by is not null;

-- ---------------------------------------------------------------------------
-- Member profiles (one row per auth user)
-- ---------------------------------------------------------------------------
create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  matric_no text not null unique
    references public.roster (matric_no) on update cascade,
  email text not null,
  name text not null,
  short_name text not null,
  initials text not null,
  firm text not null default 'Bayero University Kano • Class of ''26',
  specialty text not null default 'Internal Medicine',
  role text not null default 'member' check (role in ('member', 'rep')),
  gala_table text,
  gala_token text unique,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint members_matric_uppercase check (matric_no = upper(matric_no)),
  constraint members_email_lowercase check (email = lower(email))
);

create unique index members_email_unique on public.members (lower(email));

-- ---------------------------------------------------------------------------
-- Ward Chronicles
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.members (id) on delete cascade,
  rotation_badge text not null,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index posts_created_at_idx on public.posts (created_at desc);

create table public.post_reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  kind text not null check (kind in ('heart', 'laugh')),
  created_at timestamptz not null default now(),
  primary key (post_id, member_id, kind)
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.members (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index post_comments_post_id_idx on public.post_comments (post_id);

-- ---------------------------------------------------------------------------
-- Study vault
-- ---------------------------------------------------------------------------
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  rotation text not null
    check (rotation in ('Surgery', 'Medicine', 'O&G', 'Pediatrics', 'Community Med')),
  uploader_id uuid references public.members (id) on delete set null,
  file_type text not null check (file_type in ('PDF', 'MD')),
  file_path text,
  file_size text,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table public.resource_upvotes (
  resource_id uuid not null references public.resources (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, member_id)
);

-- ---------------------------------------------------------------------------
-- Hub: milestones and clinical postings
-- ---------------------------------------------------------------------------
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  target_at timestamptz not null,
  venue text not null default '',
  sort_order integer not null default 0
);

create table public.postings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null default '',
  block text not null default '',
  sort_order integer not null default 0
);

create table public.posting_signoffs (
  member_id uuid not null references public.members (id) on delete cascade,
  posting_id uuid not null references public.postings (id) on delete cascade,
  status text not null default 'upcoming'
    check (status in ('signed_off', 'in_progress', 'upcoming')),
  updated_at timestamptz not null default now(),
  primary key (member_id, posting_id)
);

-- ---------------------------------------------------------------------------
-- Clearance, payments, and merch
-- ---------------------------------------------------------------------------
create table public.clearance_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  description text not null default '',
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  sort_order integer not null default 0
);

create table public.member_clearance (
  member_id uuid not null references public.members (id) on delete cascade,
  item_id uuid not null references public.clearance_items (id) on delete cascade,
  status text not null default 'pending' check (status in ('paid', 'pending')),
  paid_at timestamptz,
  receipt_ref text,
  primary key (member_id, item_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  provider text not null default 'paystack',
  provider_reference text not null unique,
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table public.merch_preferences (
  member_id uuid primary key references public.members (id) on delete cascade,
  top_size text not null default 'M'
    check (top_size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  trouser_size text not null default 'M'
    check (trouser_size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  embroidery_text text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Yearbook
-- ---------------------------------------------------------------------------
create table public.superlative_categories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  prompt text not null default '',
  sort_order integer not null default 0
);

create table public.superlative_nominees (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null
    references public.superlative_categories (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  unique (category_id, member_id)
);

create table public.superlative_votes (
  voter_id uuid not null references public.members (id) on delete cascade,
  category_id uuid not null
    references public.superlative_categories (id) on delete cascade,
  nominee_id uuid not null
    references public.superlative_nominees (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (voter_id, category_id)
);

create index superlative_nominees_category_idx
  on public.superlative_nominees (category_id);

create table public.signout_notes (
  id uuid primary key default gen_random_uuid(),
  target_member_id uuid not null references public.members (id) on delete cascade,
  author_id uuid not null references public.members (id) on delete cascade,
  note text not null check (char_length(btrim(note)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index signout_notes_target_idx on public.signout_notes (target_member_id);

-- ---------------------------------------------------------------------------
-- App-wide settings (e.g. ballots locked)
-- ---------------------------------------------------------------------------
create table public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger members_set_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

create trigger merch_set_updated_at
  before update on public.merch_preferences
  for each row execute function public.set_updated_at();

create trigger posting_signoffs_set_updated_at
  before update on public.posting_signoffs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

-- True only for authenticated users with a roster-backed member profile.
-- SECURITY DEFINER lets the check read public.members without recursive RLS.
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.members where id = auth.uid()
  );
$$;

revoke all on function public.is_member() from public;
grant execute on function public.is_member() to authenticated;

-- Roster: no client policies. Only the service role (auth API routes) reads it.
alter table public.roster enable row level security;

alter table public.members enable row level security;

create policy "members read cohort profiles"
  on public.members for select to authenticated using (public.is_member());

-- No client-side insert/update policies: profiles are written by the service
-- role during activation, so a stray auth user cannot forge a member row.

alter table public.posts enable row level security;

create policy "posts read" on public.posts
  for select to authenticated using (public.is_member());

create policy "posts insert own" on public.posts
  for insert to authenticated with check (author_id = auth.uid());

create policy "posts update own" on public.posts
  for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy "posts delete own" on public.posts
  for delete to authenticated using (author_id = auth.uid());

alter table public.post_reactions enable row level security;

create policy "reactions read" on public.post_reactions
  for select to authenticated using (public.is_member());

create policy "reactions insert own" on public.post_reactions
  for insert to authenticated with check (member_id = auth.uid());

create policy "reactions delete own" on public.post_reactions
  for delete to authenticated using (member_id = auth.uid());

alter table public.post_comments enable row level security;

create policy "comments read" on public.post_comments
  for select to authenticated using (public.is_member());

create policy "comments insert own" on public.post_comments
  for insert to authenticated with check (author_id = auth.uid());

create policy "comments delete own" on public.post_comments
  for delete to authenticated using (author_id = auth.uid());

alter table public.resources enable row level security;

create policy "resources read" on public.resources
  for select to authenticated using (public.is_member());

create policy "resources insert own" on public.resources
  for insert to authenticated with check (uploader_id = auth.uid());

create policy "resources update own" on public.resources
  for update to authenticated
  using (uploader_id = auth.uid())
  with check (uploader_id = auth.uid());

create policy "resources delete own" on public.resources
  for delete to authenticated using (uploader_id = auth.uid());

alter table public.resource_upvotes enable row level security;

create policy "upvotes read" on public.resource_upvotes
  for select to authenticated using (public.is_member());

create policy "upvotes insert own" on public.resource_upvotes
  for insert to authenticated with check (member_id = auth.uid());

create policy "upvotes delete own" on public.resource_upvotes
  for delete to authenticated using (member_id = auth.uid());

alter table public.milestones enable row level security;

create policy "milestones read" on public.milestones
  for select to authenticated using (public.is_member());

alter table public.postings enable row level security;

create policy "postings read" on public.postings
  for select to authenticated using (public.is_member());

alter table public.posting_signoffs enable row level security;

create policy "signoffs read own" on public.posting_signoffs
  for select to authenticated using (member_id = auth.uid());

create policy "signoffs insert own" on public.posting_signoffs
  for insert to authenticated with check (member_id = auth.uid());

create policy "signoffs update own" on public.posting_signoffs
  for update to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid());

alter table public.clearance_items enable row level security;

create policy "clearance items read" on public.clearance_items
  for select to authenticated using (public.is_member());

alter table public.member_clearance enable row level security;

create policy "member clearance read own" on public.member_clearance
  for select to authenticated using (member_id = auth.uid());

alter table public.payments enable row level security;

create policy "payments read own" on public.payments
  for select to authenticated using (member_id = auth.uid());

alter table public.merch_preferences enable row level security;

create policy "merch read own" on public.merch_preferences
  for select to authenticated using (member_id = auth.uid());

create policy "merch insert own" on public.merch_preferences
  for insert to authenticated with check (member_id = auth.uid());

create policy "merch update own" on public.merch_preferences
  for update to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid());

alter table public.superlative_categories enable row level security;

create policy "superlative categories read" on public.superlative_categories
  for select to authenticated using (public.is_member());

alter table public.superlative_nominees enable row level security;

create policy "superlative nominees read" on public.superlative_nominees
  for select to authenticated using (public.is_member());

alter table public.superlative_votes enable row level security;

create policy "superlative votes read own" on public.superlative_votes
  for select to authenticated using (voter_id = auth.uid());

create policy "superlative votes insert own" on public.superlative_votes
  for insert to authenticated
  with check (
    voter_id = auth.uid()
    and not coalesce(
      (
        select (value ->> 'locked')::boolean
        from public.app_settings
        where key = 'ballots'
      ),
      false
    )
  );

alter table public.signout_notes enable row level security;

create policy "signout notes read" on public.signout_notes
  for select to authenticated using (public.is_member());

create policy "signout notes insert own" on public.signout_notes
  for insert to authenticated with check (author_id = auth.uid());

create policy "signout notes delete own" on public.signout_notes
  for delete to authenticated using (author_id = auth.uid());

alter table public.app_settings enable row level security;

create policy "app settings read" on public.app_settings
  for select to authenticated using (public.is_member());
