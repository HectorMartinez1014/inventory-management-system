export type StockBodega = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    activo: boolean;
    unidad_stock: "pieza" | "rollo" | "kg" | "caja" | "bulto";
    stock_minimo: number;
    stock_objetivo: number;
    stock_actual: number;
};