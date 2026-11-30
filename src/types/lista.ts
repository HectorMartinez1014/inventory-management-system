export type Lista = {
    id: number;
    fecha: string;
    estado: "pendiente" | "surtida" | "surtiendo";
    creada_automaticamente: boolean;
    sucursal: {
        id: number;
        nombre: string;
    };
    detalle_lista: {
        id: number;
        cantidad: number;
        cantidad_surtida: number;
    }[];
};