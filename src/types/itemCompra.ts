export type ItemCompra = {
    producto_id: number;
    codigo_barras: string;
    nombre: string;
    cantidad: number;
    precio?: number;
}