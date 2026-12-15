import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ArrowLeft, BookOpen, Check, GraduationCap, Hash, IdCard, Mail, Save } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDados } from "@/lib/data";
import { classificarImc, fmtNum } from "@/lib/testes";
import { iniciais, onlyDigits } from "@/lib/validators";
import { supabase } from "@/lib/supabase";

const CURSOS = ["Administração", "Agropecuária", "Alimentos", "Informática"];

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil · PROAF" },
      { name: "description", content: "Visualize seus dados pessoais no PROAF." },
    ],
  }),
  component: Profile,
});

/** Mostra só os dígitos do meio do CPF: ***.456.789-** */
function cpfOculto(cpf: string) {
  const d = onlyDigits(cpf);
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : "Não informado";
}

function Profile() {
  const { aluno } = useAuth();
  if (aluno && aluno.papel !== "aluno") return <PerfilServidor />;
  return (
    <AppShell title="Meu perfil">
      <PerfilConteudo />
    </AppShell>
  );
}

function PerfilServidor() {
  const { aluno } = useAuth();
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [catalogo, setCatalogo] = useState<{ id: string; curso: string; ano: number }[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      if (!aluno || aluno.papel !== "professor") {
        setCarregando(false);
        return;
      }
      const [vinculos, turmas] = await Promise.all([
        supabase.from("professor_turmas").select("turma_id").eq("professor_id", aluno.id),
        supabase.from("turmas").select("id, curso, ano").order("curso").order("ano"),
      ]);
      if (!ativo) return;
      if (vinculos.error || turmas.error)
        setErro(
          "Não foi possível carregar suas turmas. Aplique a atualização do banco de dados no Supabase.",
        );
      else {
        setSelecionadas((vinculos.data ?? []).map((item) => item.turma_id));
        setCatalogo((turmas.data ?? []) as { id: string; curso: string; ano: number }[]);
      }
      setCarregando(false);
    }
    void carregar();
    return () => {
      ativo = false;
    };
  }, [aluno]);

  async function salvarTurmas() {
    setSalvando(true);
    setErro("");
    setSalvo(false);
    const { error } = await supabase.rpc("proaf_atualizar_turmas_professor", {
      p_turmas: selecionadas,
    });
    if (error)
      setErro(
        "Não foi possível salvar. Verifique se a atualização SQL do PROAF já foi aplicada no Supabase.",
      );
    else setSalvo(true);
    setSalvando(false);
  }

  if (!aluno) return null;
  return (
    <main className="min-h-screen bg-background">
      <header className="flex h-16 items-center border-b border-border px-4 lg:px-8">
        <Link
          to="/painel-servidor"
          className="inline-flex items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao painel
        </Link>
        <Link
          to="/perfil"
          aria-label="Meu perfil"
          className="ml-auto grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary"
        >
          {iniciais(aluno.nome)}
        </Link>
      </header>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div>
          <p className="text-sm text-muted-foreground">
            Conta de {aluno.papel === "admin" ? "administrador" : "professor"}
          </p>
          <h1 className="text-3xl font-bold">Meu perfil</h1>
        </div>
        <section className="card-surface p-6">
          <h2 className="text-lg font-semibold">Informações pessoais</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Info icon={Mail} label="E-mail" value={aluno.email} />
            <Info icon={IdCard} label="CPF" value={cpfOculto(aluno.cpf)} />
            <Info icon={GraduationCap} label="Nome completo" value={aluno.nome} />
          </div>
        </section>
        {aluno.papel === "professor" && (
          <section className="card-surface p-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Dou aula para:</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Selecione os cursos e anos que você atende. As turmas escolhidas aparecerão no seu
                painel.
              </p>
            </div>
            {carregando ? (
              <p className="text-sm text-muted-foreground">Carregando suas turmas…</p>
            ) : (
              <div className="space-y-3">
                {CURSOS.map((curso) => (
                  <details
                    key={curso}
                    className="rounded-xl border border-border bg-background px-4"
                  >
                    <summary className="cursor-pointer py-4 text-sm font-semibold">{curso}</summary>
                    <div className="grid gap-2 border-t border-border pb-4 pt-3 sm:grid-cols-3">
                      {[1, 2, 3].map((ano) => {
                        const id =
                          catalogo.find((item) => item.curso === curso && item.ano === ano)?.id ??
                          "";
                        return (
                          <label
                            key={`${curso}-${ano}`}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                          >
                            <input
                              type="checkbox"
                              disabled={!id}
                              checked={id ? selecionadas.includes(id) : false}
                              onChange={(event) =>
                                setSelecionadas((atuais) =>
                                  event.target.checked
                                    ? [...atuais, id]
                                    : atuais.filter((value) => value !== id),
                                )
                              }
                            />
                            {ano}º ano
                          </label>
                        );
                      })}
                    </div>
                  </details>
                ))}
              </div>
            )}
            {erro && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
              >
                {erro}
              </p>
            )}
            {salvo && (
              <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-success">
                <Check className="h-4 w-4" /> Turmas salvas.
              </p>
            )}
            <button
              disabled={carregando || salvando}
              onClick={() => void salvarTurmas()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {salvando ? "Salvando…" : "Salvar turmas"}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

// O AppShell só mostra o conteúdo quando existe sessão, então `aluno` nunca é nulo aqui dentro.
function PerfilConteudo() {
  const { aluno } = useAuth();
  const { medidas, avaliacoes } = useDados();
  const ultima = medidas.at(-1);

  if (!aluno) return null;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Meu perfil</h1>
        <p className="mt-1 text-sm text-muted-foreground">Suas informações cadastradas no PROAF.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-surface p-6 text-center lg:col-span-1">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-hover text-3xl font-bold text-primary-foreground shadow-lg">
            {iniciais(aluno.nome)}
          </div>
          <h2 className="mt-4 text-lg font-bold">{aluno.nome}</h2>
          <p className="text-xs text-muted-foreground">
            {aluno.matricula ? `Matrícula ${aluno.matricula}` : "Matrícula não informada"}
          </p>
          <span className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Aluno · IFFar
          </span>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-border pt-6">
            <Metric label="Avaliações" value={String(avaliacoes.length)} />
            <Metric label="IMC" value={ultima ? fmtNum(ultima.imc, 1) : "—"} />
            <Metric label="Medidas" value={String(medidas.length)} />
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-2 lg:p-8">
          <h3 className="mb-6 text-base font-semibold">Informações pessoais</h3>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Info icon={Mail} label="E-mail institucional" value={aluno.email} />
            <Info icon={Hash} label="Matrícula" value={aluno.matricula || "Não informada"} />
            <Info icon={IdCard} label="CPF" value={cpfOculto(aluno.cpf)} />
            <Info icon={BookOpen} label="Curso" value={aluno.curso || "Não informado"} />
            <Info
              icon={GraduationCap}
              label="Ano do ensino médio"
              value={aluno.ano ? `${aluno.ano}º ano` : "Não informado"}
            />
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <h3 className="mb-4 text-base font-semibold">Dados físicos atuais</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="Peso" value={ultima ? `${fmtNum(ultima.pesoKg, 1)} kg` : "—"} />
              <Metric label="Altura" value={ultima ? `${fmtNum(ultima.alturaCm, 1)} cm` : "—"} />
              <Metric label="IMC" value={ultima ? fmtNum(ultima.imc, 1) : "—"} />
              <Metric
                label="Classificação"
                value={ultima ? classificarImc(ultima.imc).label : "—"}
                small
              />
            </div>
            {!ultima && (
              <p className="mt-3 text-xs text-muted-foreground">
                Ainda não há medidas. Registre peso e altura para preencher esta parte.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </div>
      <div className="break-all text-sm font-medium">{value}</div>
    </div>
  );
}

function Metric({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-center">
      <div className={"font-bold text-foreground " + (small ? "text-sm" : "text-lg")}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
