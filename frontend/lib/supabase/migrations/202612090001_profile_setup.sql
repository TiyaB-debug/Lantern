-- Answers people can give once after sign-up, so the quiz doesn't ask them again.
-- Run in the Supabase SQL editor after 202612080001_profiles.sql.
begin;

alter table public.profiles
  add column if not exists starting_point text
    check (starting_point is null or starting_point in
      ('Exploring my options', 'Entering the workforce', 'Changing careers', 'Returning to work')),
  add column if not exists weekly_time text
    check (weekly_time is null or weekly_time in
      ('Under two hours', 'Two to five hours', 'More than five hours', 'It varies')),
  add column if not exists work_setting text
    check (work_setting is null or work_setting in
      ('On-site', 'Hybrid', 'Remote', 'Open to any setting'));

commit;