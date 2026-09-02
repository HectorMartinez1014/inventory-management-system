export type PropuestaCompra = {
    producto_id: number,
    nombre: string,
    codigo_barras: string | null,
    unidad_stock: string,
    stock_actual: number,
    stock_minimo: number | null,
    stock_objetivo: number,
    cantidad_sugerida: number,
    factor_compra: number,
    unidad_compra: string | null,
    proveedor_id: number | null,
    proveedor_nombre: string | null,
    precio_ultimo: number | null;
}
