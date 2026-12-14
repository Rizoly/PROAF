-- Permite que cada usuário autenticado exclua somente a própria conta.
-- A remoção de auth.users aciona ON DELETE CASCADE nos dados associados.
create or replace function public.proaf_excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado para excluir a conta.';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.proaf_excluir_minha_conta() from public, anon;
grant execute on function public.proaf_excluir_minha_conta() to authenticated;
