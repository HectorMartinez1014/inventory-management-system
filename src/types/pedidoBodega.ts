import type { EstadoPedidoBodega } from "./estadoPedidoBodega";
import type { PedidoBodegaDetalle } from "./pedidoBodegaDetalle";

export type PedidoBodega = {
    id: number;
    sucursal_id: number;
    usuario_id: number;
    estado: EstadoPedidoBodega;
    observaciones: string | null;
    created_at: string;
    surtido_iniciado_en: string | null;
    surtido_iniciado_por: string | null;
    completado_en: string | null;
    completado_por: string | null;

    sucursal: {
        nombre: string;
    } | null;

    detalle_pedido_bodega: PedidoBodegaDetalle[];
};