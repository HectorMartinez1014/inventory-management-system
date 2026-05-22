export type Lista = {
    id: number;
    fecha: string;
    estado: "pendiente" | "surtida";
    creada_automaticamente: boolean;
    sucursal: {
        nombre: string;
    }[];
    detalle_lista?: {
        id: number;
    }[];
};