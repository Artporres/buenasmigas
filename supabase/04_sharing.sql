-- ============================================================
-- Buenas Migas — several families, invitations, private photos
-- Run AFTER 03_add_foods.sql, in the Supabase SQL editor.
-- Safe to re-run.
--
-- What changes here:
--   * a sign-up no longer walks into the one family that existed;
--     it lands with no family and chooses one in the app
--   * invitations are tied to an email address, so a code typed
--     by the wrong person opens nothing
--   * the photo bucket stops being public and is read through
--     signed URLs, one family folder at a time
-- ============================================================

-- ------------------------------------------------------------
-- 1. New columns
-- ------------------------------------------------------------

-- Who created the family: the only privilege in the app. They can remove
-- members and delete the family; everything else, every member can do.
alter table families add column if not exists owner_id uuid
  references profiles(id) on delete set null;

-- When this person accepted the privacy notice, and which version of it.
alter table profiles add column if not exists privacy_accepted_at timestamptz;
alter table profiles add column if not exists privacy_version text;

-- The family that already exists keeps its first member as owner.
update families f
  set owner_id = (select p.id from profiles p
                   where p.family_id = f.id order by p.created_at limit 1)
  where f.owner_id is null;

-- ------------------------------------------------------------
-- 2. Invitations
--
-- An invitation is a (family, email, code) triple. The code alone is
-- worth nothing: accept_invitation refuses unless the signed-in address
-- matches the one invited, so a mistyped or forwarded code cannot drop
-- somebody into a stranger's family.
-- ------------------------------------------------------------

create table if not exists invitations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  email text not null,
  code text not null unique,
  invited_by uuid references profiles(id) on delete set null,
  status text not null default 'pending',   -- pending | accepted | revoked
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- one live invitation per address and family
create unique index if not exists invitations_one_pending
  on invitations (family_id, lower(email)) where status = 'pending';
create index if not exists invitations_pending_email
  on invitations (lower(email)) where status = 'pending';

