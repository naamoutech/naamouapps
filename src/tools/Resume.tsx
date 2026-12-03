"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { extractText, parseResume } from "./importer";

interface Exp { title: string; org: string; place: string; dates: string; details: string }
interface Edu { title: string; org: string; dates: string }
interface Data {
  name: string; job: string; phone: string; email: string; city: string; link: string; photo: string;
  profile: string; exps: Exp[]; edus: Edu[]; skills: string; languages: string; hobbies: string;
  // lettre
  company: string; recipient: string; companyAddress: string; position: string; strengths: string; motivation: string; letter: string;
}
const EMPTY: Data = {
  name: "", job: "", phone: "", email: "", city: "", link: "", photo: "", profile: "",
  exps: [{ title: "", org: "", place: "", dates: "", details: "" }], edus: [{ title: "", org: "", dates: "" }],
  skills: "", languages: "", hobbies: "",
  company: "", recipient: "Madame, Monsieur", companyAddress: "", position: "", strengths: "", motivation: "", letter: "",
};
type Tpl = "classique" | "moderne" | "elegant";
const TPLS: { id: Tpl; name: string; hint: string }[] = [
  { id: "classique", name: "Classique", hint: "Une colonne, lu sans problème par les logiciels de tri des recruteurs" },
  { id: "moderne", name: "Moderne", hint: "Colonne de couleur à gauche, avec photo" },
  { id: "elegant", name: "Élégant", hint: "En-tête centré, style soigné" },
];
const COLORS = ["#0a4aa3", "#1e3a8a", "#7c2d12", "#111827", "#6d28d9", "#b45309"];
const list = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const lines = (s: string) => s.split("\n").map((x) => x.replace(/^[-•]\s*/, "").trim()).filter(Boolean);

function draftLetter(d: Data) {
  const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const last = d.exps.find((e) => e.title);
  const strengths = list(d.strengths);
  return [
    `${d.city || "…"}, le ${today}`,
    `Objet : candidature au poste de ${d.position || d.job || "…"}`,
    `${d.recipient || "Madame, Monsieur"},`,
    `Vivement intéressé(e) par le poste de ${d.position || d.job || "…"} au sein de ${d.company || "votre entreprise"}, je vous adresse ma candidature. ${d.motivation || "Le sérieux et le dynamisme de votre structure correspondent pleinement à mes ambitions professionnelles."}`,
    last
      ? `Mon expérience de ${last.title}${last.org ? ` chez ${last.org}` : ""} m'a permis de développer des compétences directement utiles pour ce poste${strengths.length ? ` : ${strengths.join(", ")}` : ""}. Je suis habitué(e) à travailler avec rigueur, à respecter les délais et à m'adapter rapidement.`
      : `Ma formation m'a permis d'acquérir des bases solides${strengths.length ? ` : ${strengths.join(", ")}` : ""}. Motivé(e) et rigoureux(se), j'apprends vite et je m'adapte facilement à un nouvel environnement.`,
    `Rejoindre ${d.company || "votre équipe"} serait pour moi l'occasion de mettre mes compétences à votre service et de contribuer concrètement à vos résultats.`,
    `Je me tiens à votre disposition pour un entretien afin de vous exposer plus en détail mes motivations. Je vous prie d'agréer, ${d.recipient || "Madame, Monsieur"}, l'expression de mes salutations distinguées.`,
  ].join("\n\n");
}

