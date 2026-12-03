"use client";
import { useEffect, useRef, useState } from "react";
import { SignatureLayer, SignatureTools, useSignature } from "./Signature";

// Affiche une page A4 réduite pour tenir dans la colonne, sans changer la taille imprimée.
export default function A4Preview({ children, editable = false, sign }: { children: React.ReactNode; editable?: boolean; sign?: string }) {
  const [sig, setSig] = useSignature(sign || "doc");
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(1123);
  useEffect(() => {
    const fit = () => box.current && setScale(Math.min(1, box.current.clientWidth / 794));
    fit();
    const ro = new ResizeObserver(() => { fit(); if (page.current) setH(page.current.offsetHeight); });
    if (box.current) ro.observe(box.current);
    if (page.current) ro.observe(page.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="w-full min-w-0 space-y-3">
    {sign && <SignatureTools state={sig} setState={setSig} />}
    <div ref={box} className="w-full min-w-0">
      <div style={{ height: h * scale, width: 794 * scale, overflow: "hidden" }}>
        <div ref={page} id="print-area" className="a4 relative origin-top-left" style={{ transform: `scale(${scale})` }}
          contentEditable={editable} suppressContentEditableWarning spellCheck={editable}>
          {children}
          {sign && <SignatureLayer state={sig} setState={setSig} />}
        </div>
      </div>
    </div>
    </div>
  );
}
