import type { DetalleProductoLista } from "./detalleProductoLista";

export type histListaDetalle = {
    id: number;
    fecha: string;
    estado: "pendiente" | "surtiendo" | "surtida";
    observaciones: string | null;
    creada_automaticamente: boolean;
    surtido_iniciado_en: string | null;
    lista_confirmada_en: string | null;
    sucursal: {
        nombre: string;
    };
    iniciado: {
        nombre: string;
    } | null;
    confirmado: {
        nombre: string;
    } | null;
    detalle_lista: DetalleProductoLista[];
}