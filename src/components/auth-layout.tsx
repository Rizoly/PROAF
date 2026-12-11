import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Foto de estudantes (Pexels, uso livre). É só um fundo provisório: para trocar, basta mudar esta URL
// ou colocar uma imagem em /public e usar, por exemplo, "/fundo-login.jpg".
const FUNDO_URL =
  "https://images.pexels.com/photos/7973203/pexels-photo-7973203.jpeg?auto=compress&cs=tinysrgb&w=1600";

export function AuthLayout({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-800 px-4 py-10">
      {/* foto desfocada e escurecida, para não chamar atenção */}
      <div
        aria-hidden
        className="absolute inset-0 scale-105 bg-cover bg-center blur-[2px]"
        style={{ backgroundImage: `url(${FUNDO_URL})` }}
      />
      <div aria-hidden className="absolute inset-0 bg-neutral-950/75" />

      <main
        className={cn(
          "relative z-10 w-full animate-in fade-in slide-in-from-bottom-2 duration-500",
          wide ? "max-w-xl" : "max-w-md",
        )}
      >
        <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-9">
          <img
            src="/logo-proaf-iffar.png"
            alt="PROAF · Instituto Federal Farroupilha"
            className="mx-auto h-20 w-auto sm:h-24"
          />
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-white/60">
          © 2026 PROAF · Instituto Federal Farroupilha
        </p>
      </main>
    </div>
  );
}
