-- Permite que apenas o service_role promova um perfil recém-criado a administrador,
-- sem conceder acesso geral de escrita à tabela profiles.
create or replace function public.proaf_promote_profile_to_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set papel = 'admin'
  where id = p_user_id;

  if not found then
    raise exception 'Perfil não encontrado para promoção administrativa.';
  end if;
end;
$$;

revoke all on function public.proaf_promote_profile_to_admin(uuid) from public, anon, authenticated;
grant execute on function public.proaf_promote_profile_to_admin(uuid) to service_role;
