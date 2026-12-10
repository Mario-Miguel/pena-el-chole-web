import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadError, Section } from "@/shared/ui";
import { dateTime } from "@/shared/lib/format";
import { notifyFailure } from "@/shared/lib/toasts";
import { useGoogleLinkRequests, useResolveGoogleLinkRequest } from "../api";
import type { GoogleLinkRequest } from "../types";

/**
 * Admin → Miembros → Accesos: solicitudes pendientes de vincular una cuenta
 * de Google a un integrante. No pinta nada si no hay ninguna.
 */
export function GoogleLinkRequestsPanel({ className, onResolved }: { className?: string; onResolved?: () => void }) {
  const { data: solicitudes = [], isError, error, refetch } = useGoogleLinkRequests();
  const resolver = useResolveGoogleLinkRequest();

  if (isError) return <LoadError error={error} onRetry={() => { void refetch(); }} />;
  const pendientes = solicitudes.filter(s => s.estado === "pendiente");
  if (pendientes.length === 0) return null;

  const decidir = async (s: GoogleLinkRequest, aprobar: boolean) => {
    try {
      await resolver.mutateAsync({ id: s.id, aprobar });
      onResolved?.();
      toast.success(aprobar
        ? `${s.integranteNombre} ya puede entrar con Google`
        : "Solicitud rechazada");
    } catch (e) {
      notifyFailure(e, "No se pudo resolver la solicitud");
    }
  };

  return (
    <Section
      title={`Solicitudes de acceso con Google (${pendientes.length})`}
      description="Comprueba que la cuenta es de esa persona antes de aprobarla."
      className={className}
    >
      <ul className="space-y-2">
        {pendientes.map(s => (
          <li key={s.id} className="panel flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{s.integranteNombre}</p>
              <p className="hint truncate">
                {s.email}{s.nombreGoogle ? ` · ${s.nombreGoogle}` : ""}
              </p>
              <p className="hint">{dateTime(s.created_date)}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={resolver.isPending} onClick={() => { void decidir(s, false); }}>
                <X className="h-4 w-4" /> Rechazar
              </Button>
              <Button size="sm" disabled={resolver.isPending} onClick={() => { void decidir(s, true); }}>
                <Check className="h-4 w-4" /> Aprobar
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
