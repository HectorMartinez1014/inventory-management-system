export type ProductoSurtido = {
    id: number;
    lista_id: number;
    producto_id: number;
    nombre: string;
    solicitado: number;
    disponible: number;
    cantidad_surtida: number;
    unidad_stock: string;
    codigo_barras: string;
    agregado_despues: boolean;
    producto_base_id: number | null;
    factor_compra: number;
    unidad_compra: string | null;
};