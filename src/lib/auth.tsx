import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { nomeDoEmail } from "./validators";

export type Aluno = { nome: string; email: string; cpf: string; matricula: string };

type AuthCtx = {
  aluno: Aluno | null;
  /** false até o navegador terminar de ler a sessão salva (evita piscar a tela de login). */
  pronto: boolean;
  entrar: (email: string) => void;
  cadastrar: (dados: Aluno) => void;
  sair: () => void;
};

const SESSAO = "proaf:sessao";
const chavePerfil = (email: string) => `proaf:perfil:${email}`;

export function lerJSON<T>(chave: string): T | null {
  try {
    const bruto = window.localStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : null;
  } catch {
    return null;
  }
}

export function gravarJSON(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* armazenamento indisponível: o protótipo segue funcionando só em memória */
  }
}

export function removerChave(chave: string) {
  try {
    window.localStorage.removeItem(chave);
  } catch {
    /* ignora */
  }
}

const Ctx = createContext<AuthCtx | null>(null);

/**
 * PROTÓTIPO: não existe banco nem verificação de senha. A senha só é exigida na tela,
 * nunca é guardada. Só o perfil (nome, CPF, matrícula) fica no localStorage deste navegador.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const email = lerJSON<string>(SESSAO);
    if (email) {
      const perfil = lerJSON<Aluno>(chavePerfil(email));
      setAluno(perfil ?? { nome: nomeDoEmail(email), email, cpf: "", matricula: "" });
    }
    setPronto(true);
  }, []);

  const entrar = useCallback((emailBruto: string) => {
    const email = emailBruto.trim().toLowerCase();
    const perfil = lerJSON<Aluno>(chavePerfil(email)) ?? {
      nome: nomeDoEmail(email),
      email,
      cpf: "",
      matricula: "",
    };
    gravarJSON(chavePerfil(email), perfil);
    gravarJSON(SESSAO, email);
    setAluno(perfil);
  }, []);

  const cadastrar = useCallback((dados: Aluno) => {
    const perfil = { ...dados, email: dados.email.trim().toLowerCase() };
    gravarJSON(chavePerfil(perfil.email), perfil);
    gravarJSON(SESSAO, perfil.email);
    setAluno(perfil);
  }, []);

  const sair = useCallback(() => {
    removerChave(SESSAO);
    setAluno(null);
  }, []);

  const valor = useMemo(
    () => ({ aluno, pronto, entrar, cadastrar, sair }),
    [aluno, pronto, entrar, cadastrar, sair],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
