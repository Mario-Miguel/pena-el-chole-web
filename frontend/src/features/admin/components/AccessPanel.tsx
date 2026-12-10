import { useMemo, useState } from "react";
import { Copy, Plus, RefreshCw, ToggleLeft, ToggleRight, Trash2, Unlink } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { useAuth } from "@/app/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { LoadError, Loading, MemberAvatar, ResponsiveDialog } from "@/shared/ui";
import { notifyFailure } from "@/shared/lib/toasts";
import { logAction } from "@/lib/auditLog";
import { GoogleLinkRequestsPanel } from "@/features/auth/components/GoogleLinkRequestsPanel";
import { Members, UserSessions } from "@/features/members/api";
import type { Member, UserSession, UserSessionData } from "@/features/members/types";
import { useAccountMutation } from "../api";
import { generatePassword } from "../logic";
import { useConfirm } from "../useConfirm";
import { AccessDialog, type AccessData } from "./AccessDialog";

const cuentas = UserSessions.client;

/** Cuentas de acceso de los integrantes: crear, desactivar, resetear y revocar. */
export function AccessPanel() {
  const { sesion } = useAuth();
  const autorNombre = sesion?.nombre;
  const integrantesQ = Members.useList();
  const { data: sesiones = [], refetch: recargarSesiones } = UserSessions.useList();
  const { confirm, dialog } = useConfirm();
  const [formAbierto, setFormAbierto] = useState(false);
  const [nuevaContrasena, setNuevaContrasena] = useState<{ nombre: string; contrasena: string } | null>(null);

  const integrantes = useMemo(
    () => [...(integrantesQ.data ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre)),
    [integrantesQ.data],
  );
  const cuentaDe = useMemo(() => new Map(sesiones.map(s => [s.integrante_id, s])), [sesiones]);

  const guardar = useAccountMutation(async ({ id, datos }: { id?: string; datos: UserSessionData }) =>
    id ? cuentas.update(id, { ...datos }) : cuentas.create({ ...datos }));
  const borrar = useAccountMutation((id: string) => cuentas.delete(id));
  const desvincular = useAccountMutation((integranteId: string) => api.auth.google.desvincularIntegrante(integranteId));

  const asignar = async ({ integranteId, usuario, contrasena }: AccessData) => {
    const existente = cuentaDe.get(integranteId);
    const nombre = integrantes.find(i => i.id === integranteId)?.nombre ?? integranteId;
    try {
      await guardar.mutateAsync({ id: existente?.id, datos: existente ? { usuario, contrasena } : { integrante_id: integranteId, usuario, contrasena } });
      await logAction({
        accion: existente ? "editar" : "crear",
        entidad: "SesionUsuario",
        descripcion: `Acceso ${existente ? "actualizado" : "creado"} para ${nombre} (usuario: ${usuario})`,
        autorNombre,
      });
      setFormAbierto(false);
    } catch (e) {
      notifyFailure(e, "No se pudo guardar el acceso");
    }
  };

  const resetear = async (integrante: Member, cuenta?: UserSession) => {
    const contrasena = generatePassword();
    try {
      await guardar.mutateAsync({
        id: cuenta?.id,
        datos: cuenta ? { contrasena } : { integrante_id: integrante.id, usuario: integrante.nombre, contrasena },
      });
      await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `Contraseña reseteada para ${integrante.nombre}`, autorNombre });
      setNuevaContrasena({ nombre: integrante.nombre, contrasena });
    } catch (e) {
      notifyFailure(e, "No se pudo resetear la contraseña");
    }
  };

  const alternarActiva = async (integrante: Member, cuenta: UserSession) => {
    const desactivar = !cuenta.disabled;
    try {
      await guardar.mutateAsync({ id: cuenta.id, datos: { disabled: desactivar } });
      await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `${integrante.nombre} ${desactivar ? "desactivado" : "activado"}`, autorNombre });
    } catch (e) {
      notifyFailure(e, "No se pudo cambiar el estado de la cuenta");
    }
  };

  const revocar = async (integrante: Member, cuenta: UserSession) => {
    try {
      await borrar.mutateAsync(cuenta.id);
      await logAction({ accion: "eliminar", entidad: "SesionUsuario", descripcion: `Acceso revocado para ${integrante.nombre}`, autorNombre });
    } catch (e) {
      notifyFailure(e, "No se pudo revocar el acceso");
    }
  };

  const desvincularGoogle = async (integrante: Member, cuenta: UserSession) => {
    try {
      await desvincular.mutateAsync(integrante.id);
      await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `Cuenta de Google desvinculada de ${integrante.nombre} (${cuenta.google_email})`, autorNombre });
    } catch (e) {
      notifyFailure(e, "No se pudo desvincular la cuenta de Google");
    }
  };

  const copiar = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success("Contraseña copiada");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  if (integrantesQ.isLoading) return <Loading />;
  if (integrantesQ.isError) return <LoadError error={integrantesQ.error} onRetry={() => void integrantesQ.refetch()} />;

  return (
    <div className="space-y-2">
      <GoogleLinkRequestsPanel className="mb-4" onResolved={() => void recargarSesiones()} />

      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="label">{integrantes.length} integrantes</p>
        <Button size="sm" onClick={() => setFormAbierto(true)}>
          <Plus /> Asignar acceso
        </Button>
      </div>

      {integrantes.map(int => {
        const s = cuentaDe.get(int.id);
        return (
          <div key={int.id} className="card flex items-center gap-3 px-3 py-2.5">
            <MemberAvatar name={int.nombre} url={s?.avatar_url} />
            <div className="min-w-0 flex-1">
              <p className="card-title truncate">{int.nombre}</p>
              {!s ? (
                <p className="hint text-destructive">Sin acceso</p>
              ) : s.disabled ? (
                <p className="hint font-semibold text-destructive">Desactivado</p>
              ) : (
                <p className="hint truncate">
                  <span className="font-semibold">@{s.usuario || int.nombre}</span>
                  {s.google_email && <> · Google: {s.google_email}</>}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              {s && (
                <button type="button" onClick={() => void alternarActiva(int, s)}
                  title={s.disabled ? "Activar" : "Desactivar"} aria-label={s.disabled ? "Activar" : "Desactivar"}
                  className={s.disabled ? "action" : "action text-success"}>
                  {s.disabled ? <ToggleRight /> : <ToggleLeft />}
                </button>
              )}
              <button type="button" title="Resetear contraseña" aria-label="Resetear contraseña" className="action text-warning"
                onClick={() => confirm({
                  message: `¿Generar una contraseña nueva para ${int.nombre}? La actual dejará de funcionar.`,
                  confirmText: "Resetear",
                  variant: "default",
                  run: () => resetear(int, s),
                })}>
                <RefreshCw />
              </button>
              {s?.google_email && (
                <button type="button" title="Desvincular Google" aria-label="Desvincular Google" className="action"
                  onClick={() => confirm({
                    message: `¿Desvincular la cuenta de Google ${s.google_email} de ${int.nombre}?`,
                    confirmText: "Desvincular",
                    run: () => desvincularGoogle(int, s),
                  })}>
                  <Unlink />
                </button>
              )}
              {s && (
                <button type="button" title="Revocar acceso" aria-label="Revocar acceso" className="action action-danger"
                  onClick={() => confirm({
                    message: `¿Revocar el acceso de ${int.nombre}? No podrá iniciar sesión.`,
                    confirmText: "Revocar",
                    run: () => revocar(int, s),
                  })}>
                  <Trash2 />
                </button>
              )}
            </div>
          </div>
        );
      })}

      <AccessDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        members={integrantes}
        accounts={sesiones}
        saving={guardar.isPending}
        onSave={datos => void asignar(datos)}
      />

      <ResponsiveDialog
        open={!!nuevaContrasena}
        onOpenChange={abierto => { if (!abierto) setNuevaContrasena(null); }}
        title="Contraseña nueva"
        description={nuevaContrasena && `Pásasela a ${nuevaContrasena.nombre}. No se volverá a mostrar.`}
        width="sm"
        footer={<Button onClick={() => setNuevaContrasena(null)}>Hecho</Button>}
      >
        {nuevaContrasena && (
          <div className="panel flex items-center justify-between gap-3 px-4 py-3">
            <span className="numeric text-2xl tracking-widest">{nuevaContrasena.contrasena}</span>
            <button type="button" className="action" title="Copiar" aria-label="Copiar contraseña"
              onClick={() => void copiar(nuevaContrasena.contrasena)}>
              <Copy />
            </button>
          </div>
        )}
      </ResponsiveDialog>

      {dialog}
    </div>
  );
}
