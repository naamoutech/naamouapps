// API NaamouApps — comptes, essai de 10 jours, statut Pro, codes d'activation.
// Démarrage : DATABASE_URL=... JWT_SECRET=... ADMIN_KEY=... node index.js
import Fastify from "fastify";
import cors from "@fastify/cors";
import pg from "pg";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";
import { writeFile, readFile, mkdtemp, rm } from "fs/promises";
import os from "os";
import path from "path";
const pexec = promisify(execFile);

const { DATABASE_URL, JWT_SECRET, ADMIN_KEY, PORT = 8080, TRIAL_DAYS = 10, CORS_ORIGIN = "*", SITE_URL = "https://naamouapps.com" } = process.env;
const randToken = () => randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
if (!DATABASE_URL || !JWT_SECRET || !ADMIN_KEY) { console.error("Variables manquantes : DATABASE_URL, JWT_SECRET, ADMIN_KEY"); process.exit(1); }

const pool = new pg.Pool({ connectionString: DATABASE_URL });
const app = Fastify({ logger: true, trustProxy: true });
await app.register(cors, { origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",") });

const DAY = 86400000;
// Offres (prix en GNF/mois) et nombre d'appareils autorisés
const PLANS = {
  gratuit:    { label: "Gratuit",    priceMonth: 0,     maxDevices: 1 },
  pro:        { label: "Pro",        priceMonth: 20000, maxDevices: 2 },
  entreprise: { label: "Entreprise", priceMonth: 25000, maxDevices: 2, perUser: true },
};
const maxDevices = (plan) => (PLANS[plan] || PLANS.gratuit).maxDevices;
const normLogin = (s) => String(s || "").trim().toLowerCase();
const sign = (u) => jwt.sign({ id: u.id, login: u.login }, JWT_SECRET, { expiresIn: "60d" });
// État renvoyé au site : Pro actif ? essai en cours ? faut-il montrer la pub ?
function status(u) {
  const now = Date.now();
  const pro = u.pro_until && new Date(u.pro_until).getTime() > now;
  const trial = false; // pas d'essai : gratuit ou Pro (par code), rien d'autre
  const plan = pro ? (u.plan && u.plan !== "gratuit" ? u.plan : "pro") : "gratuit";
  const devices = Array.isArray(u.devices) ? u.devices : [];
  return {
    name: u.name || "", login: u.login, isAdmin: !!u.is_admin, validated: !!u.validated, state: u.state || "actif",
    plan, isPro: !!pro, proUntil: u.pro_until,
    inTrial: trial, trialEndsAt: u.trial_ends_at,
    trialDaysLeft: trial ? Math.ceil((new Date(u.trial_ends_at).getTime() - now) / DAY) : 0,
    showAds: !pro && !trial,
    maxDevices: maxDevices(plan), deviceCount: devices.length,
    devices: devices.map((d) => ({ id: d.id, label: d.label || "", at: d.at || null })),
  };
}
// Authentification par jeton
async function auth(req, reply) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  try { const p = jwt.verify(t, JWT_SECRET); const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [p.id]); if (!rows[0]) throw 0; req.user = rows[0]; }
  catch { reply.code(401).send({ error: "Non connecté" }); }
}
const admin = async (req, reply) => { if ((req.headers["x-admin-key"] || "") !== ADMIN_KEY) reply.code(403).send({ error: "Accès refusé" }); };
const code6 = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; return Array.from({ length: 10 }, () => a[Math.floor(Math.random() * a.length)]).join("").replace(/(.{5})/, "$1-"); };
// Email réel exigé à l'inscription (pas de faux comptes) : format valide + domaine non jetable
const DISPOSABLE = new Set(["mailinator.com","yopmail.com","guerrillamail.com","10minutemail.com","tempmail.com","temp-mail.org","trashmail.com","throwawaymail.com","getnada.com","maildrop.cc","sharklasers.com","fakeinbox.com","dispostable.com","mohmal.com","emailondeck.com","moakt.com","mintemail.com","spam4.me","grr.la"]);
const isRealEmail = (s) => { const e = String(s || "").trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return false; const dom = e.split("@")[1]; if (DISPOSABLE.has(dom)) return false; if (dom.split(".").some((p) => !p)) return false; return true; };
const code4 = () => String(Math.floor(100000 + Math.random() * 900000)); // code à 6 chiffres
// Envoi d'e-mail (facultatif) : actif seulement si SMTP_HOST/SMTP_USER/SMTP_PASS sont définis
async function sendMail(to, subject, text) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FEEDBACK_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return false;
  try {
    const nodemailer = (await import("nodemailer")).default;
    const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT) || 587, secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await t.sendMail({ from: FEEDBACK_FROM || SMTP_USER, to, subject, text });
    return true;
  } catch (e) { app.log.warn("E-mail non envoyé : " + e); return false; }
}

