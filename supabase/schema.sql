-- =====================================================================
-- CampusSwap Complete PostgreSQL / Supabase Schema
-- Authoritative, hardened, idempotent schema matching the live app.
-- =====================================================================

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

-- PROFILES
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null default '',
  college_email text unique not null,
  college_name text not null default '',
  student_id text,
  bio text default '',
  interests text[] default '{}',
  role text default 'student' check (role in ('student', 'admin')),
  is_verified boolean default false,
  is_suspended boolean default false,
  avatar_url text,
  created_at timestamptz default now()
);

-- PRODUCTS
create table if not exists public.products (
  id uuid default uuid_generate_v4() primary key,
  seller_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  category text not null,
  description text not null,
  price numeric(10,2) not null default 0,
  original_price numeric(10,2),
  condition text not null check (condition in ('New', 'Like New', 'Good', 'Used')),
  images text[] not null default '{}',
  exchange_available boolean default false,
  preferred_exchange text default '',
  location text not null,
  college_name text not null,
  status text default 'active' check (status in ('active', 'sold', 'exchanged', 'removed')),
  created_at timestamptz default now()
);

-- WISHLISTS
create table if not exists public.wishlists (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid not null constraint wishlists_user_id_fkey references public.profiles(id) on delete cascade,
  product_id uuid not null constraint wishlists_product_id_fkey references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint wishlists_user_product_unique unique (user_id, product_id)
);

create index if not exists idx_wishlists_user_id on public.wishlists(user_id);
create index if not exists idx_wishlists_product_id on public.wishlists(product_id);

-- PURCHASE & EXCHANGE REQUESTS
create table if not exists public.requests (
  id uuid default uuid_generate_v4() primary key,
  product_id uuid not null constraint requests_product_id_fkey references public.products(id) on delete cascade,
  buyer_id uuid not null constraint requests_buyer_id_fkey references public.profiles(id) on delete cascade,
  seller_id uuid not null constraint requests_seller_id_fkey references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('purchase', 'exchange')),
  offered_item text,
  message text default '',
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Rejected', 'Completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requests_buyer_not_seller check (buyer_id <> seller_id)
);

create index if not exists idx_requests_buyer_id on public.requests(buyer_id);
create index if not exists idx_requests_seller_id on public.requests(seller_id);
create index if not exists idx_requests_product_id on public.requests(product_id);

-- CHAT CONVERSATIONS
create table if not exists public.conversations (
  id uuid default uuid_generate_v4() primary key,
  product_id uuid constraint conversations_product_id_fkey references public.products(id) on delete set null,
  participant_one uuid not null constraint conversations_participant_one_fkey references public.profiles(id) on delete cascade,
  participant_two uuid not null constraint conversations_participant_two_fkey references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_distinct_participants check (participant_one <> participant_two)
);

create index if not exists idx_conversations_p1 on public.conversations(participant_one);
create index if not exists idx_conversations_p2 on public.conversations(participant_two);
create index if not exists idx_conversations_product_id on public.conversations(product_id);

-- CHAT MESSAGES (Supabase Realtime)
create table if not exists public.messages (
  id uuid default uuid_generate_v4() primary key,
  conversation_id uuid not null constraint messages_conversation_id_fkey references public.conversations(id) on delete cascade,
  sender_id uuid not null constraint messages_sender_id_fkey references public.profiles(id) on delete cascade,
  content text not null check (length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_id on public.messages(conversation_id, created_at);
create index if not exists idx_messages_sender_id on public.messages(sender_id);

-- PRODUCT REPORTS (Admin Moderation)
create table if not exists public.reports (
  id uuid default uuid_generate_v4() primary key,
  product_id uuid not null constraint reports_product_id_fkey references public.products(id) on delete cascade,
  reporter_id uuid constraint reports_reporter_id_fkey references public.profiles(id) on delete set null,
  reason text not null check (length(trim(reason)) > 0),
  details text default '',
  status text not null default 'Pending' check (status in ('Pending', 'Resolved', 'Dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_product_id on public.reports(product_id);
create index if not exists idx_reports_status on public.reports(status);

-- ---------------------------------------------------------------------
-- 2. COMPATIBILITY COLUMN GUARDS
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists full_name text default '';
alter table public.profiles add column if not exists college_email text;
alter table public.profiles add column if not exists college_name text default '';
alter table public.profiles add column if not exists student_id text;
alter table public.profiles add column if not exists bio text default '';
alter table public.profiles add column if not exists interests text[] default '{}';
alter table public.profiles add column if not exists role text default 'student';
alter table public.profiles add column if not exists is_verified boolean default false;
alter table public.profiles add column if not exists is_suspended boolean default false;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists created_at timestamptz default now();
alter table public.profiles alter column college_name set default '';

alter table public.products add column if not exists status text default 'active';

-- ---------------------------------------------------------------------
-- 3. ADMIN AUTHORIZATION HELPER & PUBLIC SELLER VIEW
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and coalesce(p.is_suspended, false) = false
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace view public.public_profiles
with (security_barrier = true, security_invoker = false) as
select
  id,
  full_name,
  college_name,
  avatar_url,
  is_verified
from public.profiles
where coalesce(is_suspended, false) = false;

revoke all on public.public_profiles from public, anon;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------
-- 4. TRIGGERS & FUNCTIONS
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    college_email,
    college_name,
    student_id,
    role,
    is_verified
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1), 'Student'),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'college_name', ''),
    nullif(new.raw_user_meta_data->>'student_id', ''),
    'student',
    (new.email_confirmed_at is not null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (
  id,
  full_name,
  college_email,
  college_name,
  student_id,
  role,
  is_verified
)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(u.email, ''), '@', 1), 'Student'),
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'college_name', ''),
  nullif(u.raw_user_meta_data->>'student_id', ''),
  'student',
  (u.email_confirmed_at is not null)
