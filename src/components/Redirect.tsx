"use client";
import { useEffect } from "react";

// Ancienne adresse : renvoie vers la nouvelle place de la page
export default function Redirect({ to }: { to: string }) {
  useEffect(() => { location.replace(to + location.search); }, [to]);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <p className="py-20 text-center text-muted">Cette page a changé d&apos;adresse. <a href={to} className="font-semibold text-brand underline">Continuer</a></p>
    </>
  );
}
