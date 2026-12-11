import { Link } from "@tanstack/react-router";
import type { ComponentType } from "react";

export function Vazio({
  icon: Icon,
  titulo,
  texto,
  acao,
}: {
  icon: ComponentType<{ className?: string }>;
  titulo: string;
  texto: string;
  acao?: { to: "/adicionar-desempenho" | "/peso-altura"; label: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3 text-sm font-semibold">{titulo}</div>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{texto}</p>
      {acao && (
        <Link
          to={acao.to}
          className="mt-4 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary-hover"
        >
          {acao.label}
        </Link>
      )}
    </div>
  );
}
