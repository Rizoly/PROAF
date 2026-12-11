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
import { gravarJSON, lerJSON, removerChave, useAuth } from "./auth";
import { calcularImc, type TesteId } from "./testes";

export type Medida = { id: string; data: string; pesoKg: number; alturaCm: number; imc: number };
export type Avaliacao = {
  id: string;
  data: string;
  resultados: Partial<Record<TesteId, number>>;
  observacoes: string;
};

type Estado = { medidas: Medida[]; avaliacoes: Avaliacao[] };
const VAZIO: Estado = { medidas: [], avaliacoes: [] };

type DadosCtx = {
  /** Sempre ordenadas da mais antiga para a mais recente. */
  medidas: Medida[];
  avaliacoes: Avaliacao[];
  adicionarMedida: (m: { data: string; pesoKg: number; alturaCm: number }) => void;
  adicionarAvaliacao: (a: Omit<Avaliacao, "id">) => void;
  limparDados: () => void;
};

const chaveDados = (email: string) => `proaf:dados:${email}`;
const Ctx = createContext<DadosCtx | null>(null);

function novoId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function ordenar<T extends { data: string }>(lista: T[]) {
  return [...lista].sort((a, b) => a.data.localeCompare(b.data));
}

/**
 * PROTÓTIPO: tudo começa zerado e é guardado no localStorage, separado por e-mail.
 * Quando houver banco de dados, este arquivo é o único que precisa trocar.
 */
export function DadosProvider({ children }: { children: ReactNode }) {
  const { aluno } = useAuth();
  const email = aluno?.email ?? null;
  const [estado, setEstado] = useState<Estado>(VAZIO);
  const ref = useRef<Estado>(VAZIO);

  useEffect(() => {
    const salvo = email ? lerJSON<Estado>(chaveDados(email)) : null;
    const inicial = salvo
      ? { medidas: salvo.medidas ?? [], avaliacoes: salvo.avaliacoes ?? [] }
      : VAZIO;
    ref.current = inicial;
    setEstado(inicial);
  }, [email]);

  const aplicar = useCallback(
    (proximo: Estado) => {
      ref.current = proximo;
      setEstado(proximo);
      if (email) gravarJSON(chaveDados(email), proximo);
    },
    [email],
  );

  const adicionarMedida = useCallback<DadosCtx["adicionarMedida"]>(
    (m) => {
      const nova: Medida = { id: novoId(), ...m, imc: calcularImc(m.pesoKg, m.alturaCm) };
      aplicar({ ...ref.current, medidas: [...ref.current.medidas, nova] });
    },
    [aplicar],
  );

  const adicionarAvaliacao = useCallback<DadosCtx["adicionarAvaliacao"]>(
    (a) => {
      aplicar({ ...ref.current, avaliacoes: [...ref.current.avaliacoes, { id: novoId(), ...a }] });
    },
    [aplicar],
  );

  const limparDados = useCallback(() => {
    if (email) removerChave(chaveDados(email));
    ref.current = VAZIO;
    setEstado(VAZIO);
  }, [email]);

  const valor = useMemo<DadosCtx>(
    () => ({
      medidas: ordenar(estado.medidas),
      avaliacoes: ordenar(estado.avaliacoes),
      adicionarMedida,
      adicionarAvaliacao,
      limparDados,
    }),
    [estado, adicionarMedida, adicionarAvaliacao, limparDados],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDados() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useDados precisa estar dentro de <DadosProvider>");
  return ctx;
}
