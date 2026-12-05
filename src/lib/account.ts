"use client";
// Comptes Espace Pro : inscription, connexion, statut, activation par code, appareils.
// Tout passe par l'API (VPS). Le plan réel pilote le déverrouillage des fonctions (voir plan.ts).
import { API_BASE } from "./api";
import { load, save } from "./storage";
import { notifyPlanChange, type Plan } from "./plan";

export interface Device { id: string; label: string; at: string | null }
export interface Status {
  name: string; login: string; isAdmin: boolean; plan: Plan; isPro: boolean; proUntil?: string;
  inTrial: boolean; trialEndsAt?: string; trialDaysLeft: number; showAds: boolean;
  maxDevices: number; deviceCount: number; devices?: Device[];
}
interface Auth { token?: string; plan?: Plan; until?: string; name?: string; login?: string; isAdmin?: boolean; status?: Status }

function setAuth(token: string, status: Status) {
  // Pendant l'essai, l'utilisateur a les fonctions Pro ; sinon on suit l'offre réelle.
  const plan: Plan = status.isPro ? status.plan : (status.inTrial ? "pro" : "gratuit");
  const until = status.proUntil || status.trialEndsAt || undefined;
  save("auth", { token, plan, until, name: status.name, login: status.login, isAdmin: status.isAdmin, status } as Auth);
  notifyPlanChange();
}
export const getToken = () => load<Auth>("auth", {}).token || "";
export const getStatus = () => load<Auth>("auth", {}).status || null;
export function logout() { save("auth", {}); notifyPlanChange(); }

async function api(path: string, opt: { method?: string; body?: unknown; auth?: boolean } = {}) {
  if (!API_BASE) throw new Error("Espace Pro bientôt disponible (serveur en cours d'installation).");
  const headers: Record<string, string> = {};
  if (opt.body !== undefined) headers["Content-Type"] = "application/json";
  if (opt.auth) headers.Authorization = "Bearer " + getToken();
  const r = await fetch(API_BASE + path, { method: opt.method || "GET", headers, body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Erreur du serveur.");
  return d;
}

function deviceId() { let v = load<string>("deviceid", ""); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); save("deviceid", v); } return v; }
const deviceLabel = () => { const ua = typeof navigator !== "undefined" ? navigator.userAgent : ""; const mob = /Mobi|Android|iPhone|iPad/.test(ua); return (mob ? "Téléphone" : "Ordinateur") + " · " + new Date().toLocaleDateString("fr-FR"); };

export let lastValidateLink = "";
export async function signup(login: string, password: string, name: string) { const d = await api("/auth/signup", { method: "POST", body: { login, password, name } }); setAuth(d.token, d.status); lastValidateLink = d.validateLink || ""; await registerDevice().catch(() => {}); return d.status as Status; }
export async function login(login: string, password: string) { const d = await api("/auth/login", { method: "POST", body: { login, password } }); setAuth(d.token, d.status); await registerDevice().catch(() => {}); return d.status as Status; }
export async function refreshMe() { if (!getToken() || !API_BASE) return null; try { const d = await api("/me", { auth: true }); setAuth(getToken(), d.status); return d.status as Status; } catch (e) { if (String(e).toLowerCase().includes("connect")) logout(); return null; } }
export async function redeem(code: string) { const d = await api("/pro/redeem", { method: "POST", auth: true, body: { code } }); setAuth(getToken(), d.status); return d.status as Status; }
export async function cancelPlan() { const d = await api("/pro/cancel", { method: "POST", auth: true }); setAuth(getToken(), d.status); return d.status as Status; }
export async function forgotPassword(login: string) { await api("/auth/forgot", { method: "POST", body: { login } }); return true; }
export async function resetPassword(login: string, code: string, password: string) { await api("/auth/reset", { method: "POST", body: { login, code, password } }); return true; }
export async function registerDevice() { const d = await api("/device/register", { method: "POST", auth: true, body: { deviceId: deviceId(), label: deviceLabel() } }); setAuth(getToken(), d.status); return d.status as Status; }
export async function removeDevice(id: string) { const d = await api("/device/remove", { method: "POST", auth: true, body: { deviceId: id } }); setAuth(getToken(), d.status); return d.status as Status; }
export const thisDeviceId = () => deviceId();