function Section({ title, color, children, serif }: { title: string; color: string; children: React.ReactNode; serif?: boolean }) {
  return (
    <section style={{ marginBottom: "6mm" }}>
      <h2 style={{ color, fontSize: "11pt", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", borderBottom: `1.5px solid ${color}`, paddingBottom: "1mm", marginBottom: "3mm", fontFamily: serif ? "Georgia, serif" : undefined, textAlign: serif ? "center" : undefined }}>{title}</h2>
      {children}
    </section>
  );
}

function ResumeBody({ d, tpl, color }: { d: Data; tpl: Tpl; color: string }) {
  const contact = [d.phone, d.email, d.city, d.link].filter(Boolean);
  const exps = d.exps.filter((e) => e.title || e.org);
  const edus = d.edus.filter((e) => e.title || e.org);
  const Exps = () => exps.length ? (
    <Section title="Expérience professionnelle" color={color} serif={tpl === "elegant"}>
      {exps.map((e, i) => (
        <div key={i} style={{ marginBottom: "4mm" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "4mm" }}>
            <b>{e.title}{e.org && <span style={{ fontWeight: 400 }}> — {e.org}</span>}</b>
            <span style={{ color: "#555", whiteSpace: "nowrap", fontSize: "9.5pt" }}>{e.dates}</span>
          </div>
          {e.place && <div style={{ color: "#555", fontSize: "9.5pt" }}>{e.place}</div>}
          {lines(e.details).length > 0 && <ul style={{ margin: "1.5mm 0 0 5mm", listStyle: "disc" }}>{lines(e.details).map((l, j) => <li key={j}>{l}</li>)}</ul>}
        </div>
      ))}
    </Section>
  ) : null;
  const Edus = () => edus.length ? (
    <Section title="Formation" color={color} serif={tpl === "elegant"}>
      {edus.map((e, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "4mm", marginBottom: "2mm" }}>
          <span><b>{e.title}</b>{e.org && ` — ${e.org}`}</span><span style={{ color: "#555", whiteSpace: "nowrap", fontSize: "9.5pt" }}>{e.dates}</span>
        </div>
      ))}
    </Section>
  ) : null;
  const Tags = ({ title, value }: { title: string; value: string }) => list(value).length ? (
    <Section title={title} color={color} serif={tpl === "elegant"}><div>{list(value).join(" · ")}</div></Section>
  ) : null;
  const base: React.CSSProperties = { fontFamily: tpl === "elegant" ? "Georgia, 'Times New Roman', serif" : "Arial, Helvetica, sans-serif", fontSize: "10.5pt", lineHeight: 1.45, color: "#1a1a1a" };

  if (tpl === "moderne") {
    return (
      <div style={{ ...base, display: "grid", gridTemplateColumns: "68mm 1fr", minHeight: "297mm" }}>
        <aside style={{ background: color, color: "white", padding: "14mm 8mm" }}>
          {d.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.photo} alt="" style={{ width: "38mm", height: "38mm", borderRadius: "50%", objectFit: "cover", margin: "0 auto 6mm", display: "block", border: "3px solid rgba(255,255,255,.7)" }} />
          )}
          <h3 style={{ fontWeight: 700, letterSpacing: "0.1em", fontSize: "10pt", marginBottom: "2mm" }}>CONTACT</h3>
          {contact.map((c, i) => <div key={i} style={{ fontSize: "9.5pt", marginBottom: "1.5mm", wordBreak: "break-word" }}>{c}</div>)}
          {list(d.skills).length > 0 && <><h3 style={{ fontWeight: 700, letterSpacing: "0.1em", fontSize: "10pt", margin: "7mm 0 2mm" }}>COMPÉTENCES</h3>{list(d.skills).map((s, i) => <div key={i} style={{ fontSize: "9.5pt", marginBottom: "1.2mm" }}>• {s}</div>)}</>}
          {list(d.languages).length > 0 && <><h3 style={{ fontWeight: 700, letterSpacing: "0.1em", fontSize: "10pt", margin: "7mm 0 2mm" }}>LANGUES</h3>{list(d.languages).map((s, i) => <div key={i} style={{ fontSize: "9.5pt", marginBottom: "1.2mm" }}>{s}</div>)}</>}
          {list(d.hobbies).length > 0 && <><h3 style={{ fontWeight: 700, letterSpacing: "0.1em", fontSize: "10pt", margin: "7mm 0 2mm" }}>CENTRES D'INTÉRÊT</h3><div style={{ fontSize: "9.5pt" }}>{list(d.hobbies).join(", ")}</div></>}
        </aside>
        <main style={{ padding: "14mm 10mm" }}>
          <h1 style={{ fontSize: "24pt", fontWeight: 800, color: "#111", lineHeight: 1.1 }}>{d.name || "Votre nom"}</h1>
          <div style={{ fontSize: "13pt", color, fontWeight: 600, marginBottom: "6mm" }}>{d.job || "Votre métier"}</div>
          {d.profile && <Section title="Profil" color={color}><p>{d.profile}</p></Section>}
          <Exps /><Edus />
        </main>
      </div>
    );
  }

  return (
    <div style={{ ...base, padding: "16mm 18mm" }}>
      <header style={{ textAlign: tpl === "elegant" ? "center" : "left", marginBottom: "7mm", display: tpl === "classique" && d.photo ? "flex" : "block", gap: "6mm", alignItems: "center" }}>
        {tpl === "classique" && d.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.photo} alt="" style={{ width: "28mm", height: "28mm", objectFit: "cover", borderRadius: "3mm" }} />
        )}
        <div>
          <h1 style={{ fontSize: tpl === "elegant" ? "26pt" : "22pt", fontWeight: tpl === "elegant" ? 400 : 800, letterSpacing: tpl === "elegant" ? "0.08em" : 0, color: "#111", lineHeight: 1.15 }}>{tpl === "elegant" ? (d.name || "Votre nom").toUpperCase() : d.name || "Votre nom"}</h1>
          <div style={{ fontSize: "12.5pt", color, fontWeight: 600, margin: "1mm 0 2mm", fontStyle: tpl === "elegant" ? "italic" : "normal" }}>{d.job || "Votre métier"}</div>
          <div style={{ fontSize: "9.5pt", color: "#444" }}>{contact.join("  |  ")}</div>
        </div>
      </header>
      {d.profile && <Section title="Profil" color={color} serif={tpl === "elegant"}><p>{d.profile}</p></Section>}
      <Exps /><Edus />
      <Tags title="Compétences" value={d.skills} />
      <Tags title="Langues" value={d.languages} />
      <Tags title="Centres d'intérêt" value={d.hobbies} />
    </div>
  );
}

