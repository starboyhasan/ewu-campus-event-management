-- =====================================================================
-- Migration 5: account management without exposing the service-role key
-- Admin "Create user" / "Delete user" need to write auth.users, which only
-- a privileged role can do. These SECURITY DEFINER functions live in the
-- non-exposed `private` schema and re-check that the caller is an Admin.
-- The public API entry points are SECURITY INVOKER wrappers.
-- =====================================================================

create or replace function private.create_auth_user(
  p_email text, p_password text, p_meta jsonb default '{}'::jsonb
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id    uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.' using errcode = 'EW009';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Password must be at least 8 characters.' using errcode = 'EW009';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'An account with this email already exists.' using errcode = 'EW009';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, coalesce(p_meta, '{}'::jsonb),
    now(), now(), '', '', '', '', '', '', '', ''
  );

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id,
          jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', now(), now(), now());
  return v_id;
end;
$$;

create or replace function private.admin_create_user(
  p_email text, p_password text, p_full_name text, p_role text,
  p_dept_id integer default null, p_student_id text default null, p_phone text default null
)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_auth uuid;
  v_role smallint;
  v_uid  bigint;
begin
  if not private.has_role('Admin') then
    raise exception 'Only administrators can create accounts.' using errcode = 'EW007';
  end if;
  select r.role_id into v_role from public.roles r where r.role_name = p_role;
  if v_role is null then
    raise exception 'Unknown role "%".', p_role using errcode = 'EW009';
  end if;
  if nullif(trim(p_student_id), '') is not null
     and exists (select 1 from public.users u where u.student_id = trim(p_student_id)) then
    raise exception 'Student ID % is already in use.', p_student_id using errcode = 'EW009';
  end if;

  v_auth := private.create_auth_user(p_email, p_password, jsonb_build_object('full_name', p_full_name));
  update public.users
     set full_name  = trim(p_full_name),
         role_id    = v_role,
         dept_id    = p_dept_id,
         student_id = nullif(trim(p_student_id), ''),
         phone      = nullif(trim(p_phone), '')
   where auth_id = v_auth
  returning user_id into v_uid;
  return v_uid;
end;
$$;

create or replace function private.admin_delete_user(p_user_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_auth uuid;
begin
  if not private.has_role('Admin') then
    raise exception 'Only administrators can delete accounts.' using errcode = 'EW007';
  end if;
  select u.auth_id into v_auth from public.users u where u.user_id = p_user_id;
  if v_auth is null then
    raise exception 'User not found.' using errcode = 'EW009';
  end if;
  if v_auth = (select auth.uid()) then
    raise exception 'You cannot delete your own account.' using errcode = 'EW007';
  end if;
  if exists (select 1 from public.events e where e.organizer_id = p_user_id) then
    raise exception 'This user organises events. Reassign or delete those events first.' using errcode = 'EW007';
  end if;
  delete from auth.users where id = v_auth;   -- cascades to public.users and dependants
end;
$$;

create or replace function public.admin_create_user(
  p_email text, p_password text, p_full_name text, p_role text,
  p_dept_id integer default null, p_student_id text default null, p_phone text default null
)
returns bigint
language sql security invoker set search_path = ''
as $$ select private.admin_create_user(p_email, p_password, p_full_name, p_role, p_dept_id, p_student_id, p_phone) $$;

create or replace function public.admin_delete_user(p_user_id bigint)
returns void
language sql security invoker set search_path = ''
as $$ select private.admin_delete_user(p_user_id) $$;

revoke execute on function private.create_auth_user(text, text, jsonb) from public, anon, authenticated;
revoke execute on function private.admin_create_user(text, text, text, text, integer, text, text) from public, anon;
revoke execute on function private.admin_delete_user(bigint) from public, anon;
grant  execute on function private.admin_create_user(text, text, text, text, integer, text, text) to authenticated;
grant  execute on function private.admin_delete_user(bigint) to authenticated;
revoke execute on function public.admin_create_user(text, text, text, text, integer, text, text) from public, anon;
revoke execute on function public.admin_delete_user(bigint) from public, anon;
grant  execute on function public.admin_create_user(text, text, text, text, integer, text, text) to authenticated;
grant  execute on function public.admin_delete_user(bigint) to authenticated;
