-- 08_lock_media.sql
--
-- Puts the photo bucket back under lock, and says so out loud.
--
-- 02_seed_and_rpc.sql used to create the storage rules in the shape of the
-- days when there was one family and the bucket was public: read for anyone,
-- write for anyone signed in. 04_sharing.sql then replaced them with rules
-- that ask whose photo it is. That was only ever right in that order, and the
-- README said — correctly, for every other file — that running any of them
-- again was safe. It was not safe for that one: running 02 (or 00) again put
-- the loose rules back, and the publishable key that would then open every
-- family's photos ships inside the app itself.
--
-- 02 no longer touches the rules at all, so it cannot happen again. This file
-- is for a database where it may already have happened. Run it once. It
-- changes nothing if the rules are already the right ones, and there is no
-- way to tell from the outside whether they are, so run it anyway.

update storage.buckets set public = false where id = 'media';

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

-- What it should look like afterwards: four policies, every one of them
-- naming media_is_mine, and a bucket that is not public.
--
--   select policyname, cmd, qual, with_check
--     from pg_policies
--    where tablename = 'objects' and policyname like 'media %';
--
--   select id, public from storage.buckets where id = 'media';
