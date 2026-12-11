export const ALUNO_DOMAIN = "@aluno.iffar.edu.br";
export const SERVIDOR_DOMAIN = "@iffarroupilha.edu.br";

export type TipoEmail = "aluno" | "servidor" | "outro" | "incompleto";

/** Lê a terminação do e-mail e diz de que tipo de conta ele é. */
export function tipoDoEmail(email: string): TipoEmail {
  const e = email.trim().toLowerCase();
  if (!e.includes("@")) return "incompleto";
  if (e.endsWith(ALUNO_DOMAIN) && e.length > ALUNO_DOMAIN.length) return "aluno";
  if (e.endsWith(SERVIDOR_DOMAIN) && e.length > SERVIDOR_DOMAIN.length) return "servidor";
  // a pessoa ainda pode estar digitando o domínio
  const dominio = e.slice(e.indexOf("@"));
  if (ALUNO_DOMAIN.startsWith(dominio) || SERVIDOR_DOMAIN.startsWith(dominio)) return "incompleto";
  return "outro";
}

export function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

export function maskCpf(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function cpfValido(cpf: string) {
  const d = onlyDigits(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (len: number) => {
    let soma = 0;
    for (let i = 0; i < len; i++) soma += Number(d[i]) * (len + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

export function matriculaValida(m: string) {
  return /^[A-Za-z0-9]{4,20}$/.test(m.trim());
}

/** "bruno.severo@aluno..." -> "Bruno Severo" (usado quando o aluno entra sem ter feito cadastro). */
export function nomeDoEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  const partes = local
    .split(/[._-]+/)
    .map((p) => p.replace(/\d+/g, ""))
    .filter(Boolean);
  if (partes.length === 0) return "Aluno";
  return partes.map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(" ");
}

export function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return "?";
  if (p.length === 1) return p[0].charAt(0).toUpperCase();
  return (p[0].charAt(0) + p[p.length - 1].charAt(0)).toUpperCase();
}
