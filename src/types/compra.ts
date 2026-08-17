export type Compra = {
    id: number;
    proveedor_id: number | null;
    folio: string | null;
    observaciones: string | null;
    total: number | null;
    created_at: string;
    proveedor: {
        nombre: string;
    } | null;
    detalles: {
        id: number;
        producto_id: number;
        cantidad: number;
        precio: number;
        factor_compra: number | null;
        peso_total: number | null;
        producto: {
            nombre: string;
            unidad_compra: string | null;
            requiere_peso: boolean;
        } | null;
    }[];
};