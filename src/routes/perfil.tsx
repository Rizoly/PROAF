import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { BookOpen, GraduationCap, Hash, IdCard, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDados } from "@/lib/data";
import { classificarImc, fmtNum } from "@/lib/testes";
import { iniciais, onlyDigits } from "@/lib/validators";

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
  return (
    <AppShell title="Meu perfil">
      <PerfilConteudo />
    </AppShell>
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
