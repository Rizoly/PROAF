-- Adiciona curso e ano do ensino médio ao perfil dos alunos.
-- Alunos existentes recebem valores vazios/nulos até atualizarem o cadastro.

alter table public.profiles
  add column if not exists curso text not null default '',
  add column if not exists ano smallint;

alter table public.profiles
  drop constraint if exists profiles_ano_check;

alter table public.profiles
  add constraint profiles_ano_check
  check (ano is null or ano in (1, 2, 3));

alter table public.profiles
  drop constraint if exists profiles_curso_check;

alter table public.profiles
  add constraint profiles_curso_check
  check (curso = '' or curso in ('Administração', 'Agropecuária', 'Alimentos', 'Informática'));

create index if not exists profiles_curso_ano_idx on public.profiles (curso, ano);
create index if not exists profiles_ano_idx on public.profiles (ano);

-- O perfil é criado pelo trigger do Supabase Auth a partir dos metadados do cadastro.
create or replace function public.proaf_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_curso text := new.raw_user_meta_data ->> 'curso';
  v_ano text := new.raw_user_meta_data ->> 'ano';
begin
  if v_curso is null or v_curso not in ('Administração', 'Agropecuária', 'Alimentos', 'Informática') then
    raise exception 'Selecione um curso válido.';
  end if;

  if v_ano is null or v_ano not in ('1', '2', '3') then
    raise exception 'Selecione um ano válido.';
  end if;

  insert into public.profiles (id, nome, cpf, matricula, curso, ano)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    nullif(new.raw_user_meta_data ->> 'cpf', ''),
    nullif(new.raw_user_meta_data ->> 'matricula', ''),
    v_curso,
    v_ano::smallint
  );
  return new;
end;
$$;
