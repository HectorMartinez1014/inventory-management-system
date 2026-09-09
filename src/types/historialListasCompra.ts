export type HistorialListasCompras = {
    id: number;
    tipo_lista: "general" | "proveedor";
    proveedor_id: number | null;
    proveedor_nombre: string;
    estado: "generada" | "completada" | "cancelada";
    fecha_generacion: string;
    total_estimado: number;
    cantidad_productos: number;
}