export type DetalleListaCompra = {
    id: number;
    lista_compra_id: number;
    producto_id: number;
    nombre_producto: string;
    cantidad: number;
    unidad_compra: string;
    precio_unitario: number | null;
    importe: number;
}