"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";
import { load, pushRecent, toggleFavorite } from "@/lib/storage";

const Loading = () => <p className="py-10 text-center text-muted">Chargement de l'outil…</p>;

// Chaque outil est un module séparé, chargé seulement quand on ouvre sa page.
const modules: Record<string, React.ComponentType> = {
  "creation/createur-logo": dynamic(() => import("@/tools/Logo"), { ssr: false, loading: Loading }),
  "creation/cv-lettre-motivation": dynamic(() => import("@/tools/Resume"), { ssr: false, loading: Loading }),
  "creation/lettres-attestations": dynamic(() => import("@/tools/Letters"), { ssr: false, loading: Loading }),
  "gestion/gestionnaire-taches": dynamic(() => import("@/tools/Tasks"), { ssr: false, loading: Loading }),
  "fichiers/lecteur-fichiers": dynamic(() => import("@/tools/FileViewer"), { ssr: false, loading: Loading }),
  "creation/detourage-photo": dynamic(() => import("@/tools/BgRemove"), { ssr: false, loading: Loading }),
  "creation/retouche-photo": dynamic(() => import("@/tools/PhotoRepair"), { ssr: false, loading: Loading }),
  "gestion/tontine-journaliere": dynamic(() => import("@/tools/Tontine"), { ssr: false, loading: Loading }),
  "argent/convertisseur-monnaie": dynamic(() => import("@/tools/Currency"), { ssr: false, loading: Loading }),
  "commerce/cout-envoi-chine-guinee": dynamic(() => import("@/tools/Freight"), { ssr: false, loading: Loading }),
  "fichiers/compresser": dynamic(() => import("@/tools/Compress"), { ssr: false, loading: Loading }),
  "pratique/qr-code": dynamic(() => import("@/tools/QrCode"), { ssr: false, loading: Loading }),
  "commerce/facture-rapide": dynamic(() => import("@/tools/Invoice"), { ssr: false, loading: Loading }),
  "commerce/marge-prix-de-vente": dynamic(() => import("@/tools/Margin"), { ssr: false, loading: Loading }),
  "argent/tva-ht-ttc": dynamic(() => import("@/tools/Vat"), { ssr: false, loading: Loading }),
  "argent/pret-mensualites": dynamic(() => import("@/tools/Loan"), { ssr: false, loading: Loading }),
  "fichiers/fusionner-pdf": dynamic(() => import("@/tools/MergePdf"), { ssr: false, loading: Loading }),
  "fichiers/photos-en-pdf": dynamic(() => import("@/tools/ImagesToPdf"), { ssr: false, loading: Loading }),
  "fichiers/extraire-pages-pdf": dynamic(() => import("@/tools/SplitPdf"), { ssr: false, loading: Loading }),
  "pratique/convertisseur-unites": dynamic(() => import("@/tools/Units"), { ssr: false, loading: Loading }),
  "pratique/lien-whatsapp": dynamic(() => import("@/tools/WhatsappLink"), { ssr: false, loading: Loading }),
  "pratique/compteur-mots": dynamic(() => import("@/tools/WordCount"), { ssr: false, loading: Loading }),
  "pratique/texte-en-image": dynamic(() => import("@/tools/TextToImage"), { ssr: false, loading: Loading }),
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
  }, [id]);
  const Tool = modules[id];

  return (
    <>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold">
            <span>{icon}</span> {name}
          </h1>
          <p className="mt-2 max-w-2xl text-muted">{description}</p>
        </div>
        <button onClick={() => setFav(toggleFavorite(id).includes(id))} className="btn-ghost">
          <span className="text-accent">{fav ? "★" : "☆"}</span> {fav ? "Dans vos favoris" : "Ajouter aux favoris"}
        </button>
      </div>
      <div className="card mt-6 p-5 md:p-8">
        <Guard>{Tool ? <Tool /> : <p>Outil introuvable.</p>}</Guard>
      </div>
    </>
  );
}
