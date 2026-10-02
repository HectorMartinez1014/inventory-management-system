import type { ProductoBase } from "./productoBase";

export type Producto = {
    id: number;
    codigo_barras: string;
    nombre: string;
    impuesto: string | null;
    piezas: number;
    precio_venta: number;
    precio_mayoreo: number;
    precio: number;
    usa_impuesto: boolean;
    cantidad?: number;
    unidad_stock: "pieza" | "rollo" | "kg" | "caja" | "bulto";
    unidad_compra:
        | "pieza"
        | "caja"
        | "bulto"
        | "kg"
        | "rollo"
        | null;

    factor_compra: number;
    requiere_peso: boolean;
    producto_base_id: number | null;

    producto_base?: ProductoBase | null;
    producto_base_nombre: string | null;
    stock_minimo?: number;
    stock_objetivo?: number;
    stock_actual: number;
};
