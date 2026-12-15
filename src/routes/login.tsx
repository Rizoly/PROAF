import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, GraduationCap, Lock, LogIn, Mail } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { AuthField } from "@/components/auth-field";
import { EmailStatus } from "@/components/email-status";
import { useAuth } from "@/lib/auth";
import { ALUNO_DOMAIN, tipoDoEmail } from "@/lib/validators";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar · PROAF | IFFar" },
      { name: "description", content: "Acesse o PROAF com seu e-mail institucional de aluno." },
    ],
  }),
  component: Login,
});

function Login() {
  const { aluno, pronto, entrar } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);
  const tipo = tipoDoEmail(email);

  // depois que a sessão é criada (ou já existia), segue para o painel
  useEffect(() => {
    if (pronto && aluno) {
      navigate({ to: aluno.papel === "aluno" ? "/" : "/painel-servidor" });
    }
  }, [pronto, aluno, navigate]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (tipo === "servidor") return; // o aviso já está na tela
    if (tipo !== "aluno") {
      setErro(`Use seu e-mail institucional de aluno (terminado em ${ALUNO_DOMAIN}).`);
      return;
    }
    if (senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    setEntrando(true);
    try {
      const resultado = await entrar(email, senha);
      if (resultado.erro) setErro(resultado.erro);
      else if (resultado.papel && resultado.papel !== "aluno") navigate({ to: "/painel-servidor" });
    } catch {
      setErro("Não foi possível entrar. Confira sua conexão e tente novamente.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-center text-xl font-bold tracking-tight text-foreground">
        Acessar o PROAF
      </h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">
        Entre com seu e-mail institucional de aluno.
      </p>

      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <div>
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
            autoFocus
          />
          <EmailStatus email={email} />
        </div>

        <AuthField
          id="senha"
          label="Senha"
          icon={Lock}
          type={ver ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Sua senha"
          value={senha}
          onChange={setSenha}
          right={
            <button
              type="button"
              onClick={() => setVer((v) => !v)}
              aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
              className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        {erro && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={tipo === "servidor" || entrando}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-sm disabled:active:scale-100"
        >
          <LogIn className="h-4 w-4" />
          {entrando ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <Link
        to="/login-servidor"
        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-destructive text-sm font-semibold text-white shadow-sm transition hover:bg-destructive/90 active:scale-[0.98]"
      >
        <GraduationCap className="h-4 w-4" />
        Administradores/professores
      </Link>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link to="/cadastro" className="font-semibold text-primary hover:underline">
          Cadastre-se
        </Link>
      </div>
    </AuthLayout>
  );
}
