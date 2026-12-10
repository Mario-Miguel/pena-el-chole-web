import { useEffect, useRef, useState } from "react";
import { renderGoogleButton, type GoogleButtonText } from "../gis";

interface GoogleSignInButtonProps {
  clientId: string;
  /** Recibe el ID token de Google; se manda tal cual al backend. */
  onCredential: (credential: string) => void;
  text?: GoogleButtonText;
  className?: string;
}

/** Botón oficial de Google (lo pinta su librería dentro de un div). */
export function GoogleSignInButton({ clientId, onCredential, text = "signin_with", className }: GoogleSignInButtonProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [error, setError] = useState("");

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    let vivo = true;
    renderGoogleButton(el, clientId, c => callback.current(c), text)
      .catch((e: unknown) => { if (vivo) setError(e instanceof Error ? e.message : String(e)); });
    return () => { vivo = false; el.replaceChildren(); };
  }, [clientId, text]);

  if (error) return <p className="hint text-center">{error}</p>;
  // min-h para que no salte el diseño mientras carga el script
  return <div ref={contenedor} className={className ?? "flex min-h-10 w-full justify-center"} />;
}
