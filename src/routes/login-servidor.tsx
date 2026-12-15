import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, GraduationCap, Lock, LogIn, Mail } from "lucide-react";
import { AuthField } from "@/components/auth-field";
import { AuthLayout } from "@/components/auth-layout";
import { useAuth } from "@/lib/auth";
import { SERVIDOR_DOMAIN, tipoDoEmail } from "@/lib/validators";

export const Route = createFileRoute("/login-servidor")({
  head: () => ({
    meta: [
      { title: "Acessar painel do professor · PROAF | IFFar" },
      {
        name: "description",
        content: "Entre no PROAF com seu e-mail institucional de servidor público.",
      },
    ],
  }),
  component: LoginServidor,
});

function LoginServidor() {
  const { aluno, pronto, entrar, sair } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);
  const tipo = tipoDoEmail(email);
  const emailGmail = email.trim().toLowerCase().endsWith("@gmail.com");
  const emailAceito = tipo === "servidor" || emailGmail;

  useEffect(() => {
    if (!pronto || !aluno || entrando) return;
    if (aluno.papel === "aluno") {
      // Uma sessão antiga de aluno não pode impedir a troca para a conta de servidor.
      void sair();
      return;
    }
    navigate({ to: "/painel-servidor" });
  }, [pronto, aluno, entrando, sair, navigate]);

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    if (!emailAceito) {
      setErro(`Use seu e-mail institucional (${SERVIDOR_DOMAIN}) ou um endereço terminado em @gmail.com.`);
      return;
    }
    if (senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setEntrando(true);
    try {
      const resultado = await entrar(email, senha);
      if (resultado.erro) {
        setErro(resultado.erro);
      } else if (resultado.papel === "professor" || resultado.papel === "admin") {
        navigate({ to: "/painel-servidor" });
      } else {
        await sair();
        setErro("Esta conta ainda não está cadastrada como professor ou administrador.");
      }
    } catch {
      setErro("Não foi possível entrar. Confira sua conexão e tente novamente.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mb-3 flex justify-center text-primary">
        <GraduationCap className="h-8 w-8" />
      </div>
      <h1 className="text-center text-xl font-bold tracking-tight text-foreground">
        Acessar painel do professor
      </h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">
        Entre com seu e-mail institucional de servidor público.
      </p>

      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <div>
          <AuthField
            id="email-servidor"
            label="E-mail institucional"
            icon={Mail}
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder={`seu.nome${SERVIDOR_DOMAIN}`}
            value={email}
            onChange={setEmail}
            autoFocus
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Professores e administradores podem usar {SERVIDOR_DOMAIN} ou um endereço @gmail.com.
          </p>
        </div>

        <AuthField
          id="senha-servidor"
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
              onClick={() => setVer((atual) => !atual)}
              aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
              className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        {erro && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={!emailAceito || entrando}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogIn className="h-4 w-4" />
          {entrando ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <Link
        to="/cadastro-servidor"
        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-destructive text-sm font-semibold text-white shadow-sm transition hover:bg-destructive/90"
      >
        <GraduationCap className="h-4 w-4" />
        Criar conta de professor/administrador
      </Link>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Acesso de aluno?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Voltar ao login
        </Link>
      </div>
    </AuthLayout>
  );
}
