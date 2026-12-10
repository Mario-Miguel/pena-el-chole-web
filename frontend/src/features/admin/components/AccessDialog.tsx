import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog, Selector } from "@/shared/ui";
import type { Member, UserSession } from "@/features/members/types";
import { isUsernameTaken } from "../logic";

export interface AccessData {
  integranteId: string;
  usuario: string;
  contrasena: string;
}

interface AccessDialogProps {
  open: boolean;
  onOpenChange: (abierto: boolean) => void;
  members: Member[];
  accounts: UserSession[];
  saving: boolean;
  onSave: (datos: AccessData) => void;
}

const MIN_CONTRASENA = 6;

/** Crear o cambiar la cuenta de acceso (usuario y contraseña) de un integrante. */
export function AccessDialog({ open, onOpenChange, members, accounts, saving, onSave }: AccessDialogProps) {
  const [integranteId, setIntegranteId] = useState("");
  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");

  useEffect(() => {
    if (!open) return;
    setIntegranteId("");
    setUsuario("");
    setContrasena("");
  }, [open]);

  const elegirIntegrante = (id: string) => {
    setIntegranteId(id);
    if (!usuario) {
      const cuenta = accounts.find(c => c.integrante_id === id);
      setUsuario(cuenta?.usuario || members.find(m => m.id === id)?.nombre || "");
    }
  };

  const usuarioLimpio = usuario.trim();
  const repetido = !!usuarioLimpio && isUsernameTaken(accounts, usuarioLimpio, integranteId);
  const cortaContrasena = !!contrasena && contrasena.length < MIN_CONTRASENA;
  const valido = !!integranteId && !!usuarioLimpio && contrasena.length >= MIN_CONTRASENA && !repetido;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Asignar acceso"
      description="Si el integrante ya tiene cuenta, se cambian su usuario y su contraseña."
      width="sm"
      footer={<>
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button disabled={!valido || saving}
          onClick={() => onSave({ integranteId, usuario: usuarioLimpio, contrasena })}>
          {saving ? "Guardando…" : "Guardar"}
        </Button>
      </>}
    >
      <div className="space-y-3">
        <Field label="Integrante" htmlFor="acceso-integrante">
          <Selector id="acceso-integrante" value={integranteId} onValueChange={elegirIntegrante} placeholder="Seleccionar…">
            {members.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </Selector>
        </Field>
        <Field label="Usuario (para iniciar sesión)" htmlFor="acceso-usuario"
          error={repetido ? "Ese nombre de usuario ya está en uso. Elige otro." : undefined}>
          <Input id="acceso-usuario" placeholder="Ej: juanperez" autoComplete="off"
            value={usuario} onChange={e => setUsuario(e.target.value)} />
        </Field>
        <Field label="Contraseña" htmlFor="acceso-contrasena"
          error={cortaContrasena ? `Mínimo ${MIN_CONTRASENA} caracteres` : undefined}>
          <Input id="acceso-contrasena" placeholder={`Mínimo ${MIN_CONTRASENA} caracteres`} autoComplete="new-password"
            value={contrasena} onChange={e => setContrasena(e.target.value)} />
        </Field>
      </div>
    </ResponsiveDialog>
  );
}
