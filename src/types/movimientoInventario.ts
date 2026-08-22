export type MovimientoInventario = {
    id: number;
    tipo: "entrada" | "salida" | "ajuste";
    origen: "lista" | "bodega" | "venta" | "compra";
    cantidad: number;
    signo_ajuste: 1 | -1 | null;
    observaciones: string | null;
    created_at: string;
    usuario: {
        nombre: string;
    } | null;
};