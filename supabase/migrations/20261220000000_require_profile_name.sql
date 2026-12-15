-- Garante nome não vazio para aluno, professor e administrador.
alter table public.profiles
  drop constraint if exists profiles_nome_obrigatorio_check;

alter table public.profiles
  add constraint profiles_nome_obrigatorio_check
  check (length(btrim(nome)) > 0);