from auth.users u
on conflict (id) do nothing;

create or replace function public.protect_profile_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if tg_op = 'INSERT' then
      if coalesce(new.role, 'student') <> 'student'
         or coalesce(new.is_verified, false) <> false
         or coalesce(new.is_suspended, false) <> false then
        raise exception 'Cannot set privileged profile fields on insert';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.id is distinct from old.id then
        raise exception 'Cannot change profile id';
      end if;
      if new.college_email is distinct from old.college_email then
        raise exception 'Cannot change college_email directly';
      end if;
      if new.role is distinct from old.role then
        raise exception 'Only administrators can change role';
      end if;
      if new.is_verified is distinct from old.is_verified then
        raise exception 'Only administrators can change verification status';
      end if;
      if new.is_suspended is distinct from old.is_suspended then
        raise exception 'Only administrators can change suspension status';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive_fields on public.profiles;
create trigger trg_protect_profile_sensitive_fields
  before insert or update on public.profiles
  for each row execute procedure public.protect_profile_sensitive_fields();

create or replace function public.protect_request_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();

  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.product_id is distinct from old.product_id
     or new.buyer_id is distinct from old.buyer_id
     or new.seller_id is distinct from old.seller_id
     or new.request_type is distinct from old.request_type
     or new.offered_item is distinct from old.offered_item
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
    raise exception 'Protected request fields cannot be modified';
  end if;

  if new.status is distinct from old.status then
    if old.status = 'Pending' and new.status in ('Accepted', 'Rejected') then
      if auth.uid() <> old.seller_id then
        raise exception 'Only the seller can accept or reject a request';
      end if;
    elsif old.status = 'Accepted' and new.status = 'Completed' then
      if auth.uid() not in (old.seller_id, old.buyer_id) then
        raise exception 'Only request participants can mark an accepted request as completed';
      end if;
    else
      raise exception 'Invalid request status transition from % to %', old.status, new.status;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_request_fields on public.requests;
create trigger trg_protect_request_fields
  before update on public.requests
  for each row execute procedure public.protect_request_fields();

create or replace function public.protect_report_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.product_id is distinct from old.product_id
     or new.reporter_id is distinct from old.reporter_id
     or new.reason is distinct from old.reason
     or new.details is distinct from old.details
     or new.created_at is distinct from old.created_at then
    raise exception 'Only report status can be updated';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_report_fields on public.reports;
create trigger trg_protect_report_fields
  before update on public.reports
  for each row execute procedure public.protect_report_fields();

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.requests enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

grant usage on schema public to anon, authenticated;

revoke all on public.profiles, public.wishlists, public.requests, public.conversations, public.messages, public.reports from public, anon;

grant select on public.products to anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, delete on public.wishlists to authenticated;
grant select, insert, update on public.requests to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant select, insert, update on public.reports to authenticated;

-- ---------------------------------------------------------------------
-- 6. RLS POLICIES
-- ---------------------------------------------------------------------

-- PROFILES
drop policy if exists "Students can update own profile" on public.profiles;
drop policy if exists "Students can view own profile" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;
drop policy if exists "Admins can update profiles" on public.profiles;

create policy "Students can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (
    auth.uid() = id
    and coalesce(role, 'student') = 'student'
    and coalesce(is_verified, false) = false
    and coalesce(is_suspended, false) = false
  );

