-- Auto-create profile row when a new user signs up via auth trigger.
-- This runs as the postgres role (bypasses RLS) so it works even before
-- the user has confirmed their email.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  base_username text;
  final_username text;
  attempt int := 0;
begin
  -- Derive username from email prefix
  base_username := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9_-]', '', 'g'));
  if base_username = '' then
    base_username := 'user';
  end if;

  final_username := base_username;

  loop
    begin
      insert into public.profiles (id, username, display_name)
      values (new.id, final_username, base_username);
      return new;
    exception when unique_violation then
      attempt := attempt + 1;
      final_username := base_username || attempt;
      if attempt > 10 then
        -- Fallback: use UUID fragment
        final_username := base_username || substr(new.id::text, 1, 8);
        insert into public.profiles (id, username, display_name)
        values (new.id, final_username, base_username);
        return new;
      end if;
    end;
  end loop;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
