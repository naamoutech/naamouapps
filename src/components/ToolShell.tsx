"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";
import { load, pushRecent, toggleFavorite } from "@/lib/storage";
import { track } from "@/lib/track";
import BannerAd from "./BannerAd";
import Solitaire from "./Solitaire";

const Loading = () => <p className="py-10 text-center text-muted">Chargement de l'outil…</p>;

// Chaque outil est un module séparé, chargé seulement quand on ouvre sa page.
const modules: Record<string, React.ComponentType> = {
  "createur-logo": dynamic(() => import("@/tools/Logo"), { ssr: false, loading: Loading }),
  "cv-lettre-motivation": dynamic(() => import("@/tools/Resume"), { ssr: false, loading: Loading }),
  "lettres-attestations": dynamic(() => import("@/tools/Letters"), { ssr: false, loading: Loading }),
  "gestionnaire-taches": dynamic(() => import("@/tools/Tasks"), { ssr: false, loading: Loading }),
  "lecteur-fichiers": dynamic(() => import("@/tools/FileViewer"), { ssr: false, loading: Loading }),
  "detourage-photo": dynamic(() => import("@/tools/BgRemove"), { ssr: false, loading: Loading }),
  "retouche-photo": dynamic(() => import("@/tools/PhotoRepair"), { ssr: false, loading: Loading }),
  "tontine-journaliere": dynamic(() => import("@/tools/Tontine"), { ssr: false, loading: Loading }),
  "convertisseur-monnaie": dynamic(() => import("@/tools/Currency"), { ssr: false, loading: Loading }),
  "cout-envoi-chine-guinee": dynamic(() => import("@/tools/Freight"), { ssr: false, loading: Loading }),
  "compresser": dynamic(() => import("@/tools/Compress"), { ssr: false, loading: Loading }),
  "pdf-en-word": dynamic(() => import("@/tools/PdfToWord"), { ssr: false, loading: Loading }),
  "qr-code": dynamic(() => import("@/tools/QrCode"), { ssr: false, loading: Loading }),
  "facture-rapide": dynamic(() => import("@/tools/Invoice"), { ssr: false, loading: Loading }),
  "facturation-pro": dynamic(() => import("@/tools/Facturation"), { ssr: false, loading: Loading }),
  "marge-prix-de-vente": dynamic(() => import("@/tools/Margin"), { ssr: false, loading: Loading }),
  "tva-ht-ttc": dynamic(() => import("@/tools/Vat"), { ssr: false, loading: Loading }),
  "pret-mensualites": dynamic(() => import("@/tools/Loan"), { ssr: false, loading: Loading }),
  "fusionner-pdf": dynamic(() => import("@/tools/MergePdf"), { ssr: false, loading: Loading }),
  "photos-en-pdf": dynamic(() => import("@/tools/ImagesToPdf"), { ssr: false, loading: Loading }),
  "extraire-pages-pdf": dynamic(() => import("@/tools/SplitPdf"), { ssr: false, loading: Loading }),
  "convertisseur-unites": dynamic(() => import("@/tools/Units"), { ssr: false, loading: Loading }),
  "lien-whatsapp": dynamic(() => import("@/tools/WhatsappLink"), { ssr: false, loading: Loading }),
  "compteur-mots": dynamic(() => import("@/tools/WordCount"), { ssr: false, loading: Loading }),
  "carte-invitation": dynamic(() => import("@/tools/Invitation"), { ssr: false, loading: Loading }),
  "ardoise-credits": dynamic(() => import("@/tools/Ardoise"), { ssr: false, loading: Loading }),
  "caisse-jour": dynamic(() => import("@/tools/Caisse"), { ssr: false, loading: Loading }),
  "factures-impayees": dynamic(() => import("@/tools/UnpaidInvoices"), { ssr: false, loading: Loading }),
  "etiquettes-prix": dynamic(() => import("@/tools/PriceLabels"), { ssr: false, loading: Loading }),
  "partage-depenses": dynamic(() => import("@/tools/SplitExpenses"), { ssr: false, loading: Loading }),
  "carte-visite": dynamic(() => import("@/tools/BusinessCard"), { ssr: false, loading: Loading }),
  "bulletin-paie": dynamic(() => import("@/tools/Payslip"), { ssr: false, loading: Loading }),
  "convertisseur-images": dynamic(() => import("@/tools/ImageConvert"), { ssr: false, loading: Loading }),
  "signature-document": dynamic(() => import("@/tools/SignPdf"), { ssr: false, loading: Loading }),
  "naamvpn": dynamic(() => import("@/tools/NaamVPN"), { ssr: false, loading: Loading }),
  "quittance-loyer": dynamic(() => import("@/tools/RentReceipt"), { ssr: false, loading: Loading }),
  "reconnaissance-dette": dynamic(() => import("@/tools/DebtAck"), { ssr: false, loading: Loading }),
  "recu-cotisation": dynamic(() => import("@/tools/ContribReceipt"), { ssr: false, loading: Loading }),
  "contrat-simple": dynamic(() => import("@/tools/SimpleContract"), { ssr: false, loading: Loading }),
  "tableau-reunion": dynamic(() => import("@/tools/Board"), { ssr: false, loading: Loading }),
  "createur-visuels": dynamic(() => import("@/tools/SocialVisual"), { ssr: false, loading: Loading }),
  "modeles-messages": dynamic(() => import("@/tools/MessageTemplates"), { ssr: false, loading: Loading }),
  "gestion-reunion": dynamic(() => import("@/tools/MeetingManager"), { ssr: false, loading: Loading }),
  "inspection-hse": dynamic(() => import("@/tools/HseInspection"), { ssr: false, loading: Loading }),
  "boite-idees": dynamic(() => import("@/tools/Suggestions"), { ssr: false, loading: Loading }),
  "planning-publication": dynamic(() => import("@/tools/PublishPlanner"), { ssr: false, loading: Loading }),
  "filigrane": dynamic(() => import("@/tools/Watermark"), { ssr: false, loading: Loading }),
  "billetterie": dynamic(() => import("@/tools/Tickets"), { ssr: false, loading: Loading }),
  "badges-nominatifs": dynamic(() => import("@/tools/Badges"), { ssr: false, loading: Loading }),
  "tirage-sort": dynamic(() => import("@/tools/Lottery"), { ssr: false, loading: Loading }),
  "annonce-deces": dynamic(() => import("@/tools/DeathNotice"), { ssr: false, loading: Loading }),
  "discours-ceremonie": dynamic(() => import("@/tools/Speech"), { ssr: false, loading: Loading }),
  "texte-en-image": dynamic(() => import("@/tools/TextToImage"), { ssr: false, loading: Loading }),
};

