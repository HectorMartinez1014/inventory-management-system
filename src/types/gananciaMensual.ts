export interface GananciaMensual {
    id: number;
    sucursal_id: number | null;
    origen: "sucursal" | "tianguis";
    anio: number;
    mes: number;
    ventas_totales: number;
    ganancia: number;
    observaciones: string | null;
    usuario_id: string | null;
    created_at: string;
    updated_at: string;
}