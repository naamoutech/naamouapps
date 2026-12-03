export const num = (s: string) => parseFloat((s || "").replace(/\s/g, "").replace(",", ".")) || 0;
export const money = (v: number, d = 0) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(Number.isFinite(v) ? v : 0);
export const download = (blob: Blob, name: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// Nombre entier en toutes lettres (français), pour les montants des actes.
const U = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const T = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];
function below100(n: number): string {
  if (n < 20) return U[n];
  const t = Math.floor(n / 10), u = n % 10;
  if (t === 7 || t === 9) return T[t] + (t === 7 && u === 1 ? " et " : "-") + U[10 + u];
  if (u === 0) return T[t] + (t === 8 ? "s" : "");
  return T[t] + (u === 1 && t !== 8 ? " et un" : "-" + U[u]);
}
function below1000(n: number): string {
  const c = Math.floor(n / 100), r = n % 100;
  const head = c === 0 ? "" : c === 1 ? "cent" : U[c] + " cent" + (r === 0 ? "s" : "");
  return [head, r ? below100(r) : ""].filter(Boolean).join(" ");
}
export function enLettres(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "zéro";
  const parts: string[] = [];
  const scales: [number, string][] = [[1e9, "milliard"], [1e6, "million"], [1e3, "mille"]];
  for (const [v, name] of scales) {
    const q = Math.floor(n / v);
    if (q) {
      if (name === "mille") parts.push(q === 1 ? "mille" : below1000(q).replace(/cents$/, "cent").replace(/vingts$/, "vingt") + " mille");
      else parts.push(below1000(q) + " " + name + (q > 1 ? "s" : ""));
      n %= v;
    }
  }
  if (n) parts.push(below1000(n));
  return parts.join(" ");
}
