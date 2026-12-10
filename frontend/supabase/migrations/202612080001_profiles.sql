-- Profiles: details, links, preferences, plus a private bucket for the avatar and resume.
-- Run this once in the Supabase SQL editor (or with the Supabase CLI).
begin;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text
    check (display_name is null or char_length(display_name) between 1 and 80),
  age integer
    check (age is null or age between 18 and 120),
  headline text
    check (headline is null or char_length(headline) <= 120),
  location text
    check (location is null or char_length(location) <= 80),
  bio text
    check (bio is null or char_length(bio) <= 500),
  links jsonb not null default '[]'::jsonb
    check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 5),
  -- Files must live in the owner's own folder: <user id>/avatar-... and <user id>/resume-...
  avatar_path text
    check (avatar_path is null or avatar_path like user_id::text || '/avatar-%'),
  resume_path text
    check (resume_path is null or resume_path like user_id::text || '/resume-%'),
  resume_filename text
    check (resume_filename is null or char_length(resume_filename) <= 200),
  visibility text not null default 'private'
    check (visibility in ('private', 'shared')),
  notify_product boolean not null default false,
  notify_reminders boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_profiles_updated_at();

-- Private bucket: 5 MB per file, images for the avatar, PDF or Word for the resume.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-files',
  'profile-files',
  false,
  5242880,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Each signed-in user can only touch files inside their own folder.
drop policy if exists profile_files_select_own on storage.objects;
create policy profile_files_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'profile-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists profile_files_insert_own on storage.objects;
create policy profile_files_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'profile-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists profile_files_update_own on storage.objects;
create policy profile_files_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'profile-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'profile-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists profile_files_delete_own on storage.objects;
create policy profile_files_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'profile-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

commit;