export type PedidoBodegaDetalle = {
    id: number;
    producto_id: number;
    cantidad_solicitada: number;
    cantidad_surtida: number;
    observaciones: string;
    producto: {
        nombre: string;
        codigo_barras: string | null;
        unidad_stock: string
    } | null;
};