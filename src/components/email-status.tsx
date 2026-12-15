import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ALUNO_DOMAIN, tipoDoEmail } from "@/lib/validators";

/** Mostra, enquanto a pessoa digita, o que o PROAF entendeu pela terminação do e-mail. */
export function EmailStatus({ email }: { email: string }) {
  const tipo = tipoDoEmail(email);
  let conteudo = null;

  if (tipo === "aluno") {
    conteudo = (
      <p className="flex items-center gap-1.5 text-xs font-medium text-success">
        <CheckCircle2 className="h-3.5 w-3.5" /> E-mail de aluno reconhecido.
      </p>
    );
  } else if (tipo === "servidor") {
    conteudo = (
      <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/15 px-3 py-2.5 text-xs text-foreground">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Este e-mail é de servidor público.</strong> Acesse a área de professores e
          administradores <Link to="/login-servidor" className="font-semibold text-primary underline">por aqui</Link>.
        </span>
      </div>
    );
  } else if (tipo === "outro") {
    conteudo = (
      <p className="flex items-center gap-1.5 text-xs text-destructive">
        <XCircle className="h-3.5 w-3.5" /> Use seu e-mail institucional de aluno ({ALUNO_DOMAIN}).
      </p>
    );
  }

  return (
    <div aria-live="polite" className="min-h-0">
      {conteudo && <div className="mt-2 animate-in fade-in duration-200">{conteudo}</div>}
    </div>
  );
}
