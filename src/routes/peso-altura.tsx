import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Vazio } from "@/components/vazio";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Save, Scale } from "lucide-react";
import { useDados } from "@/lib/data";
import { calcularImc, classificarImc, fmtData, fmtNum, hojeISO, parseNum } from "@/lib/testes";

export const Route = createFileRoute("/peso-altura")({
  head: () => ({
    meta: [
      { title: "Peso e altura · PROAF" },
      { name: "description", content: "Registre peso e altura e calcule o IMC automaticamente." },
    ],
  }),
  component: WeightHeight,
});

const inputCls =
  "h-12 w-full rounded-lg border border-input bg-background px-4 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15";

function WeightHeight() {
  const { medidas, adicionarMedida } = useDados();
  const [peso, setPeso] = useState("");
  const [altura, setAltura] = useState("");
  const [data, setData] = useState(hojeISO());
  const [saved, setSaved] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const p = parseNum(peso);
  const a = parseNum(altura);
  const pesoOk = p != null && p >= 20 && p <= 300;
  const alturaOk = a != null && a >= 100 && a <= 250;

  const imc = useMemo(
    () => (pesoOk && alturaOk ? calcularImc(p, a) : null),
    [p, a, pesoOk, alturaOk],
  );
  const info = imc ? classificarImc(imc) : null;

  async function salvar() {
    if (!pesoOk || !alturaOk || !data) return;
    setErro(null);
    setSalvando(true);
    try {
      await adicionarMedida({ data, pesoKg: p, alturaCm: a });
      setPeso("");
      setAltura("");
      setSaved(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 3500);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a medida.");
    } finally {
      setSalvando(false);
    }
  }

  const recentes = [...medidas].reverse();

  return (
    <AppShell title="Registrar peso e altura">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Peso e altura</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Informe os valores, veja o IMC na hora e salve a medida.
        </p>
      </div>

      {saved && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-4 py-3 text-sm text-success animate-in fade-in slide-in-from-top-1"
        >
          <CheckCircle2 className="h-4 w-4" />
          Medida salva. Já aparece no dashboard e no histórico.
        </div>
      )}
      {erro && (
        <div role="alert" className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {erro}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card-surface p-6 lg:col-span-3 lg:p-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="peso" className="mb-1.5 block text-xs font-medium">
                Peso (kg)
              </label>
              <input
                id="peso"
                inputMode="decimal"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                placeholder="Ex: 72,5"
                aria-invalid={peso !== "" && !pesoOk ? true : undefined}
                className={inputCls}
              />
              {peso !== "" && !pesoOk && (
                <p className="mt-1.5 text-xs text-destructive">
                  Informe um peso entre 20 e 300 kg.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="altura" className="mb-1.5 block text-xs font-medium">
                Altura (cm)
              </label>
              <input
                id="altura"
                inputMode="decimal"
                value={altura}
                onChange={(e) => setAltura(e.target.value)}
                placeholder="Ex: 178"
                aria-invalid={altura !== "" && !alturaOk ? true : undefined}
                className={inputCls}
              />
              {altura !== "" && !alturaOk && (
                <p className="mt-1.5 text-xs text-destructive">
                  Informe a altura em centímetros (entre 100 e 250).
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="data-medida" className="mb-1.5 block text-xs font-medium">
                Data da medida
              </label>
              <input
                id="data-medida"
                type="date"
                value={data}
                max={hojeISO()}
                onChange={(e) => setData(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              O IMC é calculado automaticamente a partir dos valores informados.
            </p>
            <button
              type="button"
              onClick={salvar}
              disabled={salvando}
              disabled={imc == null || !data}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-sm disabled:active:scale-100"
            >
              <Save className="h-4 w-4" />
              Salvar medida
            </button>
          </div>
        </div>

        <div className="card-surface flex flex-col items-center justify-center p-8 text-center lg:col-span-2">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <Scale className="h-6 w-6" />
          </div>
          <div className="mt-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Seu IMC
          </div>
          <div className="mt-2 text-5xl font-bold tracking-tight tabular-nums">
            {imc ? fmtNum(imc, 1) : "—"}
          </div>
          {info ? (
            <span
              className={
                "mt-4 inline-flex rounded-full px-3 py-1 text-xs font-medium " + info.color
              }
            >
              {info.label}
            </span>
          ) : (
            <span className="mt-4 text-xs text-muted-foreground">
              Preencha peso e altura para ver o resultado
            </span>
          )}
        </div>
      </div>

      <div className="mt-6 card-surface p-6">
        <h2 className="text-sm font-semibold">Medidas registradas</h2>
        <div className="mt-4">
          {recentes.length === 0 ? (
            <Vazio
              icon={Scale}
              titulo="Nenhuma medida salva ainda"
              texto="Preencha peso e altura acima e clique em “Salvar medida”."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2 text-left font-medium">Data</th>
                    <th className="py-2 text-left font-medium">Peso</th>
                    <th className="py-2 text-left font-medium">Altura</th>
                    <th className="py-2 text-left font-medium">IMC</th>
                    <th className="py-2 text-left font-medium">Classificação</th>
                  </tr>
                </thead>
                <tbody>
                  {recentes.map((m) => (
                    <tr key={m.id} className="border-t border-border">
                      <td className="py-2.5">{fmtData(m.data)}</td>
                      <td className="py-2.5 tabular-nums">{fmtNum(m.pesoKg, 1)} kg</td>
                      <td className="py-2.5 tabular-nums">{fmtNum(m.alturaCm, 1)} cm</td>
                      <td className="py-2.5 font-semibold tabular-nums">{fmtNum(m.imc, 1)}</td>
                      <td className="py-2.5">{classificarImc(m.imc).label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 card-surface p-6">
        <h2 className="text-sm font-semibold">Tabela de classificação (OMS)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2 text-left font-medium">Faixa de IMC</th>
                <th className="py-2 text-left font-medium">Classificação</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["< 18,5", "Abaixo do peso"],
                ["18,5 – 24,9", "Peso saudável"],
                ["25,0 – 29,9", "Sobrepeso"],
                ["30,0 – 34,9", "Obesidade grau I"],
                ["35,0 – 39,9", "Obesidade grau II"],
                ["≥ 40,0", "Obesidade grau III"],
              ].map(([f, c]) => (
                <tr key={f} className="border-t border-border">
                  <td className="py-2.5 font-mono text-xs">{f}</td>
                  <td className="py-2.5">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Esta é a classificação para adultos. Para menores de 18 anos, o ideal é comparar pela
          idade, o que depende da base de referência prevista no projeto.
        </p>
      </div>
    </AppShell>
  );
}
