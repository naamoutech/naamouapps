// API NaamouApps — comptes, essai de 10 jours, statut Pro, codes d'activation.
// Démarrage : DATABASE_URL=... JWT_SECRET=... ADMIN_KEY=... node index.js
import Fastify from "fastify";
import cors from "@fastify/cors";
import pg from "pg";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const { DATABASE_URL, JWT_SECRET, ADMIN_KEY, PORT = 8080, TRIAL_DAYS = 10, CORS_ORIGIN = "*" } = process.env;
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
  const trial = !pro && new Date(u.trial_ends_at).getTime() > now;
  const plan = pro ? (u.plan && u.plan !== "gratuit" ? u.plan : "pro") : "gratuit";
  const devices = Array.isArray(u.devices) ? u.devices : [];
  return {
    name: u.name || "", login: u.login, isAdmin: !!u.is_admin,
    plan, isPro: !!pro, proUntil: u.pro_until,
    inTrial: trial, trialEndsAt: u.trial_ends_at,
    trialDaysLeft: trial ? Math.ceil((new Date(u.trial_ends_at).getTime() - now) / DAY) : 0,
    showAds: !pro && !trial,
    maxDevices: maxDevices(plan), deviceCount: devices.length,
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

app.get("/health", async () => ({ ok: true }));
// Grille des offres (pour la page « Passer à Pro »)
app.get("/plans", async () => ({ plans: PLANS, currency: "GNF" }));
// Bannières actives à afficher (public) : actives et dans la période
app.get("/ads", async () => {
  const { rows } = await pool.query("SELECT id,title,image,link FROM ads WHERE active=true AND (starts IS NULL OR starts<=now()) AND (ends IS NULL OR ends>=now()) ORDER BY created_at DESC LIMIT 20");
  return { ads: rows };
});

// Inscription : crée le compte avec 10 jours d'essai sans pub
app.post("/auth/signup", async (req, reply) => {
  const login = normLogin(req.body?.login), password = String(req.body?.password || ""), name = String(req.body?.name || "").trim();
  if (login.length < 4 || password.length < 6) return reply.code(400).send({ error: "Identifiant (4+) et mot de passe (6+) requis." });
  const hash = await bcrypt.hash(password, 10);
  const trial = new Date(Date.now() + TRIAL_DAYS * DAY);
  try {
    const { rows } = await pool.query("INSERT INTO users(login,name,pass_hash,trial_ends_at) VALUES($1,$2,$3,$4) RETURNING *", [login, name, hash, trial]);
    return { token: sign(rows[0]), status: status(rows[0]) };
  } catch (e) { if (e.code === "23505") return reply.code(409).send({ error: "Ce compte existe déjà. Connectez-vous." }); throw e; }
});

// Connexion
app.post("/auth/login", async (req, reply) => {
  const login = normLogin(req.body?.login), password = String(req.body?.password || "");
  const { rows } = await pool.query("SELECT * FROM users WHERE login=$1", [login]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].pass_hash))) return reply.code(401).send({ error: "Identifiant ou mot de passe incorrect." });
  return { token: sign(rows[0]), status: status(rows[0]) };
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
    await client.query("UPDATE users SET pro_until=$1, plan=$2 WHERE id=$3", [until, newPlan, req.user.id]);
    await client.query("UPDATE activation_codes SET used_by=$1, used_at=now() WHERE code=$2", [req.user.id, code]);
    await client.query("INSERT INTO activations(user_id,code,months) VALUES($1,$2,$3)", [req.user.id, code, c.months]);
    await client.query("COMMIT");
    const { rows: u } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
    return { ok: true, status: status(u[0]) };
  } catch (e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); }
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
app.get("/admin/codes", { preHandler: admin }, async () => { const { rows } = await pool.query("SELECT code,months,note,created_at,used_by,used_at FROM activation_codes ORDER BY created_at DESC LIMIT 500"); return { codes: rows }; });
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

app.listen({ port: Number(PORT), host: "0.0.0.0" }).then(() => app.log.info(`API NaamouApps sur le port ${PORT}`));
