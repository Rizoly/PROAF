import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Papel = "aluno" | "professor" | "admin";
export type AnoEnsinoMedio = 1 | 2 | 3;
export type Aluno = {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  matricula: string;
  curso: string;
  ano: AnoEnsinoMedio | null;
  papel: Papel;
};

type DadosCadastro = Omit<Aluno, "id" | "papel">;
type ResultadoAuth = { erro: string | null; aguardandoConfirmacao?: boolean };

type AuthCtx = {
  aluno: Aluno | null;
  pronto: boolean;
  entrar: (email: string, senha: string) => Promise<ResultadoAuth>;
  cadastrar: (dados: DadosCadastro, senha: string) => Promise<ResultadoAuth>;
  sair: () => Promise<void>;
  excluirConta: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

function perfilBasico(user: User): Aluno {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    nome: typeof meta.nome === "string" ? meta.nome : "Aluno",
    email: user.email ?? "",
    cpf: typeof meta.cpf === "string" ? meta.cpf : "",
    matricula: typeof meta.matricula === "string" ? meta.matricula : "",
    curso: typeof meta.curso === "string" ? meta.curso : "",
    ano: meta.ano === 1 || meta.ano === 2 || meta.ano === 3 ? meta.ano : null,
    papel: "aluno",
  };
}

function mensagemErro(error: { message: string; code?: string }) {
  if (error.code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (error.code === "user_already_exists" || error.code === "email_exists" || /already registered|user already registered|email.*already/i.test(error.message)) return "Este e-mail já está cadastrado. Entre na sua conta ou use outro e-mail.";
  if (error.code === "23505") return "Este CPF ou matrícula já está cadastrado.";
  if (error.message.toLowerCase().includes("email not confirmed")) {
    return "Confirme seu e-mail antes de entrar.";
  }
  if (error.message.toLowerCase().includes("fetch")) {
    return "Não foi possível conectar ao Supabase. Confira a conexão e tente novamente.";
  }
  return error.message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [pronto, setPronto] = useState(false);

  const carregarPerfil = useCallback(async (user: User | null) => {
    if (!user) {
      setAluno(null);
      setPronto(true);
      return;
    }

    const fallback = perfilBasico(user);
    const { data, error } = await supabase
      .from("profiles")
      .select("nome, cpf, matricula, curso, ano, papel")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Não foi possível carregar o perfil do PROAF:", error.message);
    }

    const papel = data?.papel;
    setAluno({
      ...fallback,
      ...(data ?? {}),
      papel: papel === "professor" || papel === "admin" ? papel : "aluno",
    });
    setPronto(true);
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Adia a consulta para fora do callback do Auth e evita bloquear eventos da sessão.
      queueMicrotask(() => void carregarPerfil(session?.user ?? null));
    });

    // Confirmação pode voltar com tokens no fragmento ou com um PKCE code na query.
    const concluirConfirmacaoEmail = async () => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const code = url.searchParams.get("code");
      const type = hash.get("type") ?? url.searchParams.get("type");
      if (type !== "signup" && !code && !accessToken) return;

      const result = code
        ? await supabase.auth.exchangeCodeForSession(code)
        : accessToken && refreshToken
          ? await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
          : { error: new Error("O link de confirmação não contém uma sessão válida.") };
      if (result.error) {
        console.error("Não foi possível concluir a confirmação de e-mail:", result.error.message);
        return;
      }
      window.history.replaceState(window.history.state, "", "/");
      window.location.assign("/");
    };

    void concluirConfirmacaoEmail();
    return () => subscription.unsubscribe();
  }, [carregarPerfil]);

  const entrar = useCallback<AuthCtx["entrar"]>(async (email, senha) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: senha,
    });
    return { erro: error ? mensagemErro(error) : null };
  }, []);

  const cadastrar = useCallback<AuthCtx["cadastrar"]>(async (dados, senha) => {
    const { data, error } = await supabase.auth.signUp({
      email: dados.email.trim().toLowerCase(),
      password: senha,
      options: {
        data: {
          nome: dados.nome,
          cpf: dados.cpf,
          matricula: dados.matricula,
          curso: dados.curso,
          ano: dados.ano,
        },
        emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/` : undefined,
      },
    });
    if (error) return { erro: mensagemErro(error) };
    return {
      erro: null,
      aguardandoConfirmacao: !data.session,
    };
  }, []);

  const sair = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Não foi possível encerrar a sessão:", error.message);
  }, []);

  const excluirConta = useCallback(async () => {
    const { error } = await supabase.rpc("proaf_excluir_minha_conta");
    if (error) throw new Error(mensagemErro(error));
    await supabase.auth.signOut({ scope: "local" });
    setAluno(null);
  }, []);

  const valor = useMemo(
    () => ({ aluno, pronto, entrar, cadastrar, sair, excluirConta }),
    [aluno, pronto, entrar, cadastrar, sair, excluirConta],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
