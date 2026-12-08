import type { Producto } from "./producto";

export type ProductoCompra = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    impuesto: Producto["impuesto"] | null;
    usa_impuesto: boolean | null;
    requiere_peso: boolean | null;
    unidad_compra: Producto["unidad_compra"] | null;
};