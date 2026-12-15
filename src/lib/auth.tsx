import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  turmaId: string | null;
  curso: string;
  ano: AnoEnsinoMedio | null;
  papel: Papel;
};

type DadosCadastro = Omit<Aluno, "id" | "papel" | "turmaId">;
type DadosCadastroServidor = Pick<Aluno, "nome" | "email" | "cpf"> & {
  papel: Extract<Papel, "professor" | "admin">;
};
type ResultadoAuth = { erro: string | null; aguardandoConfirmacao?: boolean; papel?: Papel };

type AuthCtx = {
  aluno: Aluno | null;
  pronto: boolean;
  entrar: (email: string, senha: string) => Promise<ResultadoAuth>;
  cadastrar: (dados: DadosCadastro, senha: string) => Promise<ResultadoAuth>;
  cadastrarServidor: (dados: DadosCadastroServidor, senha: string, codigoAdmin?: string) => Promise<ResultadoAuth>;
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
    turmaId: null,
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

  const requisicaoPerfil = useRef(0);

  const carregarPerfil = useCallback(async (user: User | null, requisicao: number) => {
    if (!user) {
      if (requisicao === requisicaoPerfil.current) {
        setAluno(null);
        setPronto(true);
      }
      return;
    }

    const fallback = perfilBasico(user);
    const { data, error } = await supabase
      .from("profiles")
      .select("nome, cpf, matricula, turma_id, papel")
      .eq("id", user.id)
      .maybeSingle();

    if (requisicao !== requisicaoPerfil.current) return;

    if (error) {
      console.error("Não foi possível carregar o perfil do PROAF:", error.message);
      setAluno(null);
      setPronto(true);
      return;
    }

    if (!data || (data.papel !== "aluno" && data.papel !== "professor" && data.papel !== "admin")) {
      setAluno(null);
      setPronto(true);
      return;
    }

    // Carregar a turma separadamente mantém o papel disponível mesmo se a leitura da turma falhar.
    let curso = fallback.curso;
    let ano = fallback.ano;
    if (data.papel === "aluno" && typeof data.turma_id === "string") {
      const { data: turma, error: erroTurma } = await supabase
        .from("turmas")
        .select("curso, ano")
        .eq("id", data.turma_id)
        .maybeSingle();
      if (requisicao !== requisicaoPerfil.current) return;
      if (erroTurma) console.error("Não foi possível carregar a turma do perfil:", erroTurma.message);
      curso = typeof turma?.curso === "string" ? turma.curso : curso;
      ano = turma?.ano === 1 || turma?.ano === 2 || turma?.ano === 3 ? turma.ano : ano;
    }

    setAluno({
      ...fallback,
      nome: typeof data.nome === "string" ? data.nome : fallback.nome,
      cpf: typeof data.cpf === "string" ? data.cpf : fallback.cpf,
      matricula: typeof data.matricula === "string" ? data.matricula : fallback.matricula,
      turmaId: typeof data?.turma_id === "string" ? data.turma_id : null,
      curso,
      ano,
      papel: data.papel,
    });
    setPronto(true);
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const requisicao = ++requisicaoPerfil.current;
      // Limpa o papel anterior antes de carregar a nova sessão, evitando redirecionamentos cruzados.
      setAluno(null);
      setPronto(false);
      // Adia a consulta para fora do callback do Auth e evita bloquear eventos da sessão.
      queueMicrotask(() => void carregarPerfil(session?.user ?? null, requisicao));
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
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const { data: profile } = session?.user.id
        ? await supabase
            .from("profiles")
            .select("papel")
            .eq("id", session.user.id)
            .maybeSingle()
        : { data: null };
      const destination =
        profile?.papel === "professor" || profile?.papel === "admin" ? "/painel-servidor" : "/";
      window.history.replaceState(window.history.state, "", destination);
      window.location.assign(destination);
    };

    void concluirConfirmacaoEmail();
    return () => subscription.unsubscribe();
  }, [carregarPerfil]);

  const entrar = useCallback<AuthCtx["entrar"]>(async (email, senha) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: senha,
    });
    if (error) return { erro: mensagemErro(error) };

    const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("papel")
      .eq("id", data.user.id)
      .maybeSingle();
    if (erroPerfil || !perfil || (perfil.papel !== "aluno" && perfil.papel !== "professor" && perfil.papel !== "admin")) {
      await supabase.auth.signOut({ scope: "local" });
      return { erro: "Não foi possível carregar o perfil desta conta. Tente entrar novamente." };
    }
    return { erro: null, papel: perfil.papel };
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

  const cadastrarServidor = useCallback<AuthCtx["cadastrarServidor"]>(async (dados, senha, codigoAdmin) => {
    const email = dados.email.trim().toLowerCase();
    const gmailAdmin = dados.papel === "admin" && email.endsWith("@gmail.com");

    if (gmailAdmin) {
      const { error: functionError } = await supabase.functions.invoke("create-admin-gmail", {
        body: {
          nome: dados.nome,
          email,
          cpf: dados.cpf,
          senha,
          codigo: codigoAdmin,
        },
      });
      if (functionError) {
        const context = (functionError as typeof functionError & { context?: Response }).context;
        if (context instanceof Response) {
          try {
            const payload = (await context.clone().json()) as { error?: unknown };
            if (typeof payload.error === "string") return { erro: payload.error };
          } catch {
            // Mantém uma mensagem genérica se a função não retornar JSON válido.
          }
        }
        return { erro: mensagemErro(functionError) };
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) return { erro: mensagemErro(error) };
      return { erro: null, aguardandoConfirmacao: false, papel: data.user ? "admin" : undefined };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: {
          nome: dados.nome,
          cpf: dados.cpf,
          funcao: dados.papel,
        },
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    if (error) return { erro: mensagemErro(error) };
    return {
      erro: null,
      aguardandoConfirmacao: !data.session,
      papel: dados.papel,
    };
  }, []);

  const sair = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) console.error("Não foi possível encerrar a sessão:", error.message);
  }, []);

  const excluirConta = useCallback(async () => {
    const { error } = await supabase.rpc("proaf_excluir_minha_conta");
    if (error) throw new Error(mensagemErro(error));
    await supabase.auth.signOut({ scope: "local" });
    setAluno(null);
  }, []);

  const valor = useMemo(
    () => ({ aluno, pronto, entrar, cadastrar, cadastrarServidor, sair, excluirConta }),
    [aluno, pronto, entrar, cadastrar, cadastrarServidor, sair, excluirConta],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
