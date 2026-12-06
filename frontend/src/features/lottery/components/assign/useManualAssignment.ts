import { useState } from "react";
import { notify, TicketBooks } from "../../api";
import { rangeCount } from "../../logic";
import type { Lottery } from "../../types";
import type { Member } from "@/features/members/types";

const VACIO = { externo: false, integrante_id: "", nombre_externo: "", contacto: "", numeros_inicio: "", numeros_fin: "" };

/** Estado del modo manual: un talonario con rango de números a mano, para un socio o un externo. */
export function useManualAssignment(loteria: Lottery, integrantes: readonly Member[]) {
  const [form, setForm] = useState(VACIO);
  const crear = TicketBooks.useCreate();
  const set = <K extends keyof typeof VACIO>(k: K, v: (typeof VACIO)[K]) => setForm(p => ({ ...p, [k]: v }));

  const cantidad = rangeCount(form.numeros_inicio, form.numeros_fin);
  const titularOk = form.externo ? !!form.nombre_externo.trim() : !!form.integrante_id;

  /** Crea el talonario (y avisa al socio). Lanza si falla. */
  const guardar = async () => {
    const { externo, integrante_id, nombre_externo, contacto, numeros_inicio, numeros_fin } = form;
    const numeros = {
      numeros_inicio: parseInt(numeros_inicio), numeros_fin: parseInt(numeros_fin),
      cantidad_asignada: cantidad, cantidad_vendida: 0,
    };
    if (externo) {
      // Alguien de fuera de la peña (comercio, etc.): sin integrante ni notificación
      await crear.mutateAsync({ loteria_id: loteria.id, externo: true, integrante_nombre: nombre_externo.trim(), contacto: contacto.trim(), ...numeros });
    } else {
      const integrante = integrantes.find(i => i.id === integrante_id);
      await crear.mutateAsync({ loteria_id: loteria.id, integrante_id, integrante_nombre: integrante?.nombre || "", ...numeros });
      notify(
        "🎫 Te han asignado un talonario de lotería",
        `Se te ha asignado el talonario de números ${numeros_inicio}–${numeros_fin} (${cantidad} papeletas) para la lotería "${loteria.nombre}".`,
      );
    }
    setForm(VACIO);
  };

  return { form, set, cantidad, titularOk, guardar, guardando: crear.isPending };
}

export type ManualAssignment = ReturnType<typeof useManualAssignment>;
