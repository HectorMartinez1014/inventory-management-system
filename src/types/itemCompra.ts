import type { Producto } from "./producto";

export type ItemCompra = {
    producto_id: number;
    producto: Producto;
    codigo_barras: string;
    nombre: string;
    cantidad: number;
    precio?: number;
}