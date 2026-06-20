export type Producto = {
    id: number;
    codigo_barras: string;
    nombre: string;
    impuesto: string | null;
    piezas: number;
    precio_venta: number;
    precio_mayoreo: number;
    precio: number;
    usa_impuesto: boolean;
    cantidad?: number;
};
