-- Temporariamente, qualquer endereço @gmail.com pode criar uma conta de servidor.
-- A função escolhida continua sendo gravada no perfil e protegida pelo RLS.

create or replace function public.proaf_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_curso text := new.raw_user_meta_data ->> 'curso';
  v_ano text := new.raw_user_meta_data ->> 'ano';
  v_funcao text := new.raw_user_meta_data ->> 'funcao';
  v_dominio text := lower(split_part(new.email, '@', 2));
  v_turma_id uuid;
begin
  if v_dominio in ('iffarroupilha.edu.br', 'gmail.com') then
    if v_funcao is null or v_funcao not in ('professor', 'admin') then
      raise exception 'Selecione Professor ou Administrador.';
    end if;

    -- O cadastro público do Gmail nunca pode conceder papel de administrador.
    -- O fluxo protegido promove o perfil depois de validar o código no servidor.
    if v_dominio = 'gmail.com' then
      v_funcao := 'professor';
    end if;

    insert into public.profiles (id, nome, cpf, papel)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'nome', ''),
      nullif(new.raw_user_meta_data ->> 'cpf', ''),
      v_funcao
    );
    return new;
  end if;

  if v_curso is null or v_curso not in ('Administração', 'Agropecuária', 'Alimentos', 'Informática') then
    raise exception 'Selecione um curso válido.';
  end if;

  if v_ano is null or v_ano not in ('1', '2', '3') then
    raise exception 'Selecione um ano válido.';
  end if;

  select turma.id
  into v_turma_id
  from public.turmas as turma
  where turma.curso = v_curso
    and turma.ano = v_ano::smallint;

  if v_turma_id is null then
    raise exception 'A turma informada não existe.';
  end if;

  insert into public.profiles (id, nome, cpf, matricula, turma_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    nullif(new.raw_user_meta_data ->> 'cpf', ''),
    nullif(new.raw_user_meta_data ->> 'matricula', ''),
    v_turma_id
  );
  return new;
end;
$$;
