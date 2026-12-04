"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle, Download } from "lucide-react";

/**
 * Vérifie si le navigateur peut créer un contexte WebGL (ou WebGL2).
 * À appeler côté client uniquement.
 */
function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return !!gl;
  } catch {
    return false;
  }
}

export function Model3DViewer({
  src,
  poster,
  alt,
}: {
  src: string;
  poster?: string;
  alt?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [webglMissing, setWebglMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Détection WebGL + enregistrement du custom element
  useEffect(() => {
    let cancelled = false;

    // Si WebGL n'est pas dispo du tout → fallback immédiat
    if (!hasWebGLSupport()) {
      setWebglMissing(true);
      return;
    }

    (async () => {
      try {
        if (!customElements.get("model-viewer")) {
          await import("@google/model-viewer");
        }
        if (!cancelled) setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError("Impossible de charger la visionneuse 3D.");
          console.error("[Model3DViewer] load error:", err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Écoute de l'événement 'error' du <model-viewer>
  //    (couvre le cas où WebGL est présent mais le contexte échoue)
  useEffect(() => {
    if (!ready || !containerRef.current) return;
    const el = containerRef.current.querySelector("model-viewer");
    if (!el) return;

    const onError = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.type === "webgl-unsupported") {
        console.warn("[Model3DViewer] webgl-unsupported, fallback activé");
        setWebglMissing(true);
      } else if (detail?.type === "loadfailure") {
        setError("Le fichier 3D n'a pas pu être chargé.");
      }
    };

    el.addEventListener("error", onError);
    return () => el.removeEventListener("error", onError);
  }, [ready]);

  // ── Fallback : WebGL indisponible ──
  if (webglMissing) {
    return (
      <div className="overflow-hidden rounded-xl border bg-muted">
        {poster ? (
          <img
            src={poster}
            alt={alt ?? "Aperçu de la maquette 3D"}
            className="w-full h-[400px] object-cover"
          />
        ) : (
          <div className="h-[400px] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">
              La 3D interactive n'est pas disponible sur cet appareil.
            </p>
            <p className="text-xs text-muted-foreground max-w-md">
              Votre navigateur ne peut pas créer de contexte graphique WebGL.
              Activez l'accélération matérielle dans les paramètres de votre
              navigateur, ou consultez la maquette en téléchargement.
            </p>
          </div>
        )}
        <div className="px-3 py-2 border-t flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Maquette 3D (.glb)
          </span>
          <a
            href={src}
            download
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Download className="h-3.5 w-3.5" /> Télécharger
          </a>
        </div>
      </div>
    );
  }

  // ── Fallback : erreur de chargement du fichier ──
  if (error) {
    return (
      <div className="rounded-lg border-2 border-dashed p-6 text-center space-y-2">
        <AlertCircle className="h-6 w-6 mx-auto text-destructive" />
        <p className="text-sm">{error}</p>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm underline"
        >
          Télécharger la maquette
        </a>
      </div>
    );
  }

  // ── Chargement ──
  if (!ready) {
    return (
      <div className="flex h-[400px] items-center justify-center rounded-lg border bg-muted">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // ── Rendu normal ──
  const ModelViewer = "model-viewer" as unknown as React.FC<
    Record<string, any>
  >;

  return (
    <div ref={containerRef} className="overflow-hidden rounded-xl border bg-muted">
      <ModelViewer
        src={src}
        poster={poster}
        alt={alt ?? "Maquette 3D interactive"}
        camera-controls
        auto-rotate
        shadow-intensity="1"
        exposure="1"
        environment-image="neutral"
        style={{ width: "100%", height: "500px", backgroundColor: "#f8fafc" }}
      />
      <p className="px-3 py-2 text-xs text-muted-foreground border-t">
        Cliquez-glissez pour pivoter · molette pour zoomer · clic droit pour
        déplacer
      </p>
    </div>
  );
}