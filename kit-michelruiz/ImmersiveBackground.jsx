import React, { useEffect, useRef } from "react";
import { startImmersiveBackground } from "./immersive-background";

/**
 * Fond immersif de michelruiz.fr (identique à MR Consulting).
 * À placer une seule fois, dans le layout, avant le contenu.
 * Les sections de la page portent data-formation="0..7" (et data-canvas-x en option).
 */
export default function ImmersiveBackground() {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return undefined;
    return startImmersiveBackground(ref.current, { monogram: "MR" });
  }, []);

  return (
    <>
      {/* Halo très discret derrière les particules */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: -3,
          pointerEvents: "none",
          background:
            "radial-gradient(60vmax 60vmax at 85% 0%, rgba(77,124,255,0.09), transparent 65%), #0b0c0f",
        }}
      />
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: -2, pointerEvents: "none" }}
      />
      {/* Voile de lisibilité : assombrit le côté du texte */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: -1,
          pointerEvents: "none",
          background:
            "linear-gradient(90deg, rgba(11,12,15,0.85) 0%, rgba(11,12,15,0.25) 55%, rgba(11,12,15,0.1) 100%)",
        }}
      />
    </>
  );
}
