-- Turma representa uma combinação única de curso e ano do ensino médio.
-- Professores podem receber acesso a várias turmas; administradores têm acesso global.

create table if not exists public.turmas (
  id uuid primary key default gen_random_uuid(),
  curso text not null
    check (curso in ('Administração', 'Agropecuária', 'Alimentos', 'Informática')),
  ano smallint not null check (ano in (1, 2, 3)),
  created_at timestamptz not null default now(),
  unique (curso, ano)
);

insert into public.turmas (curso, ano)
select cursos.curso, anos.ano
from (values ('Administração'), ('Agropecuária'), ('Alimentos'), ('Informática')) as cursos(curso)
cross join generate_series(1, 3) as anos(ano)
on conflict (curso, ano) do nothing;

alter table public.profiles
  add column if not exists turma_id uuid references public.turmas (id) on delete restrict;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'curso'
  ) and exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'ano'
  ) then
    update public.profiles as perfil
    set turma_id = turma.id
    from public.turmas as turma
    where perfil.curso = turma.curso
      and perfil.ano = turma.ano
      and perfil.turma_id is null;
  end if;
end;
$$;

alter table public.profiles
  drop constraint if exists profiles_curso_check,
  drop constraint if exists profiles_ano_check;

alter table public.profiles
  drop column if exists curso,
  drop column if exists ano;

alter table public.profiles
  drop constraint if exists profiles_aluno_turma_required_check;

alter table public.profiles
  add constraint profiles_aluno_turma_required_check
  check (papel <> 'aluno' or turma_id is not null);

create index if not exists profiles_turma_id_idx on public.profiles (turma_id);

create table if not exists public.professor_turmas (
  professor_id uuid not null references public.profiles (id) on delete cascade,
  turma_id uuid not null references public.turmas (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (professor_id, turma_id)
);

create index if not exists professor_turmas_turma_id_idx
  on public.professor_turmas (turma_id);

-- Resolve o curso e o ano enviados pelo formulário e grava somente a FK da turma.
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
  v_turma_id uuid;
begin
  if lower(split_part(new.email, '@', 2)) = 'iffarroupilha.edu.br' then
    if v_funcao is null or v_funcao not in ('professor', 'admin') then
      raise exception 'Selecione Professor ou Administrador.';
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

alter table public.profiles
  drop constraint if exists profiles_cpf_required_check;

alter table public.profiles
  add constraint profiles_cpf_required_check
  check (cpf is not null and public.proaf_cpf_valido(cpf));

create or replace function public.proaf_papel_atual()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select perfil.papel
  from public.profiles as perfil
  where perfil.id = (select auth.uid())
$$;

create or replace function public.proaf_pode_ver_turma(p_turma_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.proaf_papel_atual() = 'admin', false)
    or exists (
      select 1
      from public.profiles as perfil
      where perfil.id = (select auth.uid())
        and perfil.turma_id = p_turma_id
    )
    or exists (
      select 1
      from public.professor_turmas as acesso
      where acesso.professor_id = (select auth.uid())
        and acesso.turma_id = p_turma_id
        and public.proaf_papel_atual() = 'professor'
    )
$$;

create or replace function public.proaf_pode_ver_aluno(p_aluno_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_aluno_id = (select auth.uid())
    or coalesce(public.proaf_papel_atual() = 'admin', false)
    or exists (
      select 1
      from public.profiles as aluno
      join public.professor_turmas as acesso on acesso.turma_id = aluno.turma_id
      where aluno.id = p_aluno_id
        and aluno.papel = 'aluno'
        and acesso.professor_id = (select auth.uid())
        and public.proaf_papel_atual() = 'professor'
    )
$$;

create or replace function public.proaf_validar_vinculo_professor_turma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profiles as perfil
    where perfil.id = new.professor_id
      and perfil.papel = 'professor'
  ) then
    raise exception 'O vínculo precisa apontar para uma conta com papel de professor.';
  end if;
  return new;
end;
$$;

drop trigger if exists proaf_validar_vinculo_professor_turma on public.professor_turmas;
create trigger proaf_validar_vinculo_professor_turma
  before insert or update on public.professor_turmas
  for each row execute function public.proaf_validar_vinculo_professor_turma();

revoke all on function public.proaf_papel_atual() from public, anon;
revoke all on function public.proaf_pode_ver_turma(uuid) from public, anon;
revoke all on function public.proaf_pode_ver_aluno(uuid) from public, anon;
grant execute on function public.proaf_papel_atual() to authenticated;
grant execute on function public.proaf_pode_ver_turma(uuid) to authenticated;
grant execute on function public.proaf_pode_ver_aluno(uuid) to authenticated;

alter table public.turmas enable row level security;
alter table public.professor_turmas enable row level security;

revoke all on public.turmas from anon, authenticated;
grant select on public.turmas to authenticated;
revoke all on public.professor_turmas from anon, authenticated;
grant select, insert, delete on public.professor_turmas to authenticated;

drop policy if exists "Usuário lê turmas acessíveis" on public.turmas;
create policy "Usuário lê turmas acessíveis"
  on public.turmas for select to authenticated
  using (public.proaf_pode_ver_turma(id));

drop policy if exists "Professor ou administrador lê seus vínculos" on public.professor_turmas;
create policy "Professor ou administrador lê seus vínculos"
  on public.professor_turmas for select to authenticated
  using (
    (professor_id = (select auth.uid()) and public.proaf_papel_atual() = 'professor')
    or public.proaf_papel_atual() = 'admin'
  );

drop policy if exists "Administrador vincula professores a turmas" on public.professor_turmas;
create policy "Administrador vincula professores a turmas"
  on public.professor_turmas for insert to authenticated
  with check (public.proaf_papel_atual() = 'admin');

drop policy if exists "Administrador remove vínculos de professores" on public.professor_turmas;
create policy "Administrador remove vínculos de professores"
  on public.professor_turmas for delete to authenticated
  using (public.proaf_papel_atual() = 'admin');

drop policy if exists "Usuário lê perfis acessíveis" on public.profiles;
create policy "Usuário lê perfis acessíveis"
  on public.profiles for select to authenticated
  using (public.proaf_pode_ver_aluno(id));

drop policy if exists "Professor ou administrador lê medidas dos alunos acessíveis" on public.medidas;
create policy "Professor ou administrador lê medidas dos alunos acessíveis"
  on public.medidas for select to authenticated
  using (public.proaf_pode_ver_aluno(user_id));

drop policy if exists "Professor ou administrador lê avaliações dos alunos acessíveis" on public.avaliacoes;
create policy "Professor ou administrador lê avaliações dos alunos acessíveis"
  on public.avaliacoes for select to authenticated
  using (public.proaf_pode_ver_aluno(user_id));
