import { useState } from "react";
import { useGoogleClientId } from "../api";
import type { GoogleLoginResult, GoogleUnlinked } from "../types";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { GoogleLinkRequestForm } from "./GoogleLinkRequestForm";
import { errorMessage } from "@/shared/lib/toasts";

interface GoogleLoginSectionProps {
  /** `login` con Google del AuthContext: guarda la sesión si la cuenta está vinculada. */
  loginWithGoogle: (credential: string) => Promise<GoogleLoginResult>;
  /** Se llama cuando ya hay sesión. */
  onLoggedIn: () => void;
  /** true mientras se muestra el formulario para pedir la vinculación. */
  onLinkingChange?: (pidiendo: boolean) => void;
}

/**
 * Acceso con Google en la pantalla de login. Si la cuenta de Google aún no
 * está vinculada a ningún integrante, deja pedir la vinculación.
 * No pinta nada si el backend no tiene configurado el acceso con Google.
 */
export function GoogleLoginSection({ loginWithGoogle, onLoggedIn, onLinkingChange }: GoogleLoginSectionProps) {
  const { clientId } = useGoogleClientId();
  const [credential, setCredential] = useState<string | null>(null);
  const [sinVincular, setSinVincular] = useState<GoogleUnlinked | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  if (!clientId) return null;

  const entrar = async (c: string) => {
    setError("");
    setEnviando(true);
    try {
      const res = await loginWithGoogle(c);
      if (res.vinculada) {
        onLoggedIn();
        return;
      }
      setCredential(c);
      setSinVincular(res);
      onLinkingChange?.(true);
    } catch (e) {
      setError(errorMessage(e, "No se pudo entrar con Google"));
    } finally {
      setEnviando(false);
    }
  };

  if (sinVincular && credential) {
    return (
      <GoogleLinkRequestForm
        credential={credential}
        cuenta={sinVincular}
        onCancel={() => { setSinVincular(null); setCredential(null); onLinkingChange?.(false); }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="divider flex-1" />
        <span className="hint">o</span>
        <div className="divider flex-1" />
      </div>
      {enviando
        ? <div className="flex min-h-10 justify-center"><div className="spinner h-6 w-6 border-2" /></div>
        : <GoogleSignInButton clientId={clientId} onCredential={c => { void entrar(c); }} />}
      {error && <p className="field-error text-center">{error}</p>}
    </div>
  );
}
