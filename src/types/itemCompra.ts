import type { ProductoCompra } from "./productoCompra";

export type ItemCompra = {
    producto_id: number;
    producto: ProductoCompra;
    codigo_barras: string;
    nombre: string;
    cantidad_compra: number;
    precio?: number;
    peso_total?: number | null;
};