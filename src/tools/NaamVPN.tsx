"use client";
import { useEffect, useState } from "react";
import nacl from "tweetnacl";
import QRCode from "qrcode";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";

// NaamVPN : votre propre VPN (protocole WireGuard) sur votre serveur.
// Toutes les clés sont créées dans le navigateur ; rien n'est envoyé à NaamouApps.

interface Device { id: string; name: string; priv: string; pub: string; psk: string; ip: number }
interface Vpn { host: string; port: string; dns: string; mode: "tout" | "sauf-local" | "liste"; list: string; srvPriv: string; srvPub: string; devices: Device[] }

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const keypair = () => { const k = nacl.box.keyPair(); return { priv: b64(k.secretKey), pub: b64(k.publicKey) }; };
const psk = () => b64(nacl.randomBytes(32));
const uid = () => Math.random().toString(36).slice(2, 9);
const NET = "10.66.0";

// --- Calcul des plages d'adresses (tunnel partiel) ---
const ip2n = (s: string) => s.split(".").reduce((a, b) => a * 256 + (+b), 0);
const n2ip = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");
type R = [number, number];
const cidr = (c: string): R | null => {
  const m = c.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?$/); if (!m) return null;
  const bits = m[2] ? +m[2] : 32, size = 2 ** (32 - bits), start = Math.floor(ip2n(m[1]) / size) * size;
  return [start, start + size - 1];
};
function subtract(base: R[], cut: R): R[] {
  const out: R[] = [];
  for (const [a, b] of base) {
    if (cut[1] < a || cut[0] > b) { out.push([a, b]); continue; }
    if (cut[0] > a) out.push([a, cut[0] - 1]);
    if (cut[1] < b) out.push([cut[1] + 1, b]);
  }
  return out;
}
function toCidrs([a, b]: R): string[] {
  const res: string[] = [];
  while (a <= b) {
    let size = 1;
    while (a % (size * 2) === 0 && a + size * 2 - 1 <= b && size < 2 ** 32) size *= 2;
    res.push(`${n2ip(a)}/${32 - Math.log2(size)}`); a += size;
  }
  return res;
}
const LOCAL = ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "169.254.0.0/16"];

function allowed(v: Vpn): string {
  if (v.mode === "tout") return "0.0.0.0/0, ::/0";
  const items = v.list.split(/[\s,;]+/).filter(Boolean);
  if (v.mode === "liste") return [`${NET}.0/24`, ...items.filter((x) => cidr(x))].join(", ");
  let r: R[] = [[0, 2 ** 32 - 1]];
  for (const c of [...LOCAL, ...items]) { const x = cidr(c); if (x) r = subtract(r, x); }
  return [...r.flatMap(toCidrs), "::/0"].join(", ");
}

const clientConf = (v: Vpn, d: Device) => `# NaamVPN — ${d.name}
[Interface]
PrivateKey = ${d.priv}
Address = ${NET}.${d.ip}/32
DNS = ${v.dns || "1.1.1.1, 9.9.9.9"}

[Peer]
PublicKey = ${v.srvPub}
PresharedKey = ${d.psk}
Endpoint = ${v.host || "IP-DU-SERVEUR"}:${v.port || "51820"}
AllowedIPs = ${allowed(v)}
PersistentKeepalive = 25
`;

const serverScript = (v: Vpn) => `#!/bin/bash
# NaamVPN — installation du serveur (Ubuntu ou Debian). À lancer en root : bash naamvpn.sh
set -e
apt-get update -y && apt-get install -y wireguard iptables
IFACE=$(ip route show default | awk '{print $5; exit}')
echo "net.ipv4.ip_forward=1" > /etc/sysctl.d/99-naamvpn.conf && sysctl --system >/dev/null
umask 077
cat > /etc/wireguard/wg0.conf <<EOF
[Interface]
Address = ${NET}.1/24
ListenPort = ${v.port || "51820"}
PrivateKey = ${v.srvPriv}
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -A FORWARD -o wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o $IFACE -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -D FORWARD -o wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o $IFACE -j MASQUERADE
${v.devices.map((d) => `
# ${d.name}
[Peer]
PublicKey = ${d.pub}
PresharedKey = ${d.psk}
AllowedIPs = ${NET}.${d.ip}/32`).join("\n")}
EOF
command -v ufw >/dev/null && ufw allow ${v.port || "51820"}/udp || true
systemctl enable wg-quick@wg0 >/dev/null 2>&1
systemctl restart wg-quick@wg0
echo "NaamVPN est actif. Appareils : ${v.devices.length}"
`;

