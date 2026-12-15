import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  Mail,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { AuthField } from "@/components/auth-field";
import { AuthLayout } from "@/components/auth-layout";
import { useAuth } from "@/lib/auth";
import { cpfValido, maskCpf, SERVIDOR_DOMAIN, tipoDoEmail } from "@/lib/validators";

export const Route = createFileRoute("/cadastro-servidor")({
  head: () => ({
    meta: [
      { title: "Criar conta de servidor · PROAF | IFFar" },
      {
        name: "description",
        content: "Crie seu acesso de professor ou administrador ao PROAF.",
      },
    ],
  }),
  component: CadastroServidor,
});

function CadastroServidor() {
  const { aluno, pronto, cadastrarServidor } = useAuth();
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [papel, setPapel] = useState<"professor" | "admin">("professor");
  const [codigoAdmin, setCodigoAdmin] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ver, setVer] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmacaoPendente, setConfirmacaoPendente] = useState(false);
  const [emailCadastrado, setEmailCadastrado] = useState("");
  const [salvando, setSalvando] = useState(false);
  const tipo = tipoDoEmail(email);
  const emailGmail = email.trim().toLowerCase().endsWith("@gmail.com");
  const pedirCodigoAdmin = papel === "admin" && emailGmail;
  const emailPermitido = tipo === "servidor" || emailGmail;

  useEffect(() => {
    if (pronto && aluno) {
      navigate({ to: aluno.papel === "aluno" ? "/" : "/painel-servidor" });
    }
  }, [pronto, aluno, navigate]);

  const erros = {
    nome:
      nome.trim().split(/\s+/).filter(Boolean).length >= 2 && nome.trim().length >= 5
        ? null
        : "Informe seu nome completo.",
    email: emailPermitido
      ? null
      : `Use seu e-mail institucional (${SERVIDOR_DOMAIN}) ou um endereço terminado em @gmail.com.`,
    cpf: cpfValido(cpf) ? null : "Informe um CPF válido.",
    codigoAdmin: !pedirCodigoAdmin || codigoAdmin.trim().length > 0 ? null : "Informe o código de administrador.",
    senha: senha.length >= 6 ? null : "A senha deve ter pelo menos 6 caracteres.",
    confirmar: confirmar === senha ? null : "As senhas não são iguais.",
  };
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : null);

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setTentou(true);
    setErro(null);
    setConfirmacaoPendente(false);
    if (Object.values(erros).some(Boolean)) return;

    setSalvando(true);
    try {
      const resultado = await cadastrarServidor(
        {
          nome: nome.trim().replace(/\s+/g, " "),
          email,
          cpf: maskCpf(cpf),
          papel,
        },
        senha,
        pedirCodigoAdmin ? codigoAdmin.trim() : undefined,
      );
      if (resultado.erro) setErro(resultado.erro);
      else if (resultado.aguardandoConfirmacao) {
        setEmailCadastrado(email.trim().toLowerCase());
        setConfirmacaoPendente(true);
      } else {
        navigate({ to: "/painel-servidor" });
      }
    } catch {
      setErro("Não foi possível criar a conta. Confira sua conexão e tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const olho = (
    <button
      type="button"
      onClick={() => setVer((atual) => !atual)}
      aria-label={ver ? "Ocultar senhas" : "Mostrar senhas"}
      className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <>
      <AuthLayout wide>
        <div className="mb-3 flex justify-center text-primary">
          <GraduationCap className="h-8 w-8" />
        </div>
        <h1 className="text-center text-xl font-bold tracking-tight text-foreground">
          Criar conta de professor/administrador
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          Use seus dados institucionais do IFFar.
        </p>

        {erro && (
          <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {erro}
          </p>
        )}

        <form onSubmit={enviar} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <AuthField
              id="nome-servidor"
              label="Nome completo"
              icon={User}
              autoComplete="name"
              placeholder="Como consta no IFFar"
              value={nome}
              onChange={setNome}
              error={mostrar("nome")}
              autoFocus
            />
          </div>

          <div className="sm:col-span-2">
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
              error={mostrar("email")}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Professores e administradores podem usar {SERVIDOR_DOMAIN} ou um endereço @gmail.com.
            </p>
          </div>

          <div className="sm:col-span-2">
            <AuthField
              id="cpf-servidor"
              label="CPF"
              icon={IdCard}
              inputMode="numeric"
              placeholder="000.000.000-00"
              maxLength={14}
              value={cpf}
              onChange={(value) => setCpf(maskCpf(value))}
              error={mostrar("cpf")}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="funcao-servidor" className="mb-1.5 block text-xs font-medium text-foreground">
              Função
            </label>
            <div className="relative">
              <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <select
                id="funcao-servidor"
                value={papel}
                onChange={(event) => setPapel(event.target.value as "professor" | "admin")}
                className="h-11 w-full appearance-none rounded-lg border border-input bg-background pl-10 pr-3.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
              >
                <option value="professor">Professor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            {papel === "admin" && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Administradores têm acesso a todas as turmas.
              </p>
            )}
          </div>

          {pedirCodigoAdmin && (
            <div className="sm:col-span-2">
              <AuthField
                id="codigo-admin-servidor"
                label="Código de administrador"
                icon={Lock}
                inputMode="numeric"
                autoComplete="off"
                placeholder="Digite o código"
                value={codigoAdmin}
                onChange={(value) => setCodigoAdmin(value.replace(/\D/g, "").slice(0, 4))}
                error={mostrar("codigoAdmin")}
              />
            </div>
          )}

          <AuthField
            id="senha-servidor"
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
              id="confirmar-servidor"
              label="Confirmar senha"
              icon={Lock}
              type={ver ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha"
              value={confirmar}
              onChange={setConfirmar}
              error={mostrar("confirmar")}
            />
            {confirmar && confirmar === senha && senha.length >= 6 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-success">
                <CheckCircle2 className="h-3.5 w-3.5" /> As senhas conferem.
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {salvando ? "Criando conta…" : "Criar conta"}
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
          Já tem conta?{" "}
          <Link to="/login-servidor" className="font-semibold text-primary hover:underline">
            Entrar
          </Link>
        </div>
      </AuthLayout>

      {confirmacaoPendente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 px-4 py-6 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-servidor-title"
            className="relative w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl sm:p-9"
          >
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setConfirmacaoPendente(false)}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-primary/10 text-primary">
              <Mail className="h-9 w-9" />
            </div>
            <h2 id="confirm-servidor-title" className="mt-5 text-2xl font-extrabold tracking-tight">
              Verifique seu e-mail
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Enviamos o link de confirmação para
            </p>
            <p className="mt-1 break-all font-semibold text-foreground">{emailCadastrado}</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Depois de confirmar, você será direcionado à tela inicial do painel do servidor.
            </p>
            <button
              type="button"
              onClick={() => setConfirmacaoPendente(false)}
              className="mt-6 h-10 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Entendi
            </button>
          </section>
        </div>
      )}
    </>
  );
}
