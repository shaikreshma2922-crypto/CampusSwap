-- =====================================================================
-- CampusSwap Delta Migration Script (Idempotent)
-- Contains ONLY missing/corrected security, trigger, and policy fixes
-- compatible with the existing live Supabase schema and data.
-- =====================================================================

-- 1. Ensure safe defaults on profiles privilege/verification columns
alter table public.profiles alter column role set default 'student';
alter table public.profiles alter column is_verified set default false;
alter table public.profiles alter column is_suspended set default false;

-- 2. Ensure safe, non-recursive admin check helper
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

-- 3. Fix profile privacy & least-privilege grants
revoke all on public.profiles from public, anon;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
drop policy if exists "Students can view own profile" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Students can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

-- Secure profiles INSERT policy: students can only insert own row with default student/unverified/active values
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Students can insert own profile" on public.profiles;

create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (
    auth.uid() = id
    and role = 'student'
    and is_verified = false
    and is_suspended = false
  );

-- Preserve student self-update and legitimate admin update policies
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Students can update own profile" on public.profiles;
drop policy if exists "Admins can update profiles" on public.profiles;

create policy "Students can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Admins can update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Ensure public_profiles view permissions remain locked to authenticated only
revoke all on public.public_profiles from public, anon;
grant select on public.public_profiles to authenticated;

-- 4. Keep profile protection trigger compatible with signup trigger & admin updates
create or replace function public.protect_profile_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow SQL Editor, service_role, and auth.users signup trigger (auth.uid() is null)
  if auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.id is distinct from auth.uid()
         or new.role is distinct from 'student'
         or new.is_verified is distinct from false
         or new.is_suspended is distinct from false then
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

-- 5. Harden handle_new_user() signup trigger: always role = 'student', is_verified = false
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
    is_verified,
    is_suspended
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1), 'Student'),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'college_name', ''),
    nullif(new.raw_user_meta_data->>'student_id', ''),
    'student',
    false,
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill any existing auth.users rows still missing from public.profiles (default unverified)
insert into public.profiles (
  id,
  full_name,
  college_email,
  college_name,
  student_id,
  role,
  is_verified,
  is_suspended
)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(u.email, ''), '@', 1), 'Student'),
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'college_name', ''),
  nullif(u.raw_user_meta_data->>'student_id', ''),
  'student',
  false,
  false
from auth.users u
on conflict (id) do nothing;

-- 6. Tighten conversations INSERT policy so product_id requires seller_id as a participant
drop policy if exists "Participants can create conversations" on public.conversations;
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

-- 7. Ensure Realtime publication includes public.messages (no-op if already added)
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then
  null;
end $$;
