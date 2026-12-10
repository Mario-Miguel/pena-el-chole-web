import { useState } from "react";
import { toast } from "sonner";
import { api, type Session } from "@/api/client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Section } from "@/shared/ui";
import { notifyFailure } from "@/shared/lib/toasts";
import { useGoogleClientId } from "../api";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface GoogleAccountCardProps {
  sesion: Session;
  /** Vuelve a leer la sesión (`refreshSesion` del AuthContext). */
  onChanged: () => Promise<unknown>;
  className?: string;
}

/**
 * «Mi perfil»: vincular la cuenta de Google con la que entrar sin usuario ni
 * contraseña, o desvincularla. Al estar ya dentro no hace falta aprobación.
 */
export function GoogleAccountCard({ sesion, onChanged, className }: GoogleAccountCardProps) {
  const { clientId } = useGoogleClientId();
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  if (!clientId || sesion.esAdmin) return null;

  const vincular = async (credential: string) => {
    setOcupado(true);
    try {
      await api.auth.google.vincular(credential);
      await onChanged();
      toast.success("Cuenta de Google vinculada");
    } catch (e) {
      notifyFailure(e, "No se pudo vincular la cuenta de Google");
    } finally {
      setOcupado(false);
    }
  };

  const desvincular = async () => {
    setConfirmar(false);
    setOcupado(true);
    try {
      await api.auth.google.desvincular();
      await onChanged();
      toast.success("Cuenta de Google desvinculada");
    } catch (e) {
      notifyFailure(e, "No se pudo desvincular la cuenta de Google");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Section
      title="Acceso con Google"
      description={sesion.googleEmail
        ? "Puedes entrar con tu cuenta de Google sin usuario ni contraseña."
        : "Vincula tu cuenta de Google para entrar sin recordar usuario ni contraseña."}
      className={className}
    >
      {sesion.googleEmail ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold">{sesion.googleEmail}</p>
          <Button variant="outline" size="sm" disabled={ocupado} onClick={() => setConfirmar(true)}>
            Desvincular
          </Button>
        </div>
      ) : ocupado ? (
        <div className="flex min-h-10 justify-center"><div className="spinner h-6 w-6 border-2" /></div>
      ) : (
        <GoogleSignInButton clientId={clientId} text="continue_with" onCredential={c => { void vincular(c); }} />
      )}
      <ConfirmDialog
        open={confirmar}
        message="¿Desvincular tu cuenta de Google? Para entrar necesitarás tu usuario y contraseña."
        confirmText="Desvincular"
        onConfirm={() => { void desvincular(); }}
        onCancel={() => setConfirmar(false)}
      />
    </Section>
  );
}
