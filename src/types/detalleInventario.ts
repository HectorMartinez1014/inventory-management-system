import type { MovimientoInventario } from "./movimientoInventario";
import type { ProveedorInventario } from "./proveedorInventario";

export type DetalleInventario = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    unidad_stock: "pieza" | "rollo" | "kg" | "caja" | "bulto";
    stock_actual: number;
    stock_minimo: number;
    stock_objetivo: number;
    proveedores: ProveedorInventario[];
    movimientos: MovimientoInventario[];
}