app.get("/health", async () => ({ ok: true }));
// Grille des offres (pour la page « Passer à Pro »)
app.get("/plans", async () => ({ plans: PLANS, currency: "GNF" }));
// Barre promo du haut (public) : messages actifs, défilés sur le site
app.get("/promos", async () => {
  const { rows } = await pool.query("SELECT id,text,link,price,old_price,cta FROM promos WHERE active=true ORDER BY created_at DESC LIMIT 20");
  return { promos: rows };
});

// Bannières actives à afficher (public) : actives et dans la période
app.get("/ads", async () => {
  const { rows } = await pool.query("SELECT id,title,image,link FROM ads WHERE active=true AND (starts IS NULL OR starts<=now()) AND (ends IS NULL OR ends>=now()) ORDER BY created_at DESC LIMIT 20");
  return { ads: rows };
});

// Inscription : crée un compte gratuit (pas d'essai) ; Pro uniquement par code
app.post("/auth/signup", async (req, reply) => {
  const login = normLogin(req.body?.login), password = String(req.body?.password || ""), name = String(req.body?.name || "").trim();
  if (!isRealEmail(login)) return reply.code(400).send({ error: "Un e-mail valide est requis (Gmail ou e-mail d'entreprise). Les adresses jetables ne sont pas acceptées." });
  if (password.length < 6) return reply.code(400).send({ error: "Mot de passe de 6 caractères minimum." });
  const hash = await bcrypt.hash(password, 10);
  const trial = new Date(0); // pas d'essai
  const vtok = randToken();
  try {
    const { rows } = await pool.query("INSERT INTO users(login,name,pass_hash,trial_ends_at,validate_token) VALUES($1,$2,$3,$4,$5) RETURNING *", [login, name, hash, trial, vtok]);
    const validateLink = `${req.protocol}://${req.headers.host}/auth/validate?token=${vtok}`;
    return { token: sign(rows[0]), status: status(rows[0]), validateLink };
  } catch (e) { if (e.code === "23505") return reply.code(409).send({ error: "Ce compte existe déjà. Connectez-vous." }); throw e; }
});

