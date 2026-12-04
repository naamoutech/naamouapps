// Crée les tables puis, si demandé, l'administrateur.
// DATABASE_URL=... [ADMIN_LOGIN=... ADMIN_PASSWORD=...] node init-db.js
import pg from "pg"; import bcrypt from "bcryptjs"; import { readFileSync } from "fs";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
console.log("Base initialisée.");

// Administrateur : identifiants pris dans l'environnement (jamais dans le code).
const { ADMIN_LOGIN, ADMIN_PASSWORD } = process.env;
if (ADMIN_LOGIN && ADMIN_PASSWORD) {
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const far = new Date(Date.now() + 100 * 365 * 864e5).toISOString(); // Pro "à vie" pour l'admin
  await pool.query(
    `INSERT INTO users(login,name,pass_hash,is_admin,plan,pro_until,trial_ends_at)
     VALUES($1,'Administrateur',$2,true,'entreprise',$3,now())
     ON CONFLICT (login) DO UPDATE SET pass_hash=$2, is_admin=true, plan='entreprise', pro_until=$3`,
    [ADMIN_LOGIN, hash, far]
  );
  console.log("Administrateur prêt :", ADMIN_LOGIN);
} else {
  console.log("Pas d'admin créé (définissez ADMIN_LOGIN et ADMIN_PASSWORD pour en créer un).");
}
await pool.end();
