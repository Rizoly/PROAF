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
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { type TesteId } from "./testes";

export type Medida = { id: string; data: string; pesoKg: number; alturaCm: number; imc: number };
export type Avaliacao = {
  id: string;
  data: string;
  resultados: Partial<Record<TesteId, number>>;
  observacoes: string;
};

type DadosCtx = {
  medidas: Medida[];
  avaliacoes: Avaliacao[];
  carregando: boolean;
  erro: string | null;
  adicionarMedida: (m: { data: string; pesoKg: number; alturaCm: number }) => Promise<void>;
  adicionarAvaliacao: (a: Omit<Avaliacao, "id">) => Promise<void>;
  limparDados: () => Promise<void>;
};

const Ctx = createContext<DadosCtx | null>(null);

function mensagem(error: { message: string }) {
  return error.message || "Não foi possível acessar os dados no Supabase.";
}

export function DadosProvider({ children }: { children: ReactNode }) {
  const { aluno, pronto: authPronto } = useAuth();
  const userId = aluno?.id ?? null;
  const [medidas, setMedidas] = useState<Medida[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const carregamentoAtual = useRef(0);

  const carregar = useCallback(async (id: string, requisicao: number) => {
    setCarregando(true);
    setErro(null);
    const [medidasResult, avaliacoesResult] = await Promise.all([
      supabase
        .from("medidas")
        .select("id, data, peso_kg, altura_cm, imc")
        .eq("user_id", id)
        .order("data", { ascending: true }),
      supabase
        .from("avaliacoes")
        .select("id, data, resultados, observacoes")
        .eq("user_id", id)
        .order("data", { ascending: true }),
    ]);

    if (requisicao !== carregamentoAtual.current) return;

    if (medidasResult.error || avaliacoesResult.error) {
      const problema = medidasResult.error ?? avaliacoesResult.error;
      setErro(mensagem(problema));
      setMedidas([]);
      setAvaliacoes([]);
      setCarregando(false);
      return;
    }

    setMedidas(
      medidasResult.data.map((m) => ({
        id: m.id,
        data: m.data,
        pesoKg: Number(m.peso_kg),
        alturaCm: Number(m.altura_cm),
        imc: Number(m.imc),
      })),
    );
    setAvaliacoes(
      avaliacoesResult.data.map((a) => ({
        id: a.id,
        data: a.data,
        resultados: a.resultados as Partial<Record<TesteId, number>>,
        observacoes: a.observacoes,
      })),
    );
    setCarregando(false);
  }, []);

  useEffect(() => {
    if (!authPronto) return;
    const requisicao = ++carregamentoAtual.current;
    setMedidas([]);
    setAvaliacoes([]);
    setErro(null);
    if (!userId) {
      setCarregando(false);
      return;
    }

    void carregar(userId, requisicao);
    return () => {
      ++carregamentoAtual.current;
    };
  }, [authPronto, userId, carregar]);

  const adicionarMedida = useCallback<DadosCtx["adicionarMedida"]>(
    async (m) => {
      if (!userId) throw new Error("Entre na sua conta antes de salvar uma medida.");
      const { data, error: insertError } = await supabase
        .from("medidas")
        .insert({ user_id: userId, data: m.data, peso_kg: m.pesoKg, altura_cm: m.alturaCm })
        .select("id, data, peso_kg, altura_cm, imc")
        .single();
      if (insertError) throw new Error(mensagem(insertError));
      setMedidas((atuais) =>
        [...atuais, {
          id: data.id,
          data: data.data,
          pesoKg: Number(data.peso_kg),
          alturaCm: Number(data.altura_cm),
          imc: Number(data.imc),
        }].sort((a, b) => a.data.localeCompare(b.data)),
      );
      setErro(null);
    },
    [userId],
  );

  const adicionarAvaliacao = useCallback<DadosCtx["adicionarAvaliacao"]>(
    async (a) => {
      if (!userId) throw new Error("Entre na sua conta antes de salvar uma avaliação.");
      const { data, error: insertError } = await supabase
        .from("avaliacoes")
        .insert({
          user_id: userId,
          data: a.data,
          resultados: a.resultados,
          observacoes: a.observacoes,
        })
        .select("id, data, resultados, observacoes")
        .single();
      if (insertError) throw new Error(mensagem(insertError));
      setAvaliacoes((atuais) =>
        [...atuais, {
          id: data.id,
          data: data.data,
          resultados: data.resultados as Partial<Record<TesteId, number>>,
          observacoes: data.observacoes,
        }].sort((x, y) => x.data.localeCompare(y.data)),
      );
      setErro(null);
    },
    [userId],
  );

  const limparDados = useCallback(async () => {
    if (!userId) return;
    const [medidasResult, avaliacoesResult] = await Promise.all([
      supabase.from("medidas").delete().eq("user_id", userId),
      supabase.from("avaliacoes").delete().eq("user_id", userId),
    ]);
    const problema = medidasResult.error ?? avaliacoesResult.error;
    if (problema) throw new Error(mensagem(problema));
    setMedidas([]);
    setAvaliacoes([]);
    setErro(null);
  }, [userId]);

  const valor = useMemo(
    () => ({ medidas, avaliacoes, carregando, erro, adicionarMedida, adicionarAvaliacao, limparDados }),
    [medidas, avaliacoes, carregando, erro, adicionarMedida, adicionarAvaliacao, limparDados],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDados() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useDados precisa estar dentro de <DadosProvider>");
  return ctx;
}
