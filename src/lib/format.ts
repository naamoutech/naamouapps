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