class Guard extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p className="rounded-lg bg-red-50 p-4 text-red-700">
        Cet outil a rencontré un problème. Rechargez la page ; les autres outils fonctionnent normalement.
      </p>
    ) : (
      this.props.children
    );
  }
}

export default function ToolShell({ id, name, icon, description }: { id: string; name: string; icon: string; description: string }) {
  const [fav, setFav] = useState(false);
  useEffect(() => {
    pushRecent(id);
    setFav(load<string[]>("favoris", []).includes(id));
    track("tool", id.split("/").pop() || id);
  }, [id]);
  const Tool = modules[id.split("/").pop() || id];

  return (
    <>
      <div className="hide-solo mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold sm:gap-3 sm:text-3xl">
            {icon.startsWith("/") ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={icon} alt="" className="h-8 w-8 object-contain sm:h-10 sm:w-10" /> : <span>{icon}</span>} {name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
        <Solitaire name={name} icon={icon} />
        <button onClick={() => setFav(toggleFavorite(id).includes(id))} className="btn-ghost px-3 py-2 text-sm sm:px-4 sm:py-2.5 sm:text-base">
          <span className="text-accent">{fav ? "★" : "☆"}</span> <span className="sm:hidden">{fav ? "Favori" : "Favoris"}</span><span className="hidden sm:inline">{fav ? "Dans vos favoris" : "Ajouter aux favoris"}</span>
        </button>
        </div>
      </div>
      <BannerAd />
      <div className="tool-window card mt-5 p-4 sm:mt-6 sm:p-5 md:p-8">
        <Guard>{Tool ? <Tool /> : <p>Outil introuvable.</p>}</Guard>
      </div>
    </>
  );
}
