-- Harden profile role provisioning.
--
-- `raw_user_meta_data` is writable by the signed-in user (including at signup),
-- so it must never decide an authorization role. Only server-controlled
-- `raw_app_meta_data` may set `teacher`; everything else is a student.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  metadata_role text := new.raw_app_meta_data ->> 'role';
  metadata_grade text := new.raw_user_meta_data ->> 'grade_band';
  metadata_name text := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
  fallback_name text := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');
begin
  insert into public.profiles (id, role, display_name, grade_band)
  values (
    new.id,
    case
      when metadata_role in ('student', 'teacher') then metadata_role::public.user_role
      else 'student'::public.user_role
    end,
    left(coalesce(metadata_name, fallback_name, 'Learner'), 80),
    case
      when metadata_grade in ('6-8', '9-10', '11-12', 'undergrad') then metadata_grade::public.grade_band
      else '9-10'::public.grade_band
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