const fresh = (): Vpn => { const k = keypair(); return { host: "", port: "51820", dns: "1.1.1.1, 9.9.9.9", mode: "tout", list: "", srvPriv: k.priv, srvPub: k.pub, devices: [] }; };

function Qr({ text }: { text: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(text, { margin: 1, width: 280, errorCorrectionLevel: "M" }).then(setSrc); }, [text]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="QR code de configuration" className="h-56 w-56 rounded-lg border border-line bg-white p-1" /> : null;
}

const FEATURES = [
  ["🆓", "Gratuit, sans abonnement", "Vous payez seulement votre serveur. Autant d'appareils que vous voulez, sans limite de données."],
  ["🙈", "Aucun journal", "Vous êtes le seul administrateur. Votre trafic ne passe par aucun intermédiaire, et les clés sont créées dans votre navigateur."],
  ["⚡", "Rapide et léger", "Un protocole moderne et chiffré de bout en bout, qui consomme peu de batterie et de forfait."],
];
const USES = [
  ["📶", "Wi-Fi public", "Café, hôtel, aéroport, école : votre connexion est chiffrée, personne sur le réseau ne voit ce que vous faites."],
  ["🌐", "Réseaux restreints", "Retrouvez vos outils de travail et vos messageries là où c'est autorisé. Sur les réseaux très filtrés, la connexion peut être bloquée."],
  ["🔀", "Tunnel partiel", "Tout faire passer par le VPN, tout sauf votre réseau local (imprimante, box), ou seulement certaines adresses."],
];
const FAQ = [
  ["De quoi ai-je besoin ?", "Un serveur Linux (Ubuntu ou Debian) avec une adresse IP publique, par exemple un petit VPS, et l'application officielle WireGuard, gratuite, sur chaque appareil (Android, iPhone, Windows, Mac, Linux)."],
  ["Est-ce que NaamouApps voit mon trafic ?", "Non. Votre trafic va directement de vos appareils à votre serveur. Les clés sont créées dans ce navigateur et ne sont envoyées nulle part."],
  ["Mon adresse IP est-elle cachée ?", "Les sites voient l'adresse IP de votre serveur, pas celle de votre appareil. Le pays affiché est celui de votre serveur."],
  ["Comment ajouter un appareil plus tard ?", "Revenez ici (sur le même navigateur), ajoutez l'appareil, puis relancez le nouveau script sur le serveur. Les anciens appareils continuent de fonctionner."],
  ["Le VPN marche-t-il partout ?", "Il fonctionne sur la plupart des réseaux. Certains réseaux d'entreprise ou pays filtrent fortement ce type de connexion : elle peut alors être bloquée. Changer le port (par exemple 443) aide parfois."],
  ["Est-ce légal ?", "Un VPN est légal dans la plupart des pays, mais certains pays limitent ou encadrent leur usage. Renseignez-vous sur les règles du pays où vous vous trouvez. Utilisez NaamVPN de façon responsable."],
  ["Que faire si je perds mes clés ?", "Cliquez sur « Recommencer » pour créer de nouvelles clés, relancez le script sur le serveur et scannez les nouveaux QR codes. Pensez à télécharger la sauvegarde."],
];

