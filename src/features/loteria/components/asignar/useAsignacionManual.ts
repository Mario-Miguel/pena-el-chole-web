import { useState } from "react";
import { notificar, Talonarios } from "../../api";
import { cantidadRango } from "../../logica";
import type { Loteria } from "../../tipos";
import type { Integrante } from "@/features/integrantes/tipos";

const VACIO = { externo: false, integrante_id: "", nombre_externo: "", contacto: "", numeros_inicio: "", numeros_fin: "" };

/** Estado del modo manual: un talonario con rango de números a mano, para un socio o un externo. */
export function useAsignacionManual(loteria: Loteria, integrantes: readonly Integrante[]) {
  const [form, setForm] = useState(VACIO);
  const crear = Talonarios.useCrear();
  const set = <K extends keyof typeof VACIO>(k: K, v: (typeof VACIO)[K]) => setForm(p => ({ ...p, [k]: v }));

  const cantidad = cantidadRango(form.numeros_inicio, form.numeros_fin);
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
      notificar(
        "🎫 Te han asignado un talonario de lotería",
        `Se te ha asignado el talonario de números ${numeros_inicio}–${numeros_fin} (${cantidad} papeletas) para la lotería "${loteria.nombre}".`,
      );
    }
    setForm(VACIO);
  };

  return { form, set, cantidad, titularOk, guardar, guardando: crear.isPending };
}

export type AsignacionManual = ReturnType<typeof useAsignacionManual>;
