export interface ListaDetalle {
    id: number;
    fecha: string;
    estado: string;
    creada_automaticamente: boolean;

    sucursal: {
        id: number;
        nombre: string;
    };

    detalle_lista: {
        id: number;
        cantidad: number;
        cantidad_surtida: number;
        producto: {
            id: number;
            nombre: string;
            codigo_barras: string;
            requiere_peso: boolean;
            unidad_stock: "pieza" | "rollo" | "kg" | "caja" | "bulto";
            unidad_compra: string;
            factor_compra: number;
        };
    }[];
}