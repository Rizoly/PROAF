-- Impede matrícula fora do formato de 10 dígitos e CPF com dígitos verificadores inválidos.

create or replace function public.proaf_cpf_valido(p_cpf text)
returns boolean
language plpgsql
immutable
strict
set search_path = ''
as $$
declare
  v_cpf text := regexp_replace(p_cpf, '[^0-9]', '', 'g');
  v_soma integer;
  v_digito integer;
  v_i integer;
begin
  if length(v_cpf) <> 11 or v_cpf ~ '^([0-9])\1{10}$' then
    return false;
  end if;

  v_soma := 0;
  for v_i in 1..9 loop
    v_soma := v_soma + substring(v_cpf from v_i for 1)::integer * (11 - v_i);
  end loop;
  v_digito := (v_soma * 10) % 11;
  if v_digito = 10 then v_digito := 0; end if;
  if v_digito <> substring(v_cpf from 10 for 1)::integer then
    return false;
  end if;

  v_soma := 0;
  for v_i in 1..10 loop
    v_soma := v_soma + substring(v_cpf from v_i for 1)::integer * (12 - v_i);
  end loop;
  v_digito := (v_soma * 10) % 11;
  if v_digito = 10 then v_digito := 0; end if;

  return v_digito = substring(v_cpf from 11 for 1)::integer;
end;
$$;

grant execute on function public.proaf_cpf_valido(text) to authenticated;

alter table public.profiles
  drop constraint if exists profiles_matricula_formato_check;

alter table public.profiles
  add constraint profiles_matricula_formato_check
  check (matricula is null or matricula ~ '^[0-9]{10}$');

alter table public.profiles
  drop constraint if exists profiles_cpf_valido_check;

alter table public.profiles
  add constraint profiles_cpf_valido_check
  check (cpf is null or public.proaf_cpf_valido(cpf));

alter table public.profiles
  drop constraint if exists profiles_aluno_identificadores_required_check;

alter table public.profiles
  add constraint profiles_aluno_identificadores_required_check
  check (
    papel <> 'aluno'
    or (
      cpf is not null
      and matricula is not null
      and public.proaf_cpf_valido(cpf)
      and matricula ~ '^[0-9]{10}$'
    )
  );
