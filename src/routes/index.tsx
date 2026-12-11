import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Vazio } from "@/components/vazio";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ClipboardList,
  Dumbbell,
  LineChart as LineChartIcon,
  Minus,
  Scale,
} from "lucide-react";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";
import { useAuth } from "@/lib/auth";
import { useDados } from "@/lib/data";
import {
  TESTES,
  classificarImc,
  fmtDataCurta,
  fmtDataNumerica,
  fmtNum,
  type TesteId,
} from "@/lib/testes";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · PROAF | IFFar" },
      {
        name: "description",
        content:
          "Painel do aluno no PROAF — resumo das suas avaliações físicas e evolução de desempenho.",
      },
    ],
  }),
  component: Dashboard,
});

function Delta({ valor, casas }: { valor: number; casas: number }) {
  const Icon = valor > 0 ? ArrowUpRight : valor < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      <Icon className="h-3 w-3" />
      {valor > 0 ? "+" : ""}
      {fmtNum(valor, casas)}
    </span>
  );
}

function Dashboard() {
  const { aluno } = useAuth();
  const { medidas, avaliacoes } = useDados();
  const [escolhido, setEscolhido] = useState<TesteId | null>(null);

  const ultimaMedida = medidas.at(-1);
  const medidaAnterior = medidas.at(-2);
  const ultimaAvaliacao = avaliacoes.at(-1);

  const testesComDados = TESTES.filter((t) => avaliacoes.some((a) => a.resultados[t.id] != null));
  const testeAtual = testesComDados.find((t) => t.id === escolhido) ?? testesComDados[0] ?? null;

  const serieImc = medidas.map((m) => ({ data: fmtDataCurta(m.data), valor: m.imc }));
  const serieTeste = testeAtual
    ? avaliacoes
        .filter((a) => a.resultados[testeAtual.id] != null)
        .map((a) => ({ data: fmtDataCurta(a.data), valor: a.resultados[testeAtual.id] as number }))
    : [];

  const cards = [
    {
      label: "IMC atual",
      value: ultimaMedida ? fmtNum(ultimaMedida.imc, 1) : "—",
      hint: ultimaMedida ? classificarImc(ultimaMedida.imc).label : "Registre peso e altura",
      icon: Activity,
      delta:
        ultimaMedida && medidaAnterior
          ? { v: ultimaMedida.imc - medidaAnterior.imc, casas: 1 }
          : null,
    },
    {
      label: "Peso atual",
      value: ultimaMedida ? `${fmtNum(ultimaMedida.pesoKg, 1)} kg` : "—",
      hint: ultimaMedida
        ? `Altura: ${fmtNum(ultimaMedida.alturaCm, 1)} cm`
        : "Nenhuma medida ainda",
      icon: Scale,
      delta:
        ultimaMedida && medidaAnterior
          ? { v: ultimaMedida.pesoKg - medidaAnterior.pesoKg, casas: 1 }
          : null,
    },
    {
      label: "Avaliações realizadas",
      value: String(avaliacoes.length),
      hint: avaliacoes.length === 0 ? "Nenhuma avaliação ainda" : "Testes físicos registrados",
      icon: ClipboardList,
      delta: null,
    },
    {
      label: "Última avaliação",
      value: ultimaAvaliacao ? fmtDataNumerica(ultimaAvaliacao.data) : "—",
      hint: ultimaAvaliacao ? "Data do último teste" : "Nenhuma avaliação ainda",
      icon: Calendar,
      delta: null,
    },
  ];

  const linhas = TESTES.map((t) => {
    const registros = avaliacoes.filter((a) => a.resultados[t.id] != null);
    const ultimo = registros.at(-1);
    const anterior = registros.at(-2);
    const v = ultimo ? (ultimo.resultados[t.id] as number) : null;
    const v0 = anterior ? (anterior.resultados[t.id] as number) : null;
    const diff = v != null && v0 != null ? v - v0 : null;
    return { t, v, v0, diff, data: ultimo?.data ?? null };
  });

  return (
    <AppShell title="Dashboard">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Bem-vindo,</p>
          <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">{aluno?.nome}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {medidas.length + avaliacoes.length === 0
              ? "Seus dados começam zerados e aparecem aqui conforme você registra peso, altura e desempenho."
              : "Resumo das suas medidas e avaliações físicas."}
          </p>
        </div>
        <Link
          to="/adicionar-desempenho"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-[0.98]"
        >
          <Dumbbell className="h-4 w-4" />
          Nova avaliação
        </Link>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="card-surface p-5 transition hover:shadow-lg hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                {s.delta && <Delta valor={s.delta.v} casas={s.delta.casas} />}
              </div>
              <div className="mt-4 text-2xl font-bold tracking-tight">{s.value}</div>
              <div className="text-xs font-medium text-muted-foreground">{s.label}</div>
              <div className="mt-1 text-[11px] text-muted-foreground/80">{s.hint}</div>
            </div>
          );
        })}
      </div>

      {/* Gráficos */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold">Evolução do IMC</h2>
            <p className="text-xs text-muted-foreground">Cada ponto é uma medida registrada</p>
          </div>
          {serieImc.length === 0 ? (
            <Vazio
              icon={LineChartIcon}
              titulo="Nenhuma medida registrada"
              texto="Registre seu peso e altura para ver o IMC evoluir aqui."
              acao={{ to: "/peso-altura", label: "Registrar peso e altura" }}
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={serieImc}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(0 0% 92%)" />
                  <XAxis dataKey="data" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    domain={["dataMin - 2", "dataMax + 2"]}
                    tickFormatter={(v: number) => fmtNum(v, 1)}
                  />
                  <Tooltip
                    formatter={(v) => [fmtNum(Number(v), 1), "IMC"]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="valor"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "var(--primary)" }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card-surface p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Evolução por teste</h2>
              <p className="text-xs text-muted-foreground">
                {testeAtual
                  ? `${testeAtual.label} (${testeAtual.unit})`
                  : "Escolha um teste depois de registrar"}
              </p>
            </div>
            {testesComDados.length > 0 && (
              <>
                <label htmlFor="teste-grafico" className="sr-only">
                  Teste exibido no gráfico
                </label>
                <select
                  id="teste-grafico"
                  value={testeAtual?.id ?? ""}
                  onChange={(e) => setEscolhido(e.target.value as TesteId)}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
                >
                  {testesComDados.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          {!testeAtual ? (
            <Vazio
              icon={ClipboardList}
              titulo="Nenhum desempenho registrado"
              texto="Lance os resultados dos seus testes físicos para acompanhar a evolução."
              acao={{ to: "/adicionar-desempenho", label: "Adicionar desempenho" }}
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={serieTeste}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(0 0% 92%)" />
                  <XAxis dataKey="data" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    domain={["dataMin - 1", "dataMax + 1"]}
                    tickFormatter={(v: number) => fmtNum(v, 1)}
                  />
                  <Tooltip
                    formatter={(v) => [`${fmtNum(Number(v))} ${testeAtual.unit}`, testeAtual.curto]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="valor"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "var(--primary)" }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tabela por teste */}
      <div className="mt-6 card-surface overflow-hidden">
        <div className="p-5">
          <h2 className="text-base font-semibold">Seus resultados por teste</h2>
          <p className="text-xs text-muted-foreground">Último resultado comparado com o anterior</p>
        </div>
        {avaliacoes.length === 0 ? (
          <div className="px-5 pb-5">
            <Vazio
              icon={ClipboardList}
              titulo="Ainda não há resultados"
              texto="Assim que você registrar uma avaliação, cada teste aparece aqui."
              acao={{ to: "/adicionar-desempenho", label: "Adicionar desempenho" }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-t border-border bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Teste</th>
                  <th className="px-5 py-3 text-left font-medium">Último</th>
                  <th className="px-5 py-3 text-left font-medium">Anterior</th>
                  <th className="px-5 py-3 text-left font-medium">Variação</th>
                  <th className="px-5 py-3 text-left font-medium">Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map(({ t, v, v0, diff }) => {
                  const melhorou =
                    diff == null || diff === 0 ? null : t.melhor === "maior" ? diff > 0 : diff < 0;
                  return (
                    <tr key={t.id} className="border-t border-border transition hover:bg-muted/30">
                      <td className="px-5 py-3 font-medium">{t.label}</td>
                      <td className="px-5 py-3 font-semibold">
                        {v != null ? `${fmtNum(v)} ${t.unit}` : "—"}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {v0 != null ? `${fmtNum(v0)} ${t.unit}` : "—"}
                      </td>
                      <td
                        className={
                          "px-5 py-3 font-medium " +
                          (melhorou == null
                            ? "text-muted-foreground"
                            : melhorou
                              ? "text-success"
                              : "text-destructive")
                        }
                      >
                        {diff == null ? "—" : `${diff > 0 ? "+" : ""}${fmtNum(diff)}`}
                      </td>
                      <td className="px-5 py-3">
                        {v == null ? (
                          <span className="text-xs text-muted-foreground">Sem registro</span>
                        ) : diff == null ? (
                          <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Primeiro registro
                          </span>
                        ) : (
                          <span
                            className={
                              "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium " +
                              (melhorou == null
                                ? "bg-muted text-muted-foreground"
                                : melhorou
                                  ? "bg-success/10 text-success"
                                  : "bg-warning/15 text-warning-foreground")
                            }
                          >
                            {melhorou == null ? "Manteve" : melhorou ? "Melhorou" : "Piorou"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
