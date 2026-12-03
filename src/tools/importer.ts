// Lecture du texte d'un modèle importé (PDF, Word, texte) et repérage des zones à remplir.

export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      // reconstruit les lignes à partir de la position verticale des morceaux de texte
      let lastY: number | null = null, line = "", out = "";
      for (const it of content.items as { str: string; transform: number[]; hasEOL?: boolean }[]) {
        const y = Math.round(it.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 3) { out += line.trimEnd() + "\n"; line = ""; if (lastY - y > 30) out += "\n"; }
        line += it.str; lastY = y;
        if (it.hasEOL) { out += line.trimEnd() + "\n"; line = ""; }
      }
      pages.push((out + line).trim());
    }
    return pages.join("\n\n");
  }
  if (name.endsWith(".docx")) {
    const mammoth = (await import("mammoth")).default;
    const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return r.value.replace(/\n{3,}/g, "\n\n").trim();
  }
  return (await file.text()).trim();
}

export interface Slot { key: string; label: string; token: string }

// Repère [Nom], {{nom}}, «Nom», <nom> et les pointillés ……… / ____ ; chaque zone devient un champ du formulaire.
export function findSlots(text: string): { slots: Slot[]; template: string } {
  const slots: Slot[] = [];
  const seen = new Map<string, string>();
  let n = 0;
  const add = (label: string, dedupe = true) => {
    const clean = label.replace(/\s+/g, " ").trim() || `Champ ${n + 1}`;
    const norm = clean.toLowerCase();
    if (dedupe && seen.has(norm)) return seen.get(norm)!;
    const key = `c${++n}`;
    seen.set(norm, key);
    const nice = clean.charAt(0).toUpperCase() + clean.slice(1);
    slots.push({ key, label: dedupe || !slots.some((x) => x.label === nice) ? nice : `${nice} (${n})`, token: `{{${key}}}` });
    return key;
  };
  let t = text.replace(/\{\{\s*([^}]{1,60})\s*\}\}|\[\s*([^\]\n]{1,60})\s*\]|«\s*([^»\n]{1,60})\s*»|<\s*([^>\n]{1,40})\s*>/g, (_m, a, b, c, d) => `{{${add(a || b || c || d)}}}`);
  // pointillés : le libellé est pris dans les mots qui précèdent (« Nom : ………… »)
  t = t.replace(/(?:\.{4,}|…{2,}|[.…]{4,}|_{4,})/g, (_m, offset: number, whole: string) => {
    const before = whole.slice(Math.max(0, offset - 50), offset).split("\n").pop() || "";
    const words = before.replace(/\{\{c\d+\}\}/g, " ").replace(/[^\p{L}\p{N}' ]/gu, " ").trim().split(/\s+/).slice(-2).join(" ");
    return `{{${add(words, false)}}}`;
  });
  slots.sort((a, b) => t.indexOf(a.token) - t.indexOf(b.token));
  return { slots, template: t };
}

export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{\{(c\d+)\}\}/g, (_m, k) => values[k]?.trim() || "…………");
}

// Lecture approximative d'un CV en texte libre
export function parseResume(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] || "";
  const phone = text.match(/(\+?\d[\d\s.-]{7,}\d)/)?.[0]?.trim() || "";
  const heads: Record<string, RegExp> = {
    profile: /^(profil|résumé|a propos|à propos|objectif)/i,
    exps: /^(expériences?( professionnelles?)?|parcours professionnel|emplois?)/i,
    edus: /^(formations?|études|diplômes?|education|éducation)/i,
    skills: /^(compétences|savoir-faire|aptitudes|outils|informatique)/i,
    languages: /^(langues?)/i,
    hobbies: /^(centres? d'intérêts?|loisirs|hobbies|activités)/i,
  };
  const sections: Record<string, string[]> = { head: [] };
  let cur = "head";
  for (const l of lines) {
    const h = Object.entries(heads).find(([, r]) => r.test(l.replace(/[:\-–]+$/, "").trim()) && l.length < 40);
    if (h) { cur = h[0]; sections[cur] = sections[cur] || []; continue; }
    (sections[cur] = sections[cur] || []).push(l);
  }
  const head = (sections.head || []).filter((l) => !l.includes(email) && !(phone && l.includes(phone)));
  const block = (k: string) => (sections[k] || []).join("\n");
  const entries = (k: string) => {
    const out: string[][] = [];
    for (const l of sections[k] || []) {
      if (/^[-•·▪*]/.test(l) && out.length) out[out.length - 1].push(l.replace(/^[-•·▪*]\s*/, ""));
      else out.push([l]);
    }
    return out;
  };
  return {
    name: head[0] || "", job: head[1] || "", email, phone,
    city: head.find((l) => /conakry|guinée|kindia|labé|kankan|boké|mamou|n'zérékoré|dakar|abidjan|bamako|paris/i.test(l)) || "",
    profile: block("profile"),
    exps: entries("exps").map(([first, ...rest]) => {
      const dates = first.match(/((19|20)\d{2}\s*[-–àa]+\s*((19|20)\d{2}|aujourd'hui|présent|ce jour))|((19|20)\d{2})/i)?.[0] || "";
      const [title, org] = first.replace(dates, "").split(/\s[-–—|,]\s|\s+chez\s+/i);
      return { title: (title || "").trim(), org: (org || "").trim(), place: "", dates, details: rest.join("\n") };
    }),
    edus: entries("edus").map(([first]) => {
      const dates = first.match(/(19|20)\d{2}(\s*[-–]\s*(19|20)\d{2})?/)?.[0] || "";
      const [title, org] = first.replace(dates, "").split(/\s[-–—|,]\s/);
      return { title: (title || "").trim(), org: (org || "").trim(), dates };
    }),
    skills: (sections.skills || []).join(", ").replace(/[•·▪*-]\s*/g, ""),
    languages: (sections.languages || []).join(", ").replace(/[•·▪*-]\s*/g, ""),
    hobbies: (sections.hobbies || []).join(", ").replace(/[•·▪*-]\s*/g, ""),
  };
}
