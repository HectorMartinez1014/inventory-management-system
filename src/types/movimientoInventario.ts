export type MovimientoInventario = {
    id: number;
    tipo: "entrada" | "salida" | "ajuste";
    origen: "lista" | "bodega" | "venta" | "compra";
    cantidad: number;
    created_at: string;
    usuario: {
        nombre: string;
    } | null;
};