create policy "Students can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Admins can update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS
drop policy if exists "Students can add their own products" on public.products;
drop policy if exists "Students can delete their own products" on public.products;
drop policy if exists "Students can update their own products" on public.products;
drop policy if exists "Students can view available products" on public.products;
drop policy if exists "Products are publicly viewable" on public.products;
drop policy if exists "Authenticated students can insert products" on public.products;
drop policy if exists "Sellers can update own products" on public.products;
drop policy if exists "Admins can moderate products" on public.products;

create policy "Students can view available products"
  on public.products for select
  using (status != 'removed' or auth.uid() = seller_id or public.is_admin());

create policy "Students can add their own products"
  on public.products for insert to authenticated
  with check (
    auth.uid() = seller_id
    and coalesce(status, 'active') = 'active'
  );

create policy "Students can update their own products"
  on public.products for update to authenticated
  using (auth.uid() = seller_id)
  with check (auth.uid() = seller_id);

create policy "Students can delete their own products"
  on public.products for delete to authenticated
  using (auth.uid() = seller_id or public.is_admin());

create policy "Admins can moderate products"
  on public.products for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- WISHLISTS
drop policy if exists "Users manage own wishlist" on public.wishlists;
drop policy if exists "Users view own wishlist" on public.wishlists;
drop policy if exists "Users add to own wishlist" on public.wishlists;
drop policy if exists "Users remove from own wishlist" on public.wishlists;

create policy "Users view own wishlist"
  on public.wishlists for select to authenticated
  using (auth.uid() = user_id);

create policy "Users add to own wishlist"
  on public.wishlists for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.status <> 'removed'
    )
  );

create policy "Users remove from own wishlist"
  on public.wishlists for delete to authenticated
  using (auth.uid() = user_id);

-- REQUESTS
drop policy if exists "Participants can view requests" on public.requests;
drop policy if exists "Buyers can create requests" on public.requests;
drop policy if exists "Sellers can update request status" on public.requests;
drop policy if exists "Participants can update request status" on public.requests;
drop policy if exists "Sellers accept/reject or participants complete" on public.requests;

create policy "Participants can view requests"
  on public.requests for select to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "Buyers can create requests"
  on public.requests for insert to authenticated
  with check (
    auth.uid() = buyer_id
    and buyer_id <> seller_id
    and status = 'Pending'
    and exists (
      select 1 from public.products p
      where p.id = product_id
        and p.seller_id = seller_id
        and p.status = 'active'
    )
  );

create policy "Sellers accept/reject or participants complete"
  on public.requests for update to authenticated
  using (
    (auth.uid() = seller_id and status in ('Pending', 'Accepted'))
    or (auth.uid() = buyer_id and status = 'Accepted')
  )
  with check (
    (auth.uid() = seller_id and status in ('Accepted', 'Rejected', 'Completed'))
    or (auth.uid() = buyer_id and status = 'Completed')
  );

-- CONVERSATIONS
drop policy if exists "Participants can view conversations" on public.conversations;
drop policy if exists "Participants can create conversations" on public.conversations;

create policy "Participants can view conversations"
  on public.conversations for select to authenticated
  using (auth.uid() = participant_one or auth.uid() = participant_two);

create policy "Participants can create conversations"
  on public.conversations for insert to authenticated
  with check (
    (auth.uid() = participant_one or auth.uid() = participant_two)
    and participant_one <> participant_two
    and (
      product_id is null
      or exists (
        select 1 from public.products p
        where p.id = product_id
          and p.status <> 'removed'
          and (p.seller_id = participant_one or p.seller_id = participant_two)
      )
    )
  );

-- MESSAGES
drop policy if exists "Participants can view messages" on public.messages;
drop policy if exists "Participants can send messages" on public.messages;

create policy "Participants can view messages"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  );

create policy "Participants can send messages"
  on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  );

-- REPORTS
drop policy if exists "Authenticated users can create reports" on public.reports;
drop policy if exists "Reporters and admins can view reports" on public.reports;
drop policy if exists "Admins can update reports" on public.reports;

create policy "Authenticated users can create reports"
  on public.reports for insert to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'Pending'
    and exists (
      select 1 from public.products p
      where p.id = product_id
    )
  );

create policy "Reporters and admins can view reports"
  on public.reports for select to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

create policy "Admins can update reports"
  on public.reports for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 7. STORAGE BUCKET & POLICIES (product-images)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read access for product images" on storage.objects;
drop policy if exists "Authenticated users can upload product images" on storage.objects;
drop policy if exists "Users can delete own product images" on storage.objects;

create policy "Public read access for product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Authenticated users can upload product images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own product images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ---------------------------------------------------------------------
-- 8. REALTIME PUBLICATION FOR MESSAGES
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then
  null;
end $$;
