export type PreciosProveedor = {
    id: number;
    proveedor_id: number;
    precio: number;
    proveedores?: {
        nombre: string;
    };
};