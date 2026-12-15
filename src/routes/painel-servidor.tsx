import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  ChevronRight,
  LogOut,
  UserRound,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { TESTES, fmtNum } from "@/lib/testes";
import { iniciais } from "@/lib/validators";

type Turma = { id: string; curso: string; ano: number };
type Estudante = { id: string; nome: string; matricula: string | null };
type Medida = { user_id: string; data: string; imc: number };
type Avaliacao = { user_id: string; data: string; resultados: Record<string, number> };

export const Route = createFileRoute("/painel-servidor")({
  head: () => ({
    meta: [
      { title: "Painel do servidor · PROAF | IFFar" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PainelServidor,
});

function PainelServidor() {
  const { aluno, pronto, sair } = useAuth();
  const navigate = useNavigate();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [turmaId, setTurmaId] = useState("");
  const [alunos, setAlunos] = useState<Estudante[]>([]);
  const [medidas, setMedidas] = useState<Medida[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [alunoId, setAlunoId] = useState("");
  const [tipoGraficoImc, setTipoGraficoImc] = useState<"linha" | "barra">("linha");
  const [tipoGraficoTeste, setTipoGraficoTeste] = useState<"linha" | "barra">("linha");
  const [testeGrafico, setTesteGrafico] = useState<(typeof TESTES)[number]["id"]>("flexao");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const admin = aluno?.papel === "admin";

  useEffect(() => {
    if (!pronto) return;
    if (!aluno) navigate({ to: "/login-servidor" });
    else if (aluno.papel === "aluno") navigate({ to: "/" });
  }, [pronto, aluno, navigate]);

  const carregarTurmas = useCallback(async () => {
    if (!aluno || (aluno.papel !== "admin" && aluno.papel !== "professor")) return;
    setCarregando(true);
    setErro("");
    const [turmasResult, acessosResult] = await Promise.all([
      supabase.from("turmas").select("id, curso, ano").order("curso").order("ano"),
      aluno.papel === "professor"
        ? supabase.from("professor_turmas").select("turma_id").eq("professor_id", aluno.id)
        : Promise.resolve({ data: null, error: null }),
    ]);
    if (turmasResult.error || acessosResult.error) {
      setErro(
        "Não foi possível carregar suas turmas. Confira a conexão e as permissões do Supabase.",
      );
      setTurmas([]);
      setCarregando(false);
      return;
    }
    const todas = (turmasResult.data ?? []) as Turma[];
    const ids = new Set(
      (acessosResult.data ?? []).map((item: { turma_id: string }) => item.turma_id),
    );
    const visiveis = admin ? todas : todas.filter((turma) => ids.has(turma.id));
    setTurmas(visiveis);
    setTurmaId((atual) =>
      visiveis.some((item) => item.id === atual) ? atual : (visiveis[0]?.id ?? ""),
    );
    setCarregando(false);
  }, [aluno, admin]);

  useEffect(() => {
    void carregarTurmas();
  }, [carregarTurmas]);

  useEffect(() => {
    let ativo = true;
    async function carregarDadosTurma() {
      setAlunoId("");
      setAlunos([]);
      setMedidas([]);
      setAvaliacoes([]);
      if (!turmaId) return;
      setCarregando(true);
      setErro("");
      const { data: lista, error: erroAlunos } = await supabase
        .from("profiles")
        .select("id, nome, matricula")
        .eq("turma_id", turmaId)
        .eq("papel", "aluno")
        .order("nome");
      if (!ativo) return;
      if (erroAlunos) {
        setErro("Não foi possível carregar os alunos desta turma.");
        setCarregando(false);
        return;
      }
      const estudantes = (lista ?? []) as Estudante[];
      setAlunos(estudantes);
      const ids = estudantes.map((item) => item.id);
      if (ids.length) {
        const [m, a] = await Promise.all([
          supabase.from("medidas").select("user_id, data, imc").in("user_id", ids).order("data"),
          supabase
            .from("avaliacoes")
            .select("user_id, data, resultados")
            .in("user_id", ids)
            .order("data"),
        ]);
        if (!ativo) return;
        if (m.error || a.error) setErro("Não foi possível carregar os indicadores desta turma.");
        setMedidas((m.data ?? []) as Medida[]);
        setAvaliacoes((a.data ?? []) as Avaliacao[]);
      }
      setCarregando(false);
    }
    void carregarDadosTurma();
    return () => {
      ativo = false;
    };
  }, [turmaId]);

  const turmaAtual = turmas.find((item) => item.id === turmaId);
  const mediaImc = useMemo(() => {
    const ultimaPorAluno = new Map<string, Medida>();
    for (const medida of medidas) ultimaPorAluno.set(medida.user_id, medida);
    const valores = [...ultimaPorAluno.values()]
      .map((item) => Number(item.imc))
      .filter(Number.isFinite);
    return valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
  }, [medidas]);
  const registrosTeste = avaliacoes.reduce(
    (total, item) => total + Object.keys(item.resultados ?? {}).length,
    0,
  );
  const serieImc = useMemo(() => {
    const porData = new Map<string, { soma: number; quantidade: number }>();
    for (const item of medidas) {
      const ponto = porData.get(item.data) ?? { soma: 0, quantidade: 0 };
      ponto.soma += Number(item.imc);
      ponto.quantidade += 1;
      porData.set(item.data, ponto);
    }
    return [...porData]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([data, ponto]) => ({
        data: new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR"),
        valor: ponto.soma / ponto.quantidade,
      }));
  }, [medidas]);
  const serieTestes = useMemo(() => {
    const porData = new Map<string, { soma: number; quantidade: number }>();
    for (const avaliacao of avaliacoes) {
      const valor = avaliacao.resultados?.[testeGrafico];
      if (valor == null) continue;
      const ponto = porData.get(avaliacao.data) ?? { soma: 0, quantidade: 0 };
      ponto.soma += Number(valor);
      ponto.quantidade += 1;
      porData.set(avaliacao.data, ponto);
    }
    return [...porData]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([data, ponto]) => ({
        data: new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR"),
        valor: ponto.soma / ponto.quantidade,
      }));
  }, [avaliacoes, testeGrafico]);
  const testeAtual = TESTES.find((item) => item.id === testeGrafico)!;

  if (!pronto || !aluno || aluno.papel === "aluno")
    return <main className="min-h-screen bg-black" />;
  const selecionado = alunos.find((item) => item.id === alunoId);
  const avaliacoesAluno = avaliacoes.filter((item) => item.user_id === alunoId);
  const medidasAluno = medidas.filter((item) => item.user_id === alunoId);
  const serieDetalhe = TESTES.map((teste) => {
    const valores = avaliacoesAluno.flatMap((a) =>
      a.resultados[teste.id] == null ? [] : [Number(a.resultados[teste.id])],
    );
    return {
      nome: teste.curto,
      valor: valores.length ? valores.at(-1) : null,
      unidade: teste.unit,
    };
  }).filter((item) => item.valor != null);
  const comparativoTestes = TESTES.map((teste) => {
    const ultimos = new Map<string, number>();
    for (const avaliacao of avaliacoes) {
      const valor = avaliacao.resultados?.[teste.id];
      if (valor != null) ultimos.set(avaliacao.user_id, Number(valor));
    }
    const valoresTurma = [...ultimos.values()];
    const valoresAluno = avaliacoesAluno.flatMap((avaliacao) => {
      const valor = avaliacao.resultados?.[teste.id];
      return valor == null ? [] : [Number(valor)];
    });
    return {
      teste: teste.curto,
      unidade: teste.unit,
      aluno: valoresAluno.at(-1) ?? null,
      turma: valoresTurma.length
        ? valoresTurma.reduce((soma, valor) => soma + valor, 0) / valoresTurma.length
        : null,
      menorEMelhor: teste.melhor === "menor",
    };
  });

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 flex h-16 items-center border-b border-border bg-background/90 px-4 backdrop-blur lg:px-8">
        <Link to="/painel-servidor" className="text-sm font-bold tracking-wide">
          PROAF · IFFar
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-right sm:block">
            <b className="block text-xs">{aluno.nome}</b>
            <small className="text-muted-foreground">{admin ? "Administrador" : "Professor"}</small>
          </span>
          <Link
            to="/perfil"
            aria-label="Meu perfil"
            title="Meu perfil"
            className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary hover:ring-2 hover:ring-primary/30"
          >
            {iniciais(aluno.nome)}
          </Link>
          <button
            onClick={() => void sair()}
            aria-label="Sair"
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 lg:px-8">
        <div>
          <p className="text-sm text-muted-foreground">Olá,</p>
          <h1 className="text-3xl font-bold tracking-tight">{aluno.nome}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {admin
              ? "Visão geral de todas as turmas do PROAF."
              : "Acompanhe as turmas às quais você está vinculado."}
          </p>
        </div>
        {erro && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {erro}
          </p>
        )}
        {alunoId && selecionado ? (
          <>
            <button
              onClick={() => setAlunoId("")}
              className="inline-flex items-center gap-2 text-sm font-medium text-primary"
            >
              <ArrowLeft className="h-4 w-4" /> Voltar à turma
            </button>
            <div className="card-surface p-6">
              <p className="text-sm text-muted-foreground">Aluno</p>
              <h2 className="text-2xl font-bold">{selecionado.nome}</h2>
              <p className="text-sm text-muted-foreground">
                Matrícula {selecionado.matricula || "não informada"} · {turmaAtual?.curso} ·{" "}
                {turmaAtual?.ano}º ano
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Indicador
                titulo="IMC médio registrado"
                valor={
                  medidasAluno.length
                    ? fmtNum(
                        medidasAluno.reduce((s, m) => s + Number(m.imc), 0) / medidasAluno.length,
                        1,
                      )
                    : "—"
                }
                icon={<Activity />}
              />
              <Indicador
                titulo="Avaliações"
                valor={String(avaliacoesAluno.length)}
                icon={<BookOpen />}
              />
              <Indicador
                titulo="Testes registrados"
                valor={String(
                  avaliacoesAluno.reduce((s, a) => s + Object.keys(a.resultados ?? {}).length, 0),
                )}
                icon={<BarChart3 />}
              />
            </div>
            <section className="card-surface p-5">
              <h3 className="mb-4 font-semibold">Último resultado por teste</h3>
              {serieDetalhe.length ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={serieDetalhe}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="nome" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="valor" fill="var(--primary)" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Este aluno ainda não registrou testes físicos.
                </p>
              )}
            </section>
            <section className="card-surface overflow-hidden">
              <div className="border-b border-border p-5">
                <h3 className="font-semibold">Comparativo com a turma</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Resultado mais recente do aluno comparado à média dos resultados mais recentes de
                  cada aluno da turma.
                </p>
              </div>
              {comparativoTestes.some((item) => item.aluno != null) ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-sm">
                    <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="px-5 py-3">Teste</th>
                        <th className="px-5 py-3">Aluno</th>
                        <th className="px-5 py-3">Média da turma</th>
                        <th className="px-5 py-3">Comparação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparativoTestes.map((item) => {
                        if (item.aluno == null) return null;
                        const diferenca = item.turma == null ? null : item.aluno - item.turma;
                        const melhor =
                          diferenca == null
                            ? null
                            : item.menorEMelhor
                              ? diferenca <= 0
                              : diferenca >= 0;
                        return (
                          <tr key={item.teste} className="border-t border-border">
                            <td className="px-5 py-3 font-medium">{item.teste}</td>
                            <td className="px-5 py-3">
                              {fmtNum(item.aluno)} {item.unidade}
                            </td>
                            <td className="px-5 py-3">
                              {item.turma == null ? "—" : `${fmtNum(item.turma)} ${item.unidade}`}
                            </td>
                            <td
                              className={`px-5 py-3 ${melhor == null ? "text-muted-foreground" : melhor ? "text-success" : "text-warning-foreground"}`}
                            >
                              {diferenca == null
                                ? "Sem referência"
                                : melhor
                                  ? "Acima da média"
                                  : "Abaixo da média"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-5 text-sm text-muted-foreground">
                  Este aluno ainda não tem resultados para comparar.
                </p>
              )}
            </section>
          </>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {turmas.map((turma) => (
                <button
                  key={turma.id}
                  onClick={() => setTurmaId(turma.id)}
                  className={`card-surface flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${turma.id === turmaId ? "ring-2 ring-primary" : ""}`}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <BookOpen className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm">{turma.curso}</b>
                    <small className="text-muted-foreground">{turma.ano}º ano</small>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </section>
            {!carregando && !turmas.length && !erro && (
              <div className="card-surface p-8 text-center">
                <BookOpen className="mx-auto mb-3 h-8 w-8 text-primary" />
                <h2 className="font-semibold">Nenhuma turma vinculada</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Acesse Meu perfil e marque as turmas em “Dou aula para”.
                </p>
                <Link
                  to="/perfil"
                  className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                >
                  Configurar turmas
                </Link>
              </div>
            )}
            {turmaAtual && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Turma selecionada</p>
                    <h2 className="text-2xl font-bold">
                      {turmaAtual.curso} · {turmaAtual.ano}º ano
                    </h2>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Indicador
                    titulo="IMC médio atual"
                    valor={mediaImc == null ? "—" : fmtNum(mediaImc, 1)}
                    icon={<Activity />}
                  />
                  <Indicador
                    titulo="Alunos na turma"
                    valor={String(alunos.length)}
                    icon={<UserRound />}
                  />
                  <Indicador
                    titulo="Testes registrados"
                    valor={String(registrosTeste)}
                    icon={<BarChart3 />}
                  />
                </div>
                <section className="card-surface p-5">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Evolução do IMC médio</h3>
                      <p className="text-xs text-muted-foreground">
                        Média calculada a partir das medidas registradas pelos alunos.
                      </p>
                    </div>
                    <ChartToggle type={tipoGraficoImc} onChange={setTipoGraficoImc} />
                  </div>
                  {carregando ? (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      Carregando dados da turma…
                    </p>
                  ) : serieImc.length ? (
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        {tipoGraficoImc === "linha" ? (
                          <LineChart data={serieImc}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="data" />
                            <YAxis domain={["dataMin - 1", "dataMax + 1"]} />
                            <Tooltip />
                            <Line
                              type="monotone"
                              dataKey="valor"
                              name="IMC médio"
                              stroke="var(--primary)"
                              strokeWidth={3}
                              dot={{ r: 4 }}
                            />
                          </LineChart>
                        ) : (
                          <BarChart data={serieImc}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="data" />
                            <YAxis domain={["dataMin - 1", "dataMax + 1"]} />
                            <Tooltip />
                            <Bar
                              dataKey="valor"
                              name="IMC médio"
                              fill="var(--primary)"
                              radius={[5, 5, 0, 0]}
                            />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      Ainda não há medidas de IMC nesta turma.
                    </p>
                  )}
                </section>
                <section className="card-surface p-5">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Médias dos testes físicos</h3>
                      <p className="text-xs text-muted-foreground">
                        Média dos resultados registrados por data · {testeAtual.unit}
                      </p>
                    </div>
                    <label className="text-xs text-muted-foreground">
                      Teste{" "}
                      <select
                        value={testeGrafico}
                        onChange={(event) =>
                          setTesteGrafico(event.target.value as typeof testeGrafico)
                        }
                        className="ml-2 h-9 rounded-lg border border-input bg-background px-2 text-foreground"
                      >
                        {TESTES.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <ChartToggle type={tipoGraficoTeste} onChange={setTipoGraficoTeste} />
                  </div>
                  {serieTestes.length ? (
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        {tipoGraficoTeste === "linha" ? (
                          <LineChart data={serieTestes}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="data" />
                            <YAxis />
                            <Tooltip
                              formatter={(value) => [
                                `${fmtNum(Number(value))} ${testeAtual.unit}`,
                                testeAtual.curto,
                              ]}
                            />
                            <Line
                              type="monotone"
                              dataKey="valor"
                              name={`Média · ${testeAtual.curto}`}
                              stroke="var(--primary)"
                              strokeWidth={3}
                              dot={{ r: 4 }}
                            />
                          </LineChart>
                        ) : (
                          <BarChart data={serieTestes}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="data" />
                            <YAxis />
                            <Tooltip
                              formatter={(value) => [
                                `${fmtNum(Number(value))} ${testeAtual.unit}`,
                                testeAtual.curto,
                              ]}
                            />
                            <Bar
                              dataKey="valor"
                              name={`Média · ${testeAtual.curto}`}
                              fill="var(--primary)"
                              radius={[5, 5, 0, 0]}
                            />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      Ainda não há resultados de {testeAtual.label.toLowerCase()} nesta turma.
                    </p>
                  )}
                </section>
                <section className="card-surface overflow-hidden">
                  <div className="p-5">
                    <h3 className="font-semibold">Alunos da turma</h3>
                    <p className="text-xs text-muted-foreground">
                      Clique em um aluno para abrir o resumo individual.
                    </p>
                  </div>
                  {alunos.length ? (
                    <div className="divide-y divide-border">
                      {alunos.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setAlunoId(item.id)}
                          className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-muted/40"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {iniciais(item.nome)}
                          </span>
                          <span className="flex-1">
                            <b className="block text-sm">{item.nome}</b>
                            <small className="text-muted-foreground">
                              Matrícula {item.matricula || "não informada"}
                            </small>
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="px-5 pb-5 text-sm text-muted-foreground">
                      Nenhum aluno cadastrado nesta turma.
                    </p>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function Indicador({ titulo, valor, icon }: { titulo: string; valor: string; icon: ReactNode }) {
  return (
    <article className="card-surface p-5">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </span>
      <strong className="mt-4 block text-2xl">{valor}</strong>
      <span className="text-xs text-muted-foreground">{titulo}</span>
    </article>
  );
}

function ChartToggle({
  type,
  onChange,
}: {
  type: "linha" | "barra";
  onChange: (value: "linha" | "barra") => void;
}) {
  return (
    <div
      className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
      aria-label="Tipo de gráfico"
    >
      <button
        type="button"
        aria-pressed={type === "linha"}
        onClick={() => onChange("linha")}
        className={`rounded-md px-3 py-1.5 text-xs ${type === "linha" ? "bg-background text-primary shadow-sm" : "text-muted-foreground"}`}
      >
        Linha
      </button>
      <button
        type="button"
        aria-pressed={type === "barra"}
        onClick={() => onChange("barra")}
        className={`rounded-md px-3 py-1.5 text-xs ${type === "barra" ? "bg-background text-primary shadow-sm" : "text-muted-foreground"}`}
      >
        Barras
      </button>
    </div>
  );
}
