-- Esquema inicial do PROAF: perfil, medidas corporais e avaliações físicas.
-- Execute uma vez no SQL Editor do projeto Supabase.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  cpf text unique,
  matricula text unique,
  papel text not null default 'aluno'
    check (papel in ('aluno', 'professor', 'admin')),
  created_at timestamptz not null default now()
);

create table public.medidas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  data date not null,
  peso_kg numeric(5, 2) not null check (peso_kg between 20 and 300),
  altura_cm numeric(5, 2) not null check (altura_cm between 100 and 250),
  imc numeric(5, 1) generated always as (
    round(peso_kg / ((altura_cm / 100) * (altura_cm / 100)), 1)
  ) stored,
  created_at timestamptz not null default now()
);

create table public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  data date not null,
  resultados jsonb not null
    check (
      jsonb_typeof(resultados) = 'object'
      and resultados <> '{}'::jsonb
      and resultados - array['flexao', 'abdominal', 'corrida', 'salto', 'flex', 'velocidade'] = '{}'::jsonb
    ),
  observacoes text not null default '',
  created_at timestamptz not null default now()
);

create index medidas_user_data_idx on public.medidas (user_id, data);
create index avaliacoes_user_data_idx on public.avaliacoes (user_id, data);

-- O perfil nasce com a conta e o papel começa sempre como aluno.
-- Nome, CPF e matrícula vêm dos metadados enviados durante o cadastro.
create or replace function public.proaf_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, cpf, matricula)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    nullif(new.raw_user_meta_data ->> 'cpf', ''),
    nullif(new.raw_user_meta_data ->> 'matricula', '')
  );
  return new;
end;
$$;

drop trigger if exists proaf_create_profile_after_signup on auth.users;
create trigger proaf_create_profile_after_signup
  after insert on auth.users
  for each row execute function public.proaf_create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.medidas enable row level security;
alter table public.avaliacoes enable row level security;

-- Só usuários autenticados acessam a API. O papel não pode ser alterado pelo cliente.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nome, cpf, matricula) on public.profiles to authenticated;

revoke all on public.medidas from anon, authenticated;
grant select, insert, update, delete on public.medidas to authenticated;

revoke all on public.avaliacoes from anon, authenticated;
grant select, insert, update, delete on public.avaliacoes to authenticated;

drop policy if exists "Usuário lê o próprio perfil" on public.profiles;
create policy "Usuário lê o próprio perfil"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Usuário atualiza os próprios dados de perfil" on public.profiles;
create policy "Usuário atualiza os próprios dados de perfil"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Usuário gerencia as próprias medidas" on public.medidas;
create policy "Usuário gerencia as próprias medidas"
  on public.medidas for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Usuário gerencia as próprias avaliações" on public.avaliacoes;
create policy "Usuário gerencia as próprias avaliações"
  on public.avaliacoes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
