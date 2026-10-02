export type PrecioProveedor = {
    id: number;
    producto_id: number;
    proveedor_id: number;
    precio: number;
    created_at: string;
    producto: {
        nombre: string;
    } | null;
    proveedor: string;
};