function LetterBody({ d, color, tpl }: { d: Data; color: string; tpl: Tpl }) {
  const paras = (d.letter || draftLetter(d)).split(/\n\s*\n/);
  const [placeDate, object, ...rest] = paras;
  return (
    <div style={{ padding: "18mm 20mm", fontFamily: tpl === "elegant" ? "Georgia, serif" : "Arial, Helvetica, sans-serif", fontSize: "11pt", lineHeight: 1.55, color: "#1a1a1a" }}>
      <div style={{ borderLeft: `3px solid ${color}`, paddingLeft: "4mm", marginBottom: "8mm" }}>
        <div style={{ fontWeight: 700, fontSize: "13pt" }}>{d.name || "Votre nom"}</div>
        {[d.phone, d.email, d.city].filter(Boolean).map((l, i) => <div key={i} style={{ fontSize: "10pt", color: "#444" }}>{l}</div>)}
      </div>
      <div style={{ marginLeft: "50%", marginBottom: "8mm" }}>
        <div style={{ fontWeight: 700 }}>{d.company || "Nom de l'entreprise"}</div>
        {d.companyAddress && <div>{d.companyAddress}</div>}
        <div style={{ marginTop: "4mm" }}>{placeDate}</div>
      </div>
      <p style={{ fontWeight: 700, marginBottom: "6mm" }}>{object}</p>
      {rest.map((p, i) => <p key={i} style={{ marginBottom: "4mm", textAlign: "justify" }}>{p}</p>)}
      <div style={{ marginTop: "10mm", marginLeft: "60%", fontWeight: 700 }}>{d.name}</div>
    </div>
  );
}

