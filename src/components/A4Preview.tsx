"use client";
import { useEffect, useRef, useState } from "react";

// Affiche une page A4 réduite pour tenir dans la colonne, sans changer la taille imprimée.
export default function A4Preview({ children, editable = false }: { children: React.ReactNode; editable?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => box.current && setScale(Math.min(1, box.current.clientWidth / 794));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div ref={box} className="a4-wrap w-full">
      <div style={{ height: 1123 * scale }}>
        <div id="print-area" className="a4 origin-top-left" style={{ transform: `scale(${scale})` }}
          contentEditable={editable} suppressContentEditableWarning spellCheck={editable}>
          {children}
        </div>
      </div>
    </div>
  );
}
