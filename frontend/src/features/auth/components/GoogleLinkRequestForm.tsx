import { useState } from "react";
import { Clock, XCircle } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Field, Selector } from "@/shared/ui";
import { errorMessage } from "@/shared/lib/toasts";
import type { GoogleLinkRequest, GoogleUnlinked } from "../types";

interface GoogleLinkRequestFormProps {
  /** ID token de Google con el que se firmó la solicitud. */
  credential: string;
  cuenta: GoogleUnlinked;
  onCancel: () => void;
}

/**
 * La cuenta de Google no está vinculada: el usuario elige qué integrante es
 * y manda una solicitud que tiene que aprobar un administrador.
 */
export function GoogleLinkRequestForm({ credential, cuenta, onCancel }: GoogleLinkRequestFormProps) {
  const [solicitud, setSolicitud] = useState<GoogleLinkRequest | null>(cuenta.solicitud);
  const [integranteId, setIntegranteId] = useState("");
  const [cambiando, setCambiando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const pendiente = solicitud?.estado === "pendiente";
  const mostrarFormulario = !pendiente || cambiando;
  const miembros = [...cuenta.miembros].sort((a, b) => a.nombre.localeCompare(b.nombre));

  const enviar = async () => {
    if (!integranteId) return;
    setError("");
    setEnviando(true);
    try {
      setSolicitud(await api.auth.google.solicitar(credential, integranteId));
      setCambiando(false);
      setIntegranteId("");
    } catch (e) {
      setError(errorMessage(e, "No se pudo enviar la solicitud"));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="card-title">Cuenta de Google sin vincular</p>
        <p className="hint">
          <span className="font-semibold">{cuenta.email}</span> todavía no está asociada a ningún miembro.
        </p>
      </div>

      {pendiente && (
        <div className="panel tone-warning flex gap-2 p-3 text-xs">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Has pedido entrar como <span className="font-semibold">{solicitud.integranteNombre}</span>.
            Un administrador tiene que aprobarlo; después podrás entrar con Google.
          </p>
        </div>
      )}
      {solicitud?.estado === "rechazada" && (
        <div className="panel tone-danger flex gap-2 p-3 text-xs">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Se rechazó tu solicitud para entrar como <span className="font-semibold">{solicitud.integranteNombre}</span>.
            Habla con un administrador o elige otro miembro.
          </p>
        </div>
      )}

      {mostrarFormulario ? (
        <>
          <Field label="¿Quién eres?" help="Un administrador revisará la solicitud antes de darte acceso.">
            <Selector value={integranteId} onValueChange={setIntegranteId} placeholder="Elige tu nombre…">
              {miembros.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </Selector>
          </Field>
          {error && <p className="field-error">{error}</p>}
          <Button onClick={() => { void enviar(); }} disabled={!integranteId || enviando} className="w-full">
            {enviando ? "Enviando…" : "Pedir acceso"}
          </Button>
        </>
      ) : (
        <Button variant="outline" onClick={() => setCambiando(true)} className="w-full">
          Cambiar de miembro
        </Button>
      )}

      <p className="hint text-center">
        ¿Recuerdas tu usuario y contraseña? Entra con ellos y vincula Google desde «Mi perfil»: no hace falta aprobación.
      </p>
      <Button variant="ghost" onClick={onCancel} className="w-full">Volver</Button>
    </div>
  );
}
