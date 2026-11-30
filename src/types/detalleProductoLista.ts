export type DetalleProductoLista = {
    id: number;
    cantidad: number;
    cantidad_surtida: number;
    created_at: string;
    ultima_modificacion: string;
    creado: {
        nombre: string;
    } | null;
    editado: {
        nombre: string;
    } | null;
    surtido: {
        nombre: string;
    } | null;
    producto: {
        id: number;
        nombre: string;
        unidad_stock: string;
        unidad_compra: string | null;
        factor_compra: number | null;
    };
};