-- Failed attempts, so nobody can sit there trying codes.
create table if not exists invitation_attempts (
  id bigserial primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists invitation_attempts_idx
  on invitation_attempts (user_id, at desc);

-- ------------------------------------------------------------
-- 3. Helpers
-- ------------------------------------------------------------

-- The signed-in address, read from auth rather than from the token, so it
-- cannot be spoofed by a hand-made JWT claim.
create or replace function public.my_email()
returns text
language sql
stable
security definer
set search_path = public
as $$ select lower(email) from auth.users where id = auth.uid() $$;

grant execute on function public.my_email() to authenticated;

-- How many people are in a family, and the ceiling. Six is two parents and
-- four grandparents; past that this stops being one family's diary.
create or replace function public.family_member_limit()
returns int language sql immutable as $$ select 6 $$;

create or replace function public.family_member_count(p_family uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$ select count(*)::int from profiles where family_id = p_family $$;

grant execute on function public.family_member_limit() to authenticated;
grant execute on function public.family_member_count(uuid) to authenticated;

-- Eight characters, no vowels and no letter that can be read as a digit,
-- so a code dictated over the phone survives the trip.
create or replace function public.gen_invite_code()
returns text
language sql
volatile
as $$
  select string_agg(
    substr('23456789BCDFGHJKLMNPQRSTVWXYZ', (floor(random() * 29) + 1)::int, 1), '')
  from generate_series(1, 8)
$$;

-- The old global lock: there is no single family any more.
drop function if exists public.family_is_full();

-- ------------------------------------------------------------
-- 4. Sign-in: a profile, and nothing else
--
-- ensure_profile used to create the family, the baby and the catalogue on
-- the first ever run. Now it only guarantees the profile row; a profile
-- with no family is what sends the app into onboarding.
-- ------------------------------------------------------------

create or replace function public.ensure_profile(
  p_display_name text default null,
  p_locale text default 'es'
)
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile profiles;
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select * into v_profile from profiles where id = v_uid;
  if found then
    if p_display_name is not null and p_display_name <> '' and v_profile.display_name = '' then
      update profiles set display_name = p_display_name
        where id = v_uid returning * into v_profile;
    end if;
    return v_profile;
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into profiles (id, family_id, display_name, email, locale)
  values (v_uid, null,
          coalesce(nullif(p_display_name, ''), split_part(coalesce(v_email, 'parent'), '@', 1)),
          v_email, coalesce(p_locale, 'es'))
  returning * into v_profile;

  return v_profile;
end $$;

grant execute on function public.ensure_profile(text, text) to authenticated;

-- ------------------------------------------------------------
-- 5. Creating a family
-- ------------------------------------------------------------

create or replace function public.create_family(
  p_family_name text,
  p_baby_name text,
  p_birth_date date default null,
  p_privacy_version text default null
)
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile profiles;
  v_family uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if coalesce(trim(p_family_name), '') = '' then raise exception 'family_name_required'; end if;
  if coalesce(trim(p_baby_name), '') = '' then raise exception 'baby_name_required'; end if;

  select * into v_profile from profiles where id = v_uid;
  if not found then raise exception 'no_profile'; end if;
  if v_profile.family_id is not null then raise exception 'already_in_family'; end if;

  insert into families (name, owner_id) values (trim(p_family_name), v_uid) returning id into v_family;
  insert into babies (family_id, name, birth_date)
    values (v_family, trim(p_baby_name), p_birth_date);
  perform seed_foods(v_family);

  update profiles
    set family_id = v_family,
        privacy_accepted_at = coalesce(privacy_accepted_at, now()),
        privacy_version = coalesce(p_privacy_version, privacy_version)
    where id = v_uid
    returning * into v_profile;

  return v_profile;
end $$;

grant execute on function public.create_family(text, text, date, text) to authenticated;

-- ------------------------------------------------------------
-- 6. Inviting, looking at and accepting an invitation
-- ------------------------------------------------------------

create or replace function public.invite_member(p_email text)
returns invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_email text := lower(trim(p_email));
  v_row invitations;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad_email'; end if;

  select family_id into v_family from profiles where id = v_uid;
  if v_family is null then raise exception 'no_family'; end if;

  if exists (select 1 from profiles where family_id = v_family and lower(email) = v_email) then
    raise exception 'already_member';
  end if;

  if family_member_count(v_family)
     + (select count(*) from invitations
         where family_id = v_family and status = 'pending' and expires_at > now())
     >= family_member_limit() then
    raise exception 'family_full';
  end if;

  -- a second invitation to the same address replaces the first
  update invitations set status = 'revoked'
    where family_id = v_family and lower(email) = v_email and status = 'pending';

  -- codes are random, so two can collide; the index says so and we try again
  for i in 1..5 loop
    begin
      insert into invitations (family_id, email, code, invited_by)
      values (v_family, v_email, gen_invite_code(), v_uid)
      returning * into v_row;
      return v_row;
    exception when unique_violation then
      null;
    end;
  end loop;

  raise exception 'code_collision';
end $$;

grant execute on function public.invite_member(text) to authenticated;

create or replace function public.revoke_invitation(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_family uuid;
begin
  select family_id into v_family from profiles where id = auth.uid();
  if v_family is null then raise exception 'no_family'; end if;
  update invitations set status = 'revoked'
    where id = p_id and family_id = v_family and status = 'pending';
end $$;

grant execute on function public.revoke_invitation(uuid) to authenticated;

-- Shared by peek and accept: finds the invitation, or refuses with a reason.
-- Every refusal is counted, so trying codes one after another stops working.
create or replace function public.find_invitation(p_code text)
returns invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row invitations;
  v_fails int;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;

  select count(*) into v_fails from invitation_attempts
    where user_id = v_uid and at > now() - interval '1 hour';
  if v_fails >= 5 then raise exception 'too_many_attempts'; end if;

  select * into v_row from invitations
    where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));

  if not found or v_row.status <> 'pending' or v_row.expires_at <= now()
     or v_row.email <> my_email() then
    insert into invitation_attempts (user_id) values (v_uid);
    -- One message for every failure: a different one per cause would say
    -- whether a code exists and which address it belongs to.
    raise exception 'invitation_invalid';
  end if;

  return v_row;
end $$;

-- Only the two functions below may call it: on its own it would let somebody
-- ask whether a code exists, which is exactly what the counter is there to stop.
revoke execute on function public.find_invitation(text) from public;

-- What the invited person sees before committing: enough to recognise the
-- family, nothing more. The last guard against a code sent to the wrong
-- person is a human reading this.
create or replace function public.peek_invitation(p_code text)
returns table (family_name text, baby_name text, invited_by_name text, member_count int)
language plpgsql
security definer
set search_path = public
as $$
declare v_row invitations;
begin
  v_row := find_invitation(p_code);
  return query
    select f.name,
           (select b.name from babies b where b.family_id = f.id order by b.created_at limit 1),
           coalesce((select p.display_name from profiles p where p.id = v_row.invited_by), ''),
           family_member_count(f.id)
    from families f where f.id = v_row.family_id;
end $$;

grant execute on function public.peek_invitation(text) to authenticated;

create or replace function public.accept_invitation(
  p_code text,
  p_privacy_version text default null
)
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row invitations;
  v_profile profiles;
begin
  select * into v_profile from profiles where id = v_uid;
  if not found then raise exception 'no_profile'; end if;
  if v_profile.family_id is not null then raise exception 'already_in_family'; end if;

  v_row := find_invitation(p_code);

  if family_member_count(v_row.family_id) >= family_member_limit() then
    raise exception 'family_full';
  end if;

  update invitations
    set status = 'accepted', accepted_by = v_uid, accepted_at = now()
    where id = v_row.id;

  update profiles
    set family_id = v_row.family_id,
        privacy_accepted_at = coalesce(privacy_accepted_at, now()),
        privacy_version = coalesce(p_privacy_version, privacy_version)
    where id = v_uid
    returning * into v_profile;

  return v_profile;
end $$;

grant execute on function public.accept_invitation(text, text) to authenticated;

-- Invitations waiting for the signed-in address, shown on the welcome screen
-- so an invited person never has to type the code at all.
create or replace function public.my_invitations()
returns table (code text, family_name text, invited_by_name text)
language sql
stable
security definer
set search_path = public
as $$
  select i.code, f.name,
         coalesce((select p.display_name from profiles p where p.id = i.invited_by), '')
    from invitations i join families f on f.id = i.family_id
   where i.status = 'pending' and i.expires_at > now() and i.email = my_email()
   order by i.created_at desc
$$;

grant execute on function public.my_invitations() to authenticated;

-- ------------------------------------------------------------
-- 7. Leaving
--
-- Leaving is not deleting: the family and its diary carry on for whoever
-- stays, and what this person wrote stays written, without their name
-- (created_by is `on delete set null` throughout).
-- ------------------------------------------------------------

create or replace function public.leave_family()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_next uuid;
begin
  select family_id into v_family from profiles where id = v_uid;
  if v_family is null then raise exception 'no_family'; end if;

  if family_member_count(v_family) <= 1 then
    -- the last one out would leave the diary with no owner
    raise exception 'last_member';
  end if;

  -- the family never stays without someone who can invite or close it
  select id into v_next from profiles
    where family_id = v_family and id <> v_uid order by created_at limit 1;
  update families set owner_id = v_next where id = v_family and owner_id = v_uid;

  update profiles set family_id = null where id = v_uid;
end $$;

grant execute on function public.leave_family() to authenticated;

-- Removing somebody else: the owner only, and never themselves.
create or replace function public.remove_member(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_family uuid;
begin
  select family_id into v_family from profiles where id = auth.uid();
  if v_family is null then raise exception 'no_family'; end if;
  if not exists (select 1 from families where id = v_family and owner_id = auth.uid()) then
    raise exception 'not_owner';
  end if;
  if p_id = auth.uid() then raise exception 'cannot_remove_self'; end if;
  update profiles set family_id = null where id = p_id and family_id = v_family;
end $$;

grant execute on function public.remove_member(uuid) to authenticated;

-- ------------------------------------------------------------
-- 8. Row level security for the new table
-- ------------------------------------------------------------

alter table invitations enable row level security;
alter table invitation_attempts enable row level security;

-- Members see their family's invitations; an invited person sees their own.
-- Nothing is written from the client: every change goes through the
-- functions above, which is where the email check lives.
drop policy if exists invitations_select on invitations;
create policy invitations_select on invitations for select to authenticated
  using (family_id = public.my_family_id() or email = public.my_email());

-- no policy on invitation_attempts: nobody reads it but the functions

-- ------------------------------------------------------------
-- 9. Photos: a private bucket, one folder per family
--
-- New uploads go to {family_id}/{folder}/{uuid}.jpg. Photos taken before
-- this release sit at {folder}/{uuid}.jpg and belong to the only family
-- that existed then, which is the oldest one; they are left where they
-- are, since moving a file means re-uploading it.
-- ------------------------------------------------------------

-- This file is the only one that has an opinion about the bucket's rules.
-- 02 used to create a loose set first and let this one tighten them, which
-- made re-running 02 a way to re-open the bucket; see 08_lock_media.sql.
update storage.buckets set public = false where id = 'media';

create or replace function public.media_is_mine(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when (storage.foldername(p_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (storage.foldername(p_name))[1]::uuid = public.my_family_id()
    else public.my_family_id() = (select id from families order by created_at asc limit 1)
  end
$$;

grant execute on function public.media_is_mine(text) to authenticated;

drop policy if exists "media read" on storage.objects;
create policy "media read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.media_is_mine(name));

drop policy if exists "media insert" on storage.objects;
create policy "media insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.media_is_mine(name));

drop policy if exists "media update" on storage.objects;
create policy "media update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.media_is_mine(name))
  with check (bucket_id = 'media' and public.media_is_mine(name));

drop policy if exists "media delete" on storage.objects;
create policy "media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.media_is_mine(name));

-- The app used to store the whole public URL. A private bucket has no such
-- URL, so what is kept now is the path, and the app signs it when it paints.
do $$
declare
  v_prefix text := '^https?://[^/]+/storage/v1/object/public/media/';
begin
  update meals    set photo_url  = regexp_replace(photo_url,  v_prefix, '') where photo_url  ~ v_prefix;
  update recipes  set photo_url  = regexp_replace(photo_url,  v_prefix, '') where photo_url  ~ v_prefix;
  update reactions set photo_url = regexp_replace(photo_url,  v_prefix, '') where photo_url  ~ v_prefix;
  update foods    set image_url  = regexp_replace(image_url,  v_prefix, '') where image_url  ~ v_prefix;
  update profiles set avatar_url = regexp_replace(avatar_url, v_prefix, '') where avatar_url ~ v_prefix;
  update babies   set avatar_url = regexp_replace(avatar_url, v_prefix, '') where avatar_url ~ v_prefix;
end $$;

-- ------------------------------------------------------------
-- 10. Deleting
--
-- The account itself is deleted by the `delete-account` edge function,
-- which is the only place that may touch auth.users and the only one that
-- can empty the family's folder in storage. What is left here is the part
-- the owner can do alone: handing over or closing the family.
-- ------------------------------------------------------------

-- Everything a deletion has to carry away, counted for the confirmation
-- screen. Nobody should be asked to confirm a number they cannot see.
create or replace function public.family_contents()
returns table (meals int, recipes int, foods int, photos int, members int)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::int from meals where family_id = my_family_id()),
    (select count(*)::int from recipes where family_id = my_family_id()),
    (select count(*)::int from foods where family_id = my_family_id() and is_custom),
    (select count(*)::int from (
        select photo_url from meals where family_id = my_family_id() and photo_url is not null
        union all select photo_url from recipes where family_id = my_family_id() and photo_url is not null
        union all select photo_url from reactions where family_id = my_family_id() and photo_url is not null
        union all select image_url from foods where family_id = my_family_id() and image_url is not null
      ) p),
    (select count(*)::int from profiles where family_id = my_family_id())
$$;

grant execute on function public.family_contents() to authenticated;
