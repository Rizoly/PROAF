import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Save, CheckCircle2 } from "lucide-react";
import { useDados } from "@/lib/data";
import { TESTES, hojeISO, parseNum, type TesteId } from "@/lib/testes";

export const Route = createFileRoute("/adicionar-desempenho")({
  head: () => ({
    meta: [
      { title: "Adicionar desempenho · PROAF" },
      { name: "description", content: "Registre os resultados dos seus testes físicos no PROAF." },
    ],
  }),
  component: AddPerformance,
});

const inputCls =
  "h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/15";

const vazios = (): Record<TesteId, string> => ({
  flexao: "",
  abdominal: "",
  corrida: "",
  salto: "",
  flex: "",
  velocidade: "",
});

function AddPerformance() {
  const { adicionarAvaliacao } = useDados();
  const [data, setData] = useState(hojeISO());
  const [valores, setValores] = useState(vazios());
  const [obs, setObs] = useState("");
  const [saved, setSaved] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function limpar() {
    setValores(vazios());
    setObs("");
    setErro(null);
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!data) {
      setErro("Informe a data da avaliação.");
      return;
    }
    const resultados: Partial<Record<TesteId, number>> = {};
    for (const t of TESTES) {
      const bruto = valores[t.id];
      if (bruto.trim() === "") continue;
      const n = parseNum(bruto);
      if (n == null || n < 0) {
        setErro(`Valor inválido em "${t.label}".`);
        return;
      }
      resultados[t.id] = n;
    }
    if (Object.keys(resultados).length === 0) {
      setErro("Preencha pelo menos um teste para salvar a avaliação.");
      return;
    }
    try {
      await adicionarAvaliacao({ data, resultados, observacoes: obs.trim() });
      limpar();
      setSaved(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 3500);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a avaliação.");
    }
  }

  return (
    <AppShell title="Adicionar desempenho">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Registrar desempenho</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preencha os testes que você realizou. Os que ficarem em branco não são registrados.
        </p>
      </div>

      {saved && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-4 py-3 text-sm text-success animate-in fade-in slide-in-from-top-1"
        >
          <CheckCircle2 className="h-4 w-4" />
          Desempenho registrado com sucesso. Já aparece no dashboard e no histórico.
        </div>
      )}
      {erro && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {erro}
        </div>
      )}

      <form onSubmit={enviar} noValidate className="card-surface p-6 lg:p-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="data" className="mb-1.5 block text-xs font-medium">
              Data da avaliação <span className="text-primary">*</span>
            </label>
            <input
              id="data"
              type="date"
              value={data}
              max={hojeISO()}
              onChange={(e) => setData(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="hidden md:block" />

          {TESTES.map((t) => (
            <div key={t.id}>
              <label htmlFor={t.id} className="mb-1.5 block text-xs font-medium text-foreground">
                {t.label} <span className="text-muted-foreground">({t.unit})</span>
              </label>
              <input
                id={t.id}
                type="text"
                inputMode="decimal"
                placeholder={t.ph}
                value={valores[t.id]}
                onChange={(e) => setValores((v) => ({ ...v, [t.id]: e.target.value }))}
                className={inputCls}
              />
            </div>
          ))}

          <div className="md:col-span-2">
            <label htmlFor="obs" className="mb-1.5 block text-xs font-medium">
              Observações
            </label>
            <textarea
              id="obs"
              rows={3}
              placeholder="Condições do teste, como você se sentiu, etc."
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-border pt-6">
          <button
            type="button"
            onClick={limpar}
            className="rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            Limpar
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98]"
          >
            <Save className="h-4 w-4" />
            Salvar avaliação
          </button>
        </div>
      </form>
    </AppShell>
  );
}
