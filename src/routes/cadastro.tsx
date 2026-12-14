import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, Hash, IdCard, Lock, Mail, User, UserPlus } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { AuthField } from "@/components/auth-field";
import { EmailStatus } from "@/components/email-status";
import { useAuth } from "@/lib/auth";
import { ALUNO_DOMAIN, cpfValido, maskCpf, matriculaValida, tipoDoEmail } from "@/lib/validators";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta · PROAF | IFFar" },
      {
        name: "description",
        content: "Cadastre-se no PROAF com seu e-mail institucional de aluno.",
      },
    ],
  }),
  component: Cadastro,
});

function Cadastro() {
  const { aluno, pronto, cadastrar } = useAuth();
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ver, setVer] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [erroCadastro, setErroCadastro] = useState<string | null>(null);
  const [confirmacaoPendente, setConfirmacaoPendente] = useState(false);
  const [emailCadastrado, setEmailCadastrado] = useState("");
  const [salvando, setSalvando] = useState(false);
  const tipo = tipoDoEmail(email);

  useEffect(() => {
    if (pronto && aluno) navigate({ to: "/" });
  }, [pronto, aluno, navigate]);

  const erros = {
    nome:
      nome.trim().split(/\s+/).filter(Boolean).length >= 2 && nome.trim().length >= 5
        ? null
        : "Informe seu nome completo.",
    email:
      tipo === "aluno"
        ? null
        : tipo === "servidor"
          ? "Professores e administradores ainda não podem se cadastrar."
          : `Use seu e-mail institucional de aluno (${ALUNO_DOMAIN}).`,
    cpf: cpfValido(cpf) ? null : "Informe um CPF válido.",
    matricula: matriculaValida(matricula)
      ? null
      : "Informe sua matrícula (4 a 20 letras ou números).",
    senha: senha.length >= 6 ? null : "A senha deve ter pelo menos 6 caracteres.",
    confirmar: confirmar === senha ? null : "As senhas não são iguais.",
  };
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    setErroCadastro(null);
    setConfirmacaoPendente(false);
    if (Object.values(erros).some(Boolean)) return;
    setSalvando(true);
    try {
      const resultado = await cadastrar(
        {
          nome: nome.trim().replace(/\s+/g, " "),
          email,
          cpf: maskCpf(cpf),
          matricula: matricula.trim(),
        },
        senha,
      );
      if (resultado.erro) setErroCadastro(resultado.erro);
      else if (resultado.aguardandoConfirmacao) {
        setEmailCadastrado(email.trim().toLowerCase());
        setConfirmacaoPendente(true);
      }
    } catch {
      setErroCadastro("Não foi possível criar a conta. Confira sua conexão e tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const olho = (
    <button
      type="button"
      onClick={() => setVer((v) => !v)}
      aria-label={ver ? "Ocultar senhas" : "Mostrar senhas"}
      className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  if (confirmacaoPendente) {
    return (
      <AuthLayout>
        <div className="text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-[2rem] bg-primary/10 text-primary shadow-inner">
            <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-md">
              <Mail className="h-9 w-9" strokeWidth={1.7} />
              <span className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full border-4 border-white bg-success text-white">
                <CheckCircle2 className="h-4 w-4" strokeWidth={3} />
              </span>
            </div>
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Cadastro quase pronto
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Verifique seu e-mail
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
            Enviamos um link de confirmação para
          </p>
          <p className="mt-1 break-all font-semibold text-foreground">{emailCadastrado}</p>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
            Abra a mensagem e clique no link para confirmar sua conta. Depois da confirmação,
            você será direcionado ao início do PROAF.
          </p>
          <div className="mt-6 rounded-xl border border-border bg-muted/60 px-4 py-3 text-left text-xs leading-5 text-muted-foreground">
            Não encontrou? Confira também as pastas de spam e promoções.
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            O e-mail pode levar alguns minutos para chegar.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            Voltar para entrar
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout wide>
      <h1 className="text-center text-xl font-bold tracking-tight text-foreground">
        Criar conta de aluno
      </h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">
        Use os mesmos dados que você já tem no IFFar.
      </p>

      {erroCadastro && (
        <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {erroCadastro}
        </p>
      )}
      <form onSubmit={enviar} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <AuthField
            id="nome"
            label="Nome completo"
            icon={User}
            autoComplete="name"
            placeholder="Como consta na sua matrícula"
            value={nome}
            onChange={setNome}
            error={mostrar("nome")}
            autoFocus
          />
        </div>

        <div className="sm:col-span-2">
          <AuthField
            id="email"
            label="E-mail institucional"
            icon={Mail}
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder={`seu.nome${ALUNO_DOMAIN}`}
            value={email}
            onChange={setEmail}
            error={tipo === "servidor" ? null : mostrar("email")}
          />
          <EmailStatus email={email} />
        </div>

        <AuthField
          id="cpf"
          label="CPF"
          icon={IdCard}
          inputMode="numeric"
          placeholder="000.000.000-00"
          maxLength={14}
          value={cpf}
          onChange={(v) => setCpf(maskCpf(v))}
          error={mostrar("cpf")}
        />

        <AuthField
          id="matricula"
          label="Matrícula"
          icon={Hash}
          placeholder="Sua matrícula"
          maxLength={20}
          value={matricula}
          onChange={setMatricula}
          error={mostrar("matricula")}
        />

        <AuthField
          id="senha"
          label="Senha"
          icon={Lock}
          type={ver ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Mínimo de 6 caracteres"
          value={senha}
          onChange={setSenha}
          error={mostrar("senha")}
          right={olho}
        />

        <div>
          <AuthField
            id="confirmar"
            label="Confirmar senha"
            icon={Lock}
            type={ver ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={confirmar}
            onChange={setConfirmar}
            error={mostrar("confirmar")}
          />
          {confirmar !== "" && confirmar === senha && senha.length >= 6 && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-success animate-in fade-in">
              <CheckCircle2 className="h-3.5 w-3.5" /> As senhas conferem.
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={tipo === "servidor" || salvando}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-sm disabled:active:scale-100"
          >
            <UserPlus className="h-4 w-4" />
            {salvando ? "Criando conta…" : "Criar conta"}
          </button>
        </div>
      </form>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Entrar
        </Link>
      </div>
    </AuthLayout>
  );
}
