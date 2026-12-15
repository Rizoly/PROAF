-- Limita tentativas do código de administrador a cinco por IP a cada hora.
create table if not exists public.proaf_admin_signup_attempts (
  client_ip text primary key,
  attempts integer not null default 0,
  window_started_at timestamptz not null default now()
);

alter table public.proaf_admin_signup_attempts enable row level security;
revoke all on public.proaf_admin_signup_attempts from anon, authenticated;
grant all on public.proaf_admin_signup_attempts to service_role;

create or replace function public.proaf_allow_admin_signup_attempt(p_client_ip text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
  v_started timestamptz;
begin
  insert into public.proaf_admin_signup_attempts (client_ip, attempts, window_started_at)
  values (coalesce(nullif(p_client_ip, ''), 'unknown'), 1, now())
  on conflict (client_ip) do update
    set attempts = case
          when public.proaf_admin_signup_attempts.window_started_at < now() - interval '1 hour' then 1
          else public.proaf_admin_signup_attempts.attempts + 1
        end,
        window_started_at = case
          when public.proaf_admin_signup_attempts.window_started_at < now() - interval '1 hour' then now()
          else public.proaf_admin_signup_attempts.window_started_at
        end
  returning attempts, window_started_at into v_attempts, v_started;

  return v_attempts <= 5;
end;
$$;

create or replace function public.proaf_clear_admin_signup_attempts(p_client_ip text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.proaf_admin_signup_attempts
  where client_ip = coalesce(nullif(p_client_ip, ''), 'unknown');
$$;

revoke all on function public.proaf_allow_admin_signup_attempt(text) from public, anon, authenticated;
revoke all on function public.proaf_clear_admin_signup_attempts(text) from public, anon, authenticated;
grant execute on function public.proaf_allow_admin_signup_attempt(text) to service_role;
grant execute on function public.proaf_clear_admin_signup_attempts(text) to service_role;