// Validation du compte par lien (cliqué dans l'e-mail / message reçu)
app.get("/auth/validate", async (req, reply) => {
  const t = String(req.query?.token || "");
  const ok = t && (await pool.query("UPDATE users SET validated=true, validate_token=NULL WHERE validate_token=$1 RETURNING id", [t])).rows[0];
  reply.type("text/html").send(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="2;url=${SITE_URL}"></head><body style="font-family:system-ui,Arial,sans-serif;text-align:center;padding:48px;color:#172344"><h2 style="color:#0a4aa3">${ok ? "Compte validé ✓" : "Lien invalide ou déjà utilisé"}</h2><p>Redirection vers NaamouApps…</p><p><a href="${SITE_URL}">Continuer</a></p></body></html>`);
});

// Connexion
app.post("/auth/login", async (req, reply) => {
  const login = normLogin(req.body?.login), password = String(req.body?.password || "");
  const { rows } = await pool.query("SELECT * FROM users WHERE login=$1", [login]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].pass_hash))) return reply.code(401).send({ error: "Identifiant ou mot de passe incorrect." });
  if (rows[0].state === "suspendu") return reply.code(403).send({ error: "Ce compte est suspendu. Contactez contact@naamougroup.com." });
  return { token: sign(rows[0]), status: status(rows[0]) };
});

// Mot de passe oublié : génère un code à 6 chiffres (valable 30 min), l'envoie par e-mail si SMTP configuré
app.post("/auth/forgot", async (req) => {
  const login = normLogin(req.body?.login);
  const { rows } = await pool.query("SELECT * FROM users WHERE login=$1", [login]);
  const u = rows[0];
  if (u) {
    const code = code4();
    const exp = new Date(Date.now() + 30 * 60 * 1000);
    await pool.query("UPDATE users SET reset_code=$1, reset_expires=$2 WHERE id=$3", [code, exp, u.id]);
    const sent = await sendMail(login, "NaamouApps — code de réinitialisation",
      `Bonjour,\n\nVotre code de réinitialisation est : ${code}\nIl est valable 30 minutes.\n\nSaisissez-le dans « Mot de passe oublié » pour choisir un nouveau mot de passe.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\nNaamouApps`);
    app.log.info(`Reset demandé pour ${login} (e-mail ${sent ? "envoyé" : "non configuré — voir admin"})`);
  }
  // Réponse générique (ne révèle pas si le compte existe)
  return { ok: true };
});

// Réinitialisation : vérifie le code et enregistre le nouveau mot de passe
app.post("/auth/reset", async (req, reply) => {
  const login = normLogin(req.body?.login), code = String(req.body?.code || "").trim(), password = String(req.body?.password || "");
  if (password.length < 6) return reply.code(400).send({ error: "Mot de passe de 6 caractères minimum." });
  const { rows } = await pool.query("SELECT * FROM users WHERE login=$1", [login]);
  const u = rows[0];
  if (!u || !u.reset_code || u.reset_code !== code || !u.reset_expires || new Date(u.reset_expires) < new Date())
    return reply.code(400).send({ error: "Code invalide ou expiré." });
  const hash = await bcrypt.hash(password, 10);
  await pool.query("UPDATE users SET pass_hash=$1, reset_code=NULL, reset_expires=NULL WHERE id=$2", [hash, u.id]);
  return { ok: true };
});

// Conversion fidèle PDF → Word (.docx) : conserve texte éditable, tableaux, images et positions (pdf2docx)
app.post("/convert/pdf-to-word", { bodyLimit: 30 * 1024 * 1024 }, async (req, reply) => {
  const b64 = String(req.body?.pdf || "");
  if (!b64) return reply.code(400).send({ error: "Aucun PDF reçu." });
  let buf;
  try { buf = Buffer.from(b64, "base64"); } catch { return reply.code(400).send({ error: "PDF illisible." }); }
  if (!buf.length || buf.slice(0, 5).toString("latin1") !== "%PDF-") return reply.code(400).send({ error: "Fichier PDF invalide." });
  if (buf.length > 25 * 1024 * 1024) return reply.code(413).send({ error: "PDF trop volumineux (max 25 Mo)." });
  const dir = await mkdtemp(path.join(os.tmpdir(), "p2w-"));
  const inp = path.join(dir, "in.pdf"), outp = path.join(dir, "out.docx");
  try {
    await writeFile(inp, buf);
    await pexec("python3", ["-c", "import sys\nfrom pdf2docx import Converter\nc=Converter(sys.argv[1])\nc.convert(sys.argv[2])\nc.close()", inp, outp], { timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
    const out = await readFile(outp);
    return { name: "document.docx", docx: out.toString("base64") };
  } catch (e) {
    req.log.error("pdf2word: " + (e && e.message));
    const miss = e && /ENOENT|No module named|pdf2docx/i.test(String(e.message || e.stderr || ""));
    return reply.code(500).send({ error: miss ? "Le convertisseur n'est pas installé sur le serveur." : "Conversion impossible (PDF protégé ou trop complexe)." });
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

// État du compte (appelé au chargement du site)
app.get("/me", { preHandler: auth }, async (req) => ({ status: status(req.user) }));

// Activation Pro par code (après paiement Mobile Money)
app.post("/pro/redeem", { preHandler: auth }, async (req, reply) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT * FROM activation_codes WHERE code=$1 FOR UPDATE", [code]);
    const c = rows[0];
    if (!c) { await client.query("ROLLBACK"); return reply.code(404).send({ error: "Code inconnu." }); }
    if (c.used_by) { await client.query("ROLLBACK"); return reply.code(409).send({ error: "Ce code a déjà été utilisé." }); }
    const base = req.user.pro_until && new Date(req.user.pro_until) > new Date() ? new Date(req.user.pro_until) : new Date();
    const until = new Date(base.getTime()); until.setMonth(until.getMonth() + c.months);
    const newPlan = c.plan && c.plan !== "gratuit" ? c.plan : "pro";
    await client.query("UPDATE users SET pro_until=$1, plan=$2, state='actif' WHERE id=$3", [until, newPlan, req.user.id]);
    await client.query("UPDATE activation_codes SET used_by=$1, used_at=now() WHERE code=$2", [req.user.id, code]);
    await client.query("INSERT INTO activations(user_id,code,months) VALUES($1,$2,$3)", [req.user.id, code, c.months]);
    await client.query("COMMIT");
    const { rows: u } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
    return { ok: true, status: status(u[0]) };
  } catch (e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); }
});

// Résiliation par l'utilisateur : retour à l'offre gratuite, à tout moment
app.post("/pro/cancel", { preHandler: auth }, async (req) => {
  await pool.query("UPDATE users SET plan='gratuit', pro_until=NULL, state='resilie' WHERE id=$1", [req.user.id]);
  const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
  return { ok: true, status: status(rows[0]) };
});

// Enregistrer l'appareil courant ; refuse au-delà de la limite de l'offre
app.post("/device/register", { preHandler: auth }, async (req, reply) => {
  const id = String(req.body?.deviceId || "").slice(0, 80);
  const label = String(req.body?.label || "").slice(0, 40);
  if (!id) return reply.code(400).send({ error: "Appareil manquant." });
  const devices = Array.isArray(req.user.devices) ? req.user.devices : [];
  const st = status(req.user);
  if (devices.some((d) => d.id === id)) return { ok: true, status: st };
  if (devices.length >= st.maxDevices) return reply.code(409).send({ error: `Limite atteinte : cette offre autorise ${st.maxDevices} appareil(s). Retirez-en un dans votre compte.`, status: st });
  const next = [...devices, { id, label, at: new Date().toISOString() }];
  await pool.query("UPDATE users SET devices=$1 WHERE id=$2", [JSON.stringify(next), req.user.id]);
  const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
  return { ok: true, status: status(rows[0]) };
});
app.post("/device/remove", { preHandler: auth }, async (req) => {
  const id = String(req.body?.deviceId || "");
  const devices = (Array.isArray(req.user.devices) ? req.user.devices : []).filter((d) => d.id !== id);
  await pool.query("UPDATE users SET devices=$1 WHERE id=$2", [JSON.stringify(devices), req.user.id]);
  const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
  return { ok: true, status: status(rows[0]) };
});

// --- Espace admin (protégé par X-Admin-Key) ---
// Générer des codes d'activation à remettre aux clients
app.post("/admin/codes", { preHandler: admin }, async (req) => {
  const count = Math.min(100, Math.max(1, parseInt(req.body?.count) || 1));
  const months = Math.max(1, parseInt(req.body?.months) || 12);
  const note = String(req.body?.note || "");
  const plan = ["pro", "entreprise"].includes(req.body?.plan) ? req.body.plan : "pro";
  const out = [];
  for (let i = 0; i < count; i++) { const code = code6(); await pool.query("INSERT INTO activation_codes(code,months,note,plan) VALUES($1,$2,$3,$4)", [code, months, note, plan]); out.push(code); }
  return { codes: out, months, plan };
});
app.get("/admin/codes", { preHandler: admin }, async () => { const { rows } = await pool.query("SELECT code,months,note,plan,created_at,used_by,used_at FROM activation_codes ORDER BY created_at DESC LIMIT 500"); return { codes: rows }; });

// Inscrits : liste, validation du compte et activation directe d'une offre
app.get("/admin/users", { preHandler: admin }, async () => {
  const { rows } = await pool.query("SELECT id,login,name,plan,validated,state,created_at,trial_ends_at,pro_until FROM users ORDER BY created_at DESC LIMIT 500");
  return { users: rows };
});
// Demandes de réinitialisation en cours (codes à transmettre si l'e-mail n'est pas configuré)
app.get("/admin/resets", { preHandler: admin }, async () => {
  const { rows } = await pool.query("SELECT login,name,reset_code,reset_expires FROM users WHERE reset_code IS NOT NULL AND reset_expires > now() ORDER BY reset_expires DESC LIMIT 100");
  return { resets: rows };
});
// L'admin génère un code de réinitialisation pour un e-mail (à transmettre au client)
app.post("/admin/reset-code", { preHandler: admin }, async (req, reply) => {
  const login = normLogin(req.body?.login);
  const { rows } = await pool.query("SELECT id FROM users WHERE login=$1", [login]);
  if (!rows[0]) return reply.code(404).send({ error: "Aucun compte avec cet e-mail." });
  const code = code4();
  const exp = new Date(Date.now() + 30 * 60 * 1000);
  await pool.query("UPDATE users SET reset_code=$1, reset_expires=$2 WHERE id=$3", [code, exp, rows[0].id]);
  await sendMail(login, "NaamouApps — code de réinitialisation", `Votre code de réinitialisation est : ${code}\nValable 30 minutes.`);
  return { ok: true, login, code, expires: exp };
});
app.post("/admin/users/:id/validate", { preHandler: admin }, async (req) => {
  await pool.query("UPDATE users SET validated=true, validate_token=NULL WHERE id=$1", [req.params.id]);
  return { ok: true };
});
// Rejeter / supprimer un inscrit (jamais un administrateur)
app.delete("/admin/users/:id", { preHandler: admin }, async (req, reply) => {
  const { rows } = await pool.query("SELECT is_admin FROM users WHERE id=$1", [req.params.id]);
  if (!rows[0]) return { ok: true };
  if (rows[0].is_admin) return reply.code(400).send({ error: "Impossible de rejeter un administrateur." });
  const id = req.params.id;
  // Détacher les références pour éviter les erreurs de clé étrangère
  await pool.query("UPDATE activation_codes SET used_by=NULL WHERE used_by=$1", [id]);
  await pool.query("DELETE FROM activations WHERE user_id=$1", [id]);
  await pool.query("DELETE FROM users WHERE id=$1", [id]);
  return { ok: true };
});
app.post("/admin/users/:id/plan", { preHandler: admin }, async (req) => {
  const plan = ["pro", "entreprise", "gratuit"].includes(String(req.body?.plan)) ? req.body.plan : "pro";
  const months = Math.max(0, Math.min(60, Number(req.body?.months) || 1));
  const { rows } = await pool.query("SELECT pro_until FROM users WHERE id=$1", [req.params.id]);
  if (!rows[0]) return { ok: false };
  if (plan === "gratuit") { await pool.query("UPDATE users SET plan='gratuit', pro_until=NULL, state='actif' WHERE id=$1", [req.params.id]); return { ok: true }; }
  const base = rows[0].pro_until && new Date(rows[0].pro_until) > new Date() ? new Date(rows[0].pro_until) : new Date();
  base.setMonth(base.getMonth() + months);
  await pool.query("UPDATE users SET plan=$1, pro_until=$2, validated=true, state='actif' WHERE id=$3", [plan, base, req.params.id]);
  return { ok: true };
});
// Suspendre / réactiver un compte (jamais un administrateur)
app.post("/admin/users/:id/state", { preHandler: admin }, async (req, reply) => {
  const st = ["actif", "suspendu"].includes(String(req.body?.state)) ? req.body.state : null;
  if (!st) return reply.code(400).send({ error: "État invalide." });
  const { rows } = await pool.query("SELECT is_admin FROM users WHERE id=$1", [req.params.id]);
  if (rows[0]?.is_admin) return reply.code(400).send({ error: "Impossible de suspendre un administrateur." });
  await pool.query("UPDATE users SET state=$1 WHERE id=$2", [st, req.params.id]);
  return { ok: true };
});
app.get("/admin/stats", { preHandler: admin }, async () => {
  const q = async (s) => (await pool.query(s)).rows[0].n;
  return {
    users: await q("SELECT count(*) n FROM users"),
    pro: await q("SELECT count(*) n FROM users WHERE pro_until > now()"),
    codesLibres: await q("SELECT count(*) n FROM activation_codes WHERE used_by IS NULL"),
  };
});

// Gestion des bannières (admin)
app.get("/admin/ads", { preHandler: admin }, async () => { const { rows } = await pool.query("SELECT * FROM ads ORDER BY created_at DESC"); return { ads: rows }; });
app.post("/admin/ads", { preHandler: admin }, async (req) => {
  const b = req.body || {};
  const { rows } = await pool.query(
    "INSERT INTO ads(title,image,link,advertiser,active,starts,ends) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
    [String(b.title||""), String(b.image||""), String(b.link||""), String(b.advertiser||""), b.active!==false, b.starts||null, b.ends||null]);
  return { ad: rows[0] };
});
app.post("/admin/ads/:id/toggle", { preHandler: admin }, async (req) => { const { rows } = await pool.query("UPDATE ads SET active=NOT active WHERE id=$1 RETURNING *", [req.params.id]); return { ad: rows[0] }; });
app.delete("/admin/ads/:id", { preHandler: admin }, async (req) => { await pool.query("DELETE FROM ads WHERE id=$1", [req.params.id]); return { ok: true }; });

// Barre promo du haut — gestion admin
app.get("/admin/promos", { preHandler: admin }, async () => { const { rows } = await pool.query("SELECT * FROM promos ORDER BY created_at DESC"); return { promos: rows }; });
app.post("/admin/promos", { preHandler: admin }, async (req) => {
  const text = String(req.body?.text || "").trim().slice(0, 200);
  const link = String(req.body?.link || "").trim().slice(0, 400);
  const price = String(req.body?.price || "").trim().slice(0, 40);
  const oldPrice = String(req.body?.old_price || "").trim().slice(0, 40);
  const cta = (String(req.body?.cta || "").trim().slice(0, 30)) || "Souscrire";
  if (!text) return { ok: false };
  const { rows } = await pool.query("INSERT INTO promos(text,link,price,old_price,cta) VALUES($1,$2,$3,$4,$5) RETURNING *", [text, link, price, oldPrice, cta]);
  return { promo: rows[0] };
});
app.post("/admin/promos/:id/toggle", { preHandler: admin }, async (req) => { const { rows } = await pool.query("UPDATE promos SET active=NOT active WHERE id=$1 RETURNING *", [req.params.id]); return { promo: rows[0] }; });
app.delete("/admin/promos/:id", { preHandler: admin }, async (req) => { await pool.query("DELETE FROM promos WHERE id=$1", [req.params.id]); return { ok: true }; });

// --- Boîte à idées ---
// Reçoit un message (public), l'enregistre, et l'envoie par e-mail si le SMTP est configuré.
app.post("/feedback", async (req, reply) => {
  const b = req.body || {};
  const message = String(b.message || "").trim().slice(0, 4000);
  if (!message) return reply.code(400).send({ error: "Message vide." });
  const type = String(b.type || "").slice(0, 60), name = String(b.name || "").slice(0, 120), email = String(b.email || "").slice(0, 160);
  try { await pool.query("INSERT INTO feedback(type,name,email,message) VALUES($1,$2,$3,$4)", [type, name, email, message]); } catch { /* ne bloque pas */ }
  // Envoi e-mail automatique (facultatif) : nécessite SMTP_HOST, SMTP_USER, SMTP_PASS.
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FEEDBACK_TO = "contact@naamougroup.com", FEEDBACK_FROM } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    try {
      const nodemailer = (await import("nodemailer")).default;
      const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT) || 587, secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
      await t.sendMail({ from: FEEDBACK_FROM || SMTP_USER, to: FEEDBACK_TO, replyTo: email || undefined, subject: `NaamouApps — ${type || "message"}`, text: `De : ${name || "Anonyme"}\nE-mail : ${email || "non fourni"}\nType : ${type}\n\n${message}` });
    } catch (e) { app.log.warn("E-mail feedback non envoyé : " + e); }
  }
  return { ok: true };
});
app.get("/admin/feedback", { preHandler: admin }, async () => { const { rows } = await pool.query("SELECT id,type,name,email,message,created_at FROM feedback ORDER BY created_at DESC LIMIT 500"); return { feedback: rows }; });

// --- Mesure d'audience ---
// Collecte anonyme (sans cookie). Appelée par le site à chaque vue de page/outil.
app.post("/track", async (req, reply) => {
  try {
    const b = req.body || {};
    const kind = b.kind === "tool" ? "tool" : "page";
    const path = String(b.path || "/").slice(0, 200);
    const device = b.device === "mobile" ? "mobile" : "desktop";
    const vid = String(b.vid || "").slice(0, 64);
    await pool.query("INSERT INTO analytics_views(day,path,kind,views) VALUES(current_date,$1,$2,1) ON CONFLICT (day,path,kind) DO UPDATE SET views=analytics_views.views+1", [path, kind]);
    await pool.query("INSERT INTO analytics_device(day,device,cnt) VALUES(current_date,$1,1) ON CONFLICT (day,device) DO UPDATE SET cnt=analytics_device.cnt+1", [device]);
    if (vid) {
      const r = await pool.query("INSERT INTO analytics_seen(day,vid) VALUES(current_date,$1) ON CONFLICT DO NOTHING", [vid]);
      if (r.rowCount === 1) await pool.query("INSERT INTO analytics_visits(day,visitors) VALUES(current_date,1) ON CONFLICT (day) DO UPDATE SET visitors=analytics_visits.visitors+1");
    }
  } catch { /* la mesure ne doit jamais bloquer le site */ }
  reply.code(204).send();
});
// Lecture du tableau de bord (admin)
app.get("/admin/analytics", { preHandler: admin }, async (req) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const since = `current_date - interval '${days - 1} days'`;
  const rows = async (s) => (await pool.query(s)).rows;
  const one = async (s) => (await pool.query(s)).rows[0] || {};
  const tot = await one(`SELECT coalesce(sum(visitors),0) visitors FROM analytics_visits WHERE day>=${since}`);
  const views = await one(`SELECT coalesce(sum(views),0) v FROM analytics_views WHERE day>=${since}`);
  return {
    days,
    visitors: Number(tot.visitors),
    pageViews: Number(views.v),
    byDay: await rows(`SELECT to_char(g.d,'YYYY-MM-DD') AS day, coalesce(sum(av.views),0) AS views, coalesce(max(vi.visitors),0) AS visitors
      FROM (SELECT generate_series(${since}, current_date, interval '1 day')::date AS d) g
      LEFT JOIN analytics_views av ON av.day=g.d LEFT JOIN analytics_visits vi ON vi.day=g.d
      GROUP BY g.d ORDER BY g.d`),
    topTools: await rows(`SELECT path, sum(views) views FROM analytics_views WHERE kind='tool' AND day>=${since} GROUP BY path ORDER BY views DESC LIMIT 20`),
    topPages: await rows(`SELECT path, sum(views) views FROM analytics_views WHERE kind='page' AND day>=${since} GROUP BY path ORDER BY views DESC LIMIT 20`),
    devices: await rows(`SELECT device, sum(cnt) cnt FROM analytics_device WHERE day>=${since} GROUP BY device`),
  };
});

app.listen({ port: Number(PORT), host: "0.0.0.0" }).then(() => app.log.info(`API NaamouApps sur le port ${PORT}`));
