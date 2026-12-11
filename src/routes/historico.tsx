import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Vazio } from "@/components/vazio";
import { Calendar, ClipboardList, History as HistoryIcon, Scale } from "lucide-react";
import { useDados } from "@/lib/data";
import { TESTES, anoDe, classificarImc, fmtData, fmtNum } from "@/lib/testes";

export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { title: "Histórico de testes · PROAF" },
      {
        name: "description",
        content: "Acompanhe a evolução das suas avaliações físicas ao longo do tempo.",
      },
    ],
  }),
  component: History,
});

type Item =
  | { tipo: "medida"; id: string; data: string; pesoKg: number; alturaCm: number; imc: number }
  | {
      tipo: "avaliacao";
      id: string;
      data: string;
      resultados: Record<string, number>;
      obs: string;
    };

function History() {
  const { medidas, avaliacoes } = useDados();

  const itens: Item[] = [
    ...medidas.map((m) => ({ tipo: "medida" as const, ...m })),
    ...avaliacoes.map((a) => ({
      tipo: "avaliacao" as const,
      id: a.id,
      data: a.data,
      resultados: a.resultados as Record<string, number>,
      obs: a.observacoes,
    })),
  ].sort((x, y) => y.data.localeCompare(x.data));

  const porAno = new Map<string, Item[]>();
  for (const it of itens) {
    const ano = anoDe(it.data);
    porAno.set(ano, [...(porAno.get(ano) ?? []), it]);
  }

  return (
    <AppShell title="Histórico de testes">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Histórico de testes físicos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Medidas e avaliações que você registrou, da mais recente para a mais antiga.
        </p>
      </div>

      {itens.length === 0 ? (
        <div className="card-surface p-6">
          <Vazio
            icon={HistoryIcon}
            titulo="Seu histórico está vazio"
            texto="Cada medida ou avaliação que você salvar aparece aqui, organizada por ano."
            acao={{ to: "/adicionar-desempenho", label: "Adicionar desempenho" }}
          />
        </div>
      ) : (
        <div className="space-y-8">
          {[...porAno.entries()].map(([ano, lista]) => (
            <section key={ano}>
              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {ano.slice(2)}
                </div>
                <h2 className="text-lg font-semibold">{ano}</h2>
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">
                  {lista.length} {lista.length === 1 ? "registro" : "registros"}
                </span>
              </div>

              <div className="relative space-y-3 border-l-2 border-border pl-6">
                {lista.map((it) => (
                  <div key={`${it.tipo}-${it.id}`} className="relative">
                    <div className="absolute -left-[29px] top-6 h-3 w-3 rounded-full border-2 border-background bg-primary shadow" />
                    <div className="card-surface p-5 transition hover:shadow-lg hover:-translate-y-0.5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                            {it.tipo === "medida" ? (
                              <Scale className="h-4 w-4" />
                            ) : (
                              <ClipboardList className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold">
                              {it.tipo === "medida" ? "Medida corporal" : "Avaliação de desempenho"}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {fmtData(it.data)}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {it.tipo === "medida" ? (
                            <>
                              <Stat label="Peso" value={`${fmtNum(it.pesoKg, 1)} kg`} />
                              <Stat label="Altura" value={`${fmtNum(it.alturaCm, 1)} cm`} />
                              <Stat label="IMC" value={fmtNum(it.imc, 1)} accent />
                              <span
                                className={
                                  "rounded-full px-2.5 py-1 text-[11px] font-medium " +
                                  classificarImc(it.imc).color
                                }
                              >
                                {classificarImc(it.imc).label}
                              </span>
                            </>
                          ) : (
                            TESTES.filter((t) => it.resultados[t.id] != null).map((t) => (
                              <Stat
                                key={t.id}
                                label={t.curto}
                                value={`${fmtNum(it.resultados[t.id])} ${abreviar(t.unit)}`}
                              />
                            ))
                          )}
                        </div>
                      </div>
                      {it.tipo === "avaliacao" && it.obs && (
                        <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                          {it.obs}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </AppShell>
  );
}

function abreviar(unit: string) {
  return unit === "repetições" ? "rep" : unit === "segundos" ? "s" : unit === "metros" ? "m" : unit;
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className={
        "rounded-lg border px-3 py-1.5 text-right " +
        (accent ? "border-primary/20 bg-primary/5" : "border-border bg-muted/40")
      }
    >
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={"text-sm font-bold tabular-nums " + (accent ? "text-primary" : "")}>
        {value}
      </div>
    </div>
  );
}
