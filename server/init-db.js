// Crée les tables à partir de schema.sql : DATABASE_URL=... node init-db.js
import pg from "pg"; import { readFileSync } from "fs";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
console.log("Base initialisée."); await pool.end();