export default function Resume() {
  const [d, setD] = useState<Data>(EMPTY);
  const [tab, setTab] = useState<"cv" | "lettre">("cv");
  const [tpl, setTpl] = useState<Tpl>("classique");
  const [color, setColor] = useState(COLORS[0]);
  const [imp, setImp] = useState<{ open: boolean; text: string; busy: boolean; msg: string }>({ open: false, text: "", busy: false, msg: "" });

  useEffect(() => { setD({ ...EMPTY, ...load<Partial<Data>>("cv", {}) }); }, []);
  const up = (patch: Partial<Data>) => { const next = { ...d, ...patch }; setD(next); save("cv", next); };
  const upExp = (i: number, k: keyof Exp, v: string) => up({ exps: d.exps.map((e, j) => (j === i ? { ...e, [k]: v } : e)) });
  const upEdu = (i: number, k: keyof Edu, v: string) => up({ edus: d.edus.map((e, j) => (j === i ? { ...e, [k]: v } : e)) });
  const photo = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"), s = 400 / Math.max(img.width, img.height);
        c.width = img.width * s; c.height = img.height * s;
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        up({ photo: c.toDataURL("image/jpeg", 0.85) });
      };
      img.src = r.result as string;
    };
    r.readAsDataURL(f);
  };
  const applyImport = (text: string) => {
    const r = parseResume(text);
    const found = [r.name, r.email, r.phone, r.profile, r.skills, r.languages].filter(Boolean).length + r.exps.length + r.edus.length;
    if (!found) { setImp({ ...imp, msg: "Rien n'a pu être reconnu. Vérifiez le texte ou remplissez le formulaire." }); return; }
    up({
      name: r.name || d.name, job: r.job || d.job, email: r.email || d.email, phone: r.phone || d.phone, city: r.city || d.city,
      profile: r.profile || d.profile, skills: r.skills || d.skills, languages: r.languages || d.languages, hobbies: r.hobbies || d.hobbies,
      exps: r.exps.length ? r.exps : d.exps, edus: r.edus.length ? r.edus : d.edus,
    });
    setImp({ open: false, text: "", busy: false, msg: `Import terminé : ${r.exps.length} expérience(s), ${r.edus.length} formation(s). Vérifiez et complétez chaque champ.` });
  };
  const importFile = async (f?: File) => {
    if (!f) return;
    setImp({ ...imp, busy: true, msg: "" });
    try { applyImport(await extractText(f)); } catch { setImp({ ...imp, busy: false, msg: "Ce fichier n'a pas pu être lu. Copiez-collez plutôt le texte de votre CV." }); }
  };
  const inp = (k: keyof Data, label: string, ph = "", half = false) => (
    <label className={half ? "" : "col-span-2"}><span className="label">{label}</span>
      <input className="field" value={d[k] as string} placeholder={ph} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} /></label>
  );

  return (
    <div className="grid gap-8 xl:grid-cols-[420px_1fr]">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-paper p-1">
          {(["cv", "lettre"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-md py-2 font-semibold ${tab === t ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{t === "cv" ? "1. Mon CV" : "2. Lettre de motivation"}</button>
          ))}
        </div>

        {tab === "cv" ? (
          <>
            <div className="rounded-xl border border-dashed border-brand/50 bg-brand-soft/40 p-3">
              {!imp.open ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">Vous avez déjà un CV ?</span>
                  <label className="btn-ghost cursor-pointer px-3 py-1.5 text-sm">{imp.busy ? "Lecture…" : "📄 Importer PDF / Word"}<input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={(e) => importFile(e.target.files?.[0])} /></label>
                  <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setImp({ ...imp, open: true })}>📋 Coller le texte</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea className="field min-h-40 text-sm" placeholder="Collez ici le texte de votre CV (nom, contacts, expériences, formation, compétences…)" value={imp.text} onChange={(e) => setImp({ ...imp, text: e.target.value })} />
                  <div className="flex gap-2"><button className="btn px-3 py-1.5 text-sm" onClick={() => applyImport(imp.text)} disabled={!imp.text.trim()}>Remplir mon CV</button><button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setImp({ ...imp, open: false })}>Annuler</button></div>
                </div>
              )}
              {imp.msg && <p className="mt-2 text-xs text-brand-dark">{imp.msg}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {inp("name", "Nom et prénom", "Aïssatou Bah")}
              {inp("job", "Métier / poste visé", "Comptable confirmée")}
              {inp("phone", "Téléphone", "+224 6XX XX XX XX", true)}
              {inp("email", "E-mail", "prenom.nom@gmail.com", true)}
              {inp("city", "Ville", "Dakar, Abidjan, Conakry…", true)}
              {inp("link", "Site ou profil (facultatif)", "", true)}
              <label className="col-span-2 text-sm text-muted">Photo (facultatif) : <input type="file" accept="image/*" className="mt-1 block w-full max-w-full text-sm" onChange={(e) => photo(e.target.files?.[0])} />
                {d.photo && <button className="mt-1 text-xs underline" onClick={() => up({ photo: "" })}>Retirer la photo</button>}</label>
              <label className="col-span-2"><span className="label">Profil (3 à 4 lignes)</span>
                <textarea className="field min-h-20" value={d.profile} onChange={(e) => up({ profile: e.target.value })} placeholder="Comptable avec 5 ans d'expérience en PME, spécialisée en fiscalité et en gestion de trésorerie…" /></label>
            </div>

            <fieldset className="space-y-3">
              <legend className="font-semibold">Expériences <span className="text-xs font-normal text-muted">(la plus récente en premier)</span></legend>
              {d.exps.map((e, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3">
                  <input className="field col-span-2" placeholder="Poste" value={e.title} onChange={(ev) => upExp(i, "title", ev.target.value)} />
                  <input className="field" placeholder="Entreprise" value={e.org} onChange={(ev) => upExp(i, "org", ev.target.value)} />
                  <input className="field" placeholder="Dates (2022 – 2025)" value={e.dates} onChange={(ev) => upExp(i, "dates", ev.target.value)} />
                  <input className="field col-span-2" placeholder="Ville (facultatif)" value={e.place} onChange={(ev) => upExp(i, "place", ev.target.value)} />
                  <textarea className="field col-span-2 min-h-20" placeholder={"Une réalisation par ligne, avec des chiffres si possible\nEx. : Réduit les retards de paiement de 30 %"} value={e.details} onChange={(ev) => upExp(i, "details", ev.target.value)} />
                  <button className="col-span-2 text-left text-xs text-muted hover:text-red-600" onClick={() => up({ exps: d.exps.filter((_, j) => j !== i) })}>Supprimer cette expérience</button>
                </div>
              ))}
              <button className="btn-ghost text-sm" onClick={() => up({ exps: [...d.exps, { title: "", org: "", place: "", dates: "", details: "" }] })}>+ Ajouter une expérience</button>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="font-semibold">Formation</legend>
              {d.edus.map((e, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3">
                  <input className="field col-span-2" placeholder="Diplôme" value={e.title} onChange={(ev) => upEdu(i, "title", ev.target.value)} />
                  <input className="field" placeholder="École / université" value={e.org} onChange={(ev) => upEdu(i, "org", ev.target.value)} />
                  <input className="field" placeholder="Année(s)" value={e.dates} onChange={(ev) => upEdu(i, "dates", ev.target.value)} />
                  <button className="col-span-2 text-left text-xs text-muted hover:text-red-600" onClick={() => up({ edus: d.edus.filter((_, j) => j !== i) })}>Supprimer</button>
                </div>
              ))}
              <button className="btn-ghost text-sm" onClick={() => up({ edus: [...d.edus, { title: "", org: "", dates: "" }] })}>+ Ajouter une formation</button>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              {inp("skills", "Compétences (séparées par des virgules)", "Excel, Sage, fiscalité, gestion de stock")}
              {inp("languages", "Langues", "Français (courant), Anglais (intermédiaire), Pular")}
              {inp("hobbies", "Centres d'intérêt (facultatif)", "Lecture, football, bénévolat")}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {inp("company", "Entreprise visée", "Société …")}
            {inp("companyAddress", "Adresse de l'entreprise (facultatif)")}
            {inp("position", "Poste visé", d.job || "Comptable")}
            {inp("recipient", "Formule d'appel", "Madame, Monsieur", true)}
            {inp("strengths", "Vos 3 atouts", "rigueur, maîtrise d'Excel, sens du service")}
            <label className="col-span-2"><span className="label">Pourquoi cette entreprise ? (une phrase, facultatif)</span>
              <input className="field" value={d.motivation} onChange={(e) => up({ motivation: e.target.value })} placeholder="Votre croissance dans la distribution m'intéresse particulièrement." /></label>
            <div className="col-span-2 flex flex-wrap gap-2">
              <button className="btn" onClick={() => up({ letter: draftLetter(d) })}>Rédiger la lettre</button>
              {d.letter && <button className="btn-ghost" onClick={() => up({ letter: "" })}>Revenir au brouillon automatique</button>}
            </div>
            <label className="col-span-2"><span className="label">Texte de la lettre (modifiable — laissez une ligne vide entre les paragraphes)</span>
              <textarea className="field min-h-72 text-sm" value={d.letter || draftLetter(d)} onChange={(e) => up({ letter: e.target.value })} /></label>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          {TPLS.map((t) => (
            <button key={t.id} onClick={() => setTpl(t.id)} className={`rounded-lg border p-3 text-left ${tpl === t.id ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
              <div className="font-semibold">{t.name}</div><div className="text-xs text-muted">{t.hint}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Couleur :</span>
          {COLORS.map((c) => <button key={c} onClick={() => setColor(c)} className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-offset-2 ring-ink" : ""}`} style={{ background: c }} aria-label={`Couleur ${c}`} />)}
        </div>
        <DocActions name={tab === "cv" ? `CV-${(d.name || "mon-cv").replace(/\s+/g, "-")}` : `Lettre-motivation-${(d.name || "").replace(/\s+/g, "-")}`} />
        <A4Preview sign="cv">{tab === "cv" ? <ResumeBody d={d} tpl={tpl} color={color} /> : <LetterBody d={d} color={color} tpl={tpl} />}</A4Preview>
        <p className="text-xs text-muted">Conseils : une page suffit sous 10 ans d'expérience ; mettez des chiffres dans vos réalisations ; utilisez une adresse e-mail sérieuse (prenom.nom@…). Vos informations restent dans votre appareil.</p>
      </div>
    </div>
  );
}
