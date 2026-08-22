export type HistorialMovimiento = {
    id: number;
    tipo: "entrada" | "salida" | "ajuste"
    origen: "lista" | "bodega" | "venta" | "compra";
    cantidad: number;
    signo_ajuste: -1 | 1 | null;
    observaciones: string;
    created_at: string;
    producto: {
        id: number;
        nombre: string;
        codigo_barras: string | null;
        unidad_stock: string;
    } | null;
    usuario: {
        nombre: string;
    } | null;
};