-- Fix handle_new_user_preferences: add search_path and fully qualify table name
-- (handle_new_user already sets search_path = '' and qualifies public.profiles)

create or replace function public.handle_new_user_preferences()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Drop debug function
drop function if exists public.debug_signup_trigger();
