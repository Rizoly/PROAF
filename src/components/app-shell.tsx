import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  PlusSquare,
  Scale,
  History,
  User,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useDados } from "@/lib/data";
import { iniciais } from "@/lib/validators";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/adicionar-desempenho", label: "Adicionar desempenho", icon: PlusSquare },
  { to: "/peso-altura", label: "Registrar peso e altura", icon: Scale },
  { to: "/historico", label: "Histórico de testes", icon: History },
  { to: "/perfil", label: "Meu perfil", icon: User },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { sair } = useAuth();
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-6 py-6 border-b border-sidebar-border">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sidebar-accent font-bold text-sidebar-accent-foreground">
          P
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold tracking-wide">PROAF</div>
          <div className="text-[11px] text-sidebar-muted truncate">IFFar · Avaliações Físicas</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
          Menu
        </div>
        <ul className="space-y-1">
          {nav.map((item) => {
            const active =
              "exact" in item && item.exact ? pathname === item.to : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all",
                    active
                      ? "bg-sidebar-accent/15 text-white"
                      : "text-sidebar-muted hover:bg-white/5 hover:text-white",
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-sidebar-accent" />
                  )}
                  <Icon className={cn("h-4 w-4 shrink-0", active && "text-sidebar-accent")} />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <button
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-muted transition-all hover:bg-white/5 hover:text-white"
          onClick={() => {
            onNavigate?.();
            sair();
          }}
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  const { aluno, pronto } = useAuth();
  const { carregando: carregandoDados, erro: erroDados } = useDados();
  const navigate = useNavigate();

  // área restrita: sem sessão, volta para o login
  useEffect(() => {
    if (pronto && !aluno) navigate({ to: "/login" });
    else if (pronto && aluno && aluno.papel !== "aluno") navigate({ to: "/painel-servidor" });
  }, [pronto, aluno, navigate]);

  if (!pronto || !aluno || aluno.papel !== "aluno") {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Carregando…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 animate-in fade-in"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 animate-in slide-in-from-left duration-200">
            <SidebarContent onNavigate={() => setOpen(false)} />
            <button
              onClick={() => setOpen(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-3 rounded-md p-1.5 text-white/70 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur lg:px-8">
          <button
            className="rounded-md p-2 hover:bg-muted lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {title && <div className="text-sm font-semibold text-foreground">{title}</div>}

          <Link
            to="/perfil"
            aria-label="Abrir meu perfil"
            title="Meu perfil"
            className="ml-auto flex items-center gap-3 rounded-full border border-border py-1 pl-1 pr-4 transition hover:border-primary/40 hover:bg-muted/50"
          >
            <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {iniciais(aluno.nome)}
            </div>
            <div className="hidden text-left leading-tight sm:block">
              <div className="max-w-48 truncate text-xs font-semibold">{aluno.nome}</div>
              <div className="text-[10px] text-muted-foreground">
                {aluno.papel === "aluno"
                  ? "Aluno · IFFar"
                  : aluno.papel === "admin"
                    ? "Administrador"
                    : "Professor"}
              </div>
            </div>
          </Link>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8 animate-in fade-in duration-300">
          {carregandoDados && (
            <p role="status" className="mb-4 text-xs text-muted-foreground">
              Carregando seus registros…
            </p>
          )}
          {erroDados && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              Não foi possível carregar seus dados: {erroDados}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
