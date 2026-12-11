export type TesteId = "flexao" | "abdominal" | "corrida" | "salto" | "flex" | "velocidade";

export type Teste = {
  id: TesteId;
  label: string;
  curto: string;
  unit: string;
  ph: string;
  /** "maior" = quanto maior o valor, melhor; "menor" = quanto menor, melhor (ex.: tempo). */
  melhor: "maior" | "menor";
};

export const TESTES: Teste[] = [
  {
    id: "flexao",
    label: "Flexão de braço",
    curto: "Flexão",
    unit: "repetições",
    ph: "Ex: 32",
    melhor: "maior",
  },
  {
    id: "abdominal",
    label: "Abdominal (1 min)",
    curto: "Abdominal",
    unit: "repetições",
    ph: "Ex: 42",
    melhor: "maior",
  },
  {
    id: "corrida",
    label: "Corrida 12 min (Cooper)",
    curto: "Cooper",
    unit: "metros",
    ph: "Ex: 2300",
    melhor: "maior",
  },
  {
    id: "salto",
    label: "Salto horizontal",
    curto: "Salto",
    unit: "cm",
    ph: "Ex: 210",
    melhor: "maior",
  },
  {
    id: "flex",
    label: "Flexibilidade (Wells)",
    curto: "Wells",
    unit: "cm",
    ph: "Ex: 28",
    melhor: "maior",
  },
  {
    id: "velocidade",
    label: "Velocidade 50m",
    curto: "50 m",
    unit: "segundos",
    ph: "Ex: 7,8",
    melhor: "menor",
  },
];

export function classificarImc(imc: number) {
  if (imc < 18.5)
    return { label: "Abaixo do peso", color: "bg-warning/15 text-warning-foreground" };
  if (imc < 25) return { label: "Peso saudável", color: "bg-success/10 text-success" };
  if (imc < 30) return { label: "Sobrepeso", color: "bg-warning/15 text-warning-foreground" };
  if (imc < 35) return { label: "Obesidade grau I", color: "bg-destructive/10 text-destructive" };
  if (imc < 40) return { label: "Obesidade grau II", color: "bg-destructive/10 text-destructive" };
  return { label: "Obesidade grau III", color: "bg-destructive/10 text-destructive" };
}

export function calcularImc(pesoKg: number, alturaCm: number) {
  const m = alturaCm / 100;
  return Math.round((pesoKg / (m * m)) * 10) / 10;
}

/** Aceita "72,5" e "72.5". Retorna null se não for número. */
export function parseNum(v: string): number | null {
  const n = Number(v.trim().replace(",", "."));
  return v.trim() === "" || Number.isNaN(n) ? null : n;
}

export function fmtNum(n: number, casas = 2) {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: casas });
}

function dataLocal(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function fmtData(iso: string) {
  return dataLocal(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDataNumerica(iso: string) {
  return dataLocal(iso).toLocaleDateString("pt-BR");
}

export function fmtDataCurta(iso: string) {
  return dataLocal(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

export function anoDe(iso: string) {
  return iso.slice(0, 4);
}

export function hojeISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
