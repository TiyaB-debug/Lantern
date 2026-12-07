begin;

create table if not exists public.lantern_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value text,
  version bigint not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, key),

  constraint lantern_progress_key check (
    key in (
      'lantern-profile-v1',
      'lantern-saved-v1',
      'lantern-quick-draft-v1',
      'lantern-full-assessment-v1',
      'lantern-priorities-v1',
      'lantern-transition-role-v1'
    )
    or key ~ '^lantern-transition-role-v1:[0-9]{2}-[0-9]{4}[.][0-9]{2}$'
  ),

  constraint lantern_progress_size check (
    value is null or octet_length(value) <= 65536
  )
);

alter table public.lantern_progress enable row level security;

revoke all on public.lantern_progress from anon, authenticated;

grant select, insert, update
on public.lantern_progress
to authenticated;

drop policy if exists lantern_progress_read
on public.lantern_progress;

create policy lantern_progress_read
on public.lantern_progress
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists lantern_progress_insert
on public.lantern_progress;

create policy lantern_progress_insert
on public.lantern_progress
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists lantern_progress_update
on public.lantern_progress;

create policy lantern_progress_update
on public.lantern_progress
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.save_lantern_progress(
  p_key text,
  p_value text,
  p_expected_version bigint
)
returns setof public.lantern_progress
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved public.lantern_progress;
begin
  if auth.uid() is null then
    raise exception 'Authentication required'
      using errcode = '42501';
  end if;

  if p_expected_version < 0 then
    raise exception 'Invalid version'
      using errcode = '22023';
  end if;

  if p_expected_version = 0 then
    insert into public.lantern_progress (user_id, key, value)
    values (auth.uid(), p_key, p_value)
    on conflict (user_id, key) do nothing
    returning * into saved;
  else
    update public.lantern_progress
    set
      value = p_value,
      version = version + 1,
      updated_at = now()
    where
      user_id = auth.uid()
      and key = p_key
      and version = p_expected_version
    returning * into saved;
  end if;

  if saved.user_id is null then
    raise exception 'Progress changed on another device'
      using errcode = '40001';
  end if;

  if p_key = 'lantern-profile-v1' then
    update public.lantern_progress
    set
      value = null,
      version = version + 1,
      updated_at = now()
    where
      user_id = auth.uid()
      and key = 'lantern-quick-draft-v1';
  end if;

  return next saved;
end;
$$;

revoke all
on function public.save_lantern_progress(text, text, bigint)
from public, anon;

grant execute
on function public.save_lantern_progress(text, text, bigint)
to authenticated;

commit;