export default function NaamVPN() {
  const [v, setV] = useState<Vpn | null>(null);
  const [name, setName] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setV(load<Vpn | null>("naamvpn", null) || fresh()); }, []);
  useEffect(() => { if (v) save("naamvpn", v); }, [v]);
  if (!v) return null;
  const up = (p: Partial<Vpn>) => setV({ ...v, ...p });

  const addDevice = () => {
    const n = name.trim() || `Appareil ${v.devices.length + 1}`;
    const used = new Set(v.devices.map((d) => d.ip)); let ip = 2; while (used.has(ip)) ip++;
    if (ip > 254) return;
    const k = keypair(), d: Device = { id: uid(), name: n, priv: k.priv, pub: k.pub, psk: psk(), ip };
    up({ devices: [...v.devices, d] }); setName(""); setOpen(d.id);
  };
  const copyScript = async () => { await navigator.clipboard.writeText(serverScript(v)); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const zipAll = async () => {
    const JSZip = (await import("jszip")).default; const z = new JSZip();
    z.file("naamvpn.sh", serverScript(v));
    v.devices.forEach((d) => z.file(`${d.name.replace(/[^\p{L}\d -]/gu, "").trim() || d.id}.conf`, clientConf(v, d)));
    z.file("LISEZ-MOI.txt", "1. Copiez naamvpn.sh sur votre serveur et lancez : sudo bash naamvpn.sh\n2. Importez chaque fichier .conf dans l'application WireGuard (ou scannez le QR code sur NaamouApps).\nGardez ces fichiers secrets : ils contiennent les clés de votre VPN.\n");
    download(await z.generateAsync({ type: "blob" }), "NaamVPN.zip");
  };
  const ready = v.host.trim() && v.devices.length > 0;

  return (
    <div className="space-y-12">
      {/* Présentation */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-dark to-brand p-6 text-white md:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">NaamVPN</p>
        <h2 className="mt-1 text-2xl font-extrabold md:text-4xl">Votre VPN privé, sur votre propre serveur.</h2>
        <p className="mt-3 max-w-2xl text-white/85">Sécurisez votre connexion, cachez votre adresse IP et naviguez en privé, même sur un Wi-Fi public. Mise en place en quelques minutes, sans abonnement.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#creer-vpn" className="rounded-xl bg-accent px-5 py-3 font-bold text-white shadow-lg hover:brightness-110">Créer mon VPN ↓</a>
          <a href="#vpn-etapes" className="rounded-xl border border-white/50 px-5 py-3 font-semibold hover:bg-white/10">Comment ça marche</a>
        </div>
        <p className="mt-4 text-xs text-white/70">Gratuit · Sans inscription · Clés créées dans votre navigateur</p>
      </section>

      <section>
        <h3 className="text-center text-xl font-extrabold md:text-2xl">Pourquoi NaamVPN ?</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {FEATURES.map(([i, t, d]) => <div key={t} className="rounded-xl border border-line bg-white p-5"><span className="text-3xl">{i}</span><p className="mt-2 font-bold">{t}</p><p className="mt-1 text-sm text-muted">{d}</p></div>)}
        </div>
      </section>

      <section>
        <h3 className="text-center text-xl font-extrabold md:text-2xl">Pour vos usages de tous les jours</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {USES.map(([i, t, d]) => <div key={t} className="rounded-xl bg-brand-soft p-5"><span className="text-3xl">{i}</span><p className="mt-2 font-bold text-brand-dark">{t}</p><p className="mt-1 text-sm text-ink/80">{d}</p></div>)}
        </div>
      </section>

      <section id="vpn-etapes" className="scroll-mt-24">
        <h3 className="text-center text-xl font-extrabold md:text-2xl">Connecté en 3 étapes</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[["1", "Préparez un serveur", "Un VPS Linux (Ubuntu ou Debian). Notez son adresse IP."], ["2", "Lancez le script", "Collez le script NaamVPN sur le serveur : il installe et configure tout."], ["3", "Scannez le QR code", "Dans l'application WireGuard, scannez le QR code de chaque appareil. C'est fini."]].map(([n, t, d]) => (
            <div key={n} className="rounded-xl border border-line bg-white p-5"><span className="grid h-9 w-9 place-items-center rounded-full bg-accent font-bold text-white">{n}</span><p className="mt-3 font-bold">{t}</p><p className="mt-1 text-sm text-muted">{d}</p></div>
          ))}
        </div>
      </section>

      {/* Outil */}
      <section id="creer-vpn" className="scroll-mt-24 rounded-2xl border-2 border-brand/20 bg-white p-5 md:p-8">
        <h3 className="text-xl font-extrabold md:text-2xl">Créer mon VPN</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="md:col-span-2"><span className="label">Adresse IP (ou nom de domaine) de votre serveur</span>
            <input className="field" value={v.host} onChange={(e) => up({ host: e.target.value.trim() })} placeholder="ex. 203.0.113.10" /></label>
          <label><span className="label">Port</span><input className="field" inputMode="numeric" value={v.port} onChange={(e) => up({ port: e.target.value.replace(/\D/g, "") })} /></label>
          <label className="md:col-span-3"><span className="label">Serveurs DNS</span><input className="field" value={v.dns} onChange={(e) => up({ dns: e.target.value })} /></label>
        </div>

        <div className="mt-5">
          <span className="label">Ce qui passe par le VPN</span>
          <div className="flex flex-wrap gap-2">
            {([["tout", "Tout le trafic"], ["sauf-local", "Tout, sauf le réseau local"], ["liste", "Seulement certaines adresses"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => up({ mode: k })} className={`rounded-full border px-4 py-1.5 text-sm ${v.mode === k ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{l}</button>
            ))}
          </div>
          {v.mode !== "tout" && (
            <textarea className="field mt-2 h-20 font-mono text-sm" value={v.list} onChange={(e) => up({ list: e.target.value })}
              placeholder={v.mode === "liste" ? "Adresses à faire passer par le VPN, ex. 8.8.8.8, 142.250.0.0/15" : "Adresses à exclure en plus du réseau local (facultatif), ex. 41.82.0.0/16"} />
          )}
          {v.mode !== "tout" && <p className="mt-1 text-xs text-muted">Indiquez des adresses IP ou des plages (ex. 41.82.0.0/16). Les noms de sites ne sont pas acceptés par le protocole.</p>}
        </div>

        <div className="mt-6">
          <span className="label">Vos appareils ({v.devices.length})</span>
          <div className="flex gap-2">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addDevice()} placeholder="Nom de l'appareil, ex. Téléphone de Fatou" />
            <button className="btn whitespace-nowrap" onClick={addDevice}>➕ Ajouter</button>
          </div>
          <div className="mt-3 space-y-2">
            {v.devices.map((d) => (
              <div key={d.id} className="rounded-xl border border-line">
                <div className="flex items-center gap-3 p-3">
                  <span className="text-xl">📱</span>
                  <button className="flex-1 text-left font-semibold" onClick={() => setOpen(open === d.id ? null : d.id)}>{d.name} <span className="text-xs font-normal text-muted">· {NET}.{d.ip}</span></button>
                  <button className="btn-ghost text-sm" onClick={() => setOpen(open === d.id ? null : d.id)}>{open === d.id ? "Fermer" : "QR code"}</button>
                  <button className="btn-ghost text-sm" onClick={() => up({ devices: v.devices.filter((x) => x.id !== d.id) })} aria-label="Retirer">✕</button>
                </div>
                {open === d.id && (
                  <div className="flex flex-col items-center gap-4 border-t border-line p-4 md:flex-row md:items-start">
                    {v.host ? <Qr text={clientConf(v, d)} /> : <p className="w-56 text-sm text-muted">Indiquez d&apos;abord l&apos;adresse IP du serveur pour afficher le QR code.</p>}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-muted">Dans l&apos;application WireGuard : « + » puis « Scanner un QR code ». Ou téléchargez le fichier et importez-le.</p>
                      <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-ink p-3 text-xs text-white">{clientConf(v, d)}</pre>
                      <button className="btn-ghost mt-2 text-sm" onClick={() => download(new Blob([clientConf(v, d)], { type: "text/plain" }), `${d.name}.conf`)}>⬇ Télécharger {d.name}.conf</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <span className="label">Script d&apos;installation du serveur</span>
          <p className="mb-2 text-sm text-muted">Connectez-vous à votre serveur (SSH ou terminal de votre hébergeur), collez ce script dans un fichier <code>naamvpn.sh</code> puis lancez <code>sudo bash naamvpn.sh</code>. Relancez-le après chaque ajout ou retrait d&apos;appareil.</p>
          <pre className="max-h-64 overflow-auto rounded-lg bg-ink p-3 text-xs text-white">{serverScript(v)}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" onClick={copyScript} disabled={!v.devices.length}>{copied ? "✔ Copié" : "📋 Copier le script"}</button>
            <button className="btn-ghost" onClick={zipAll} disabled={!ready}>⬇ Tout télécharger (sauvegarde)</button>
            <button className="btn-ghost text-sm" onClick={() => { if (window.confirm("Créer de nouvelles clés ? Les appareils actuels devront être reconfigurés.")) setV(fresh()); }}>↺ Recommencer</button>
          </div>
          {!ready && <p className="mt-2 text-xs text-muted">Indiquez l&apos;adresse du serveur et ajoutez au moins un appareil.</p>}
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">🔐 Ces clés sont gardées seulement dans ce navigateur. Ne partagez pas les fichiers .conf : ils donnent accès à votre VPN.</p>
        </div>
      </section>

      <section>
        <h3 className="text-center text-xl font-extrabold md:text-2xl">Questions fréquentes</h3>
        <div className="mx-auto mt-5 max-w-3xl space-y-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-sm text-muted">{a}</p></details>
          ))}
        </div>
      </section>
    </div>
  );
}
