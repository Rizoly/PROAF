import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useDados } from "@/lib/data";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações · PROAF" },
      { name: "description", content: "Gerencie sua conta e os dados deste protótipo do PROAF." },
    ],
  }),
  component: Settings,
});

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        {desc && <div className="mt-0.5 break-all text-xs text-muted-foreground">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Settings() {
  const { aluno, sair, excluirConta } = useAuth();
  const { limparDados, medidas, avaliacoes } = useDados();
  const [confirmando, setConfirmando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [confirmandoExclusaoConta, setConfirmandoExclusaoConta] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const total = medidas.length + avaliacoes.length;

  return (
    <AppShell title="Configurações">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sua conta e seus dados do PROAF.</p>
      </div>

      <div className="space-y-6">
        <section className="card-surface p-6">
          <h2 className="mb-2 text-base font-semibold">Conta</h2>
          <Row title="E-mail institucional" desc={aluno?.email}>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
              Aluno
            </span>
          </Row>
          <Row title="Encerrar sessão" desc="Você volta para a tela de login neste navegador.">
            <button
              onClick={sair}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              Sair
            </button>
          </Row>
        </section>

        <section className="card-surface p-6">
          <h2 className="mb-2 text-base font-semibold text-destructive">Zona de perigo</h2>
          <Row title="Excluir conta" desc="Remove sua conta, perfil, e-mail e todos os dados vinculados permanentemente.">
            {confirmandoExclusaoConta ? (
              <div className="flex items-center gap-2">
                <button disabled={excluindoConta} onClick={async () => {
                  setExcluindoConta(true); setErro(null);
                  try { await excluirConta(); window.location.assign("/login"); }
                  catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível excluir a conta."); setConfirmandoExclusaoConta(false); }
                  finally { setExcluindoConta(false); }
                }} className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground">{excluindoConta ? "Excluindo…" : "Sim, excluir conta"}</button>
                <button disabled={excluindoConta} onClick={() => setConfirmandoExclusaoConta(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">Cancelar</button>
              </div>
            ) : <button onClick={() => setConfirmandoExclusaoConta(true)} className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10">Excluir conta</button>}
          </Row>
        </section>

        <section className="card-surface p-6">
          <h2 className="mb-2 text-base font-semibold">Dados registrados</h2>
          <Row
            title="Apagar meus dados"
            desc={`Apaga suas medidas e avaliações salvas na conta (${total} ${total === 1 ? "registro" : "registros"} agora).`}
          >
            {confirmando ? (
              <div className="flex items-center gap-2">
                <button
                  disabled={apagando}
                  onClick={async () => {
                    setApagando(true);
                    setErro(null);
                    try {
                      await limparDados();
                      setConfirmando(false);
                    } catch (e) {
                      setErro(e instanceof Error ? e.message : "Não foi possível apagar os dados.");
                    } finally {
                      setApagando(false);
                    }
                  }}
                  className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
                >
                  {apagando ? "Apagando…" : "Sim, apagar"}
                </button>
                <button
                  onClick={() => setConfirmando(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmando(true)}
                disabled={total === 0}
                className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Apagar
              </button>
            )}
          </Row>
          {erro && <p role="alert" className="mt-3 text-xs text-destructive">{erro}</p>}
        </section>
      </div>
    </AppShell>
  );
}
