// Shim: la lógica de cerveza vive en src/features/cerveza.
export {
  PRECIO_CERVEZA_KEY, INVITADOS_ID, NOMBRE_INVITADOS, claveCuenta, integranteIdDeClave,
  calcularCuentas, formatoImporte,
} from "@/features/cerveza/logica";
export { cargarPrecioCerveza, cargarCuentasCerveza, cargarMiCuentaCerveza } from "@/features/cerveza/api";
