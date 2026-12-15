import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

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
  const { aluno, pronto } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!pronto) return;
    if (!aluno) navigate({ to: "/login-servidor" });
    else if (aluno.papel === "aluno") navigate({ to: "/" });
  }, [pronto, aluno, navigate]);

  return <main aria-label="Painel do servidor" className="min-h-screen bg-black" />;
}
