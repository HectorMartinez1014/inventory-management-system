export type ProductoBusqueda = {
    id: number;
    nombre: string;
    codigo_barras: string;
    disponible: number;
    unidad_stock: string;
    unidad_compra: string | null;
    factor_compra: number | null;
}


                                    