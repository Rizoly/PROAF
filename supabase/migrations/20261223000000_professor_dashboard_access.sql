-- Professores podem vincular a própria conta às turmas que ministram.
-- O catálogo (curso/ano) é visível a usuários autenticados; dados de alunos
-- continuam protegidos pelas políticas de profiles, medidas e avaliações.
drop policy if exists "Usuário lê turmas acessíveis" on public.turmas;
create policy "Usuário autenticado lê catálogo de turmas"
  on public.turmas for select to authenticated
  using (true);

create or replace function public.proaf_atualizar_turmas_professor(p_turmas uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null or public.proaf_papel_atual() <> 'professor' then
    raise exception 'Somente professores podem alterar suas turmas.';
  end if;

  if exists (
    select 1 from unnest(coalesce(p_turmas, '{}'::uuid[])) as item(id)
    left join public.turmas as turma on turma.id = item.id
    where turma.id is null
  ) then
    raise exception 'Uma das turmas selecionadas não existe.';
  end if;

  delete from public.professor_turmas where professor_id = v_user_id;
  insert into public.professor_turmas (professor_id, turma_id)
  select v_user_id, turma_id
  from unnest(coalesce(p_turmas, '{}'::uuid[])) as selecionada(turma_id)
  on conflict do nothing;
end;
$$;

revoke all on function public.proaf_atualizar_turmas_professor(uuid[]) from public, anon;
grant execute on function public.proaf_atualizar_turmas_professor(uuid[]) to authenticated;
