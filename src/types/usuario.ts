export type Usuario = {
    id: string;
    nombre: string;
    email: string;
    rol: "admin" | "bodega" | "tienda";
    created_at: string;
    sucursal: {
        id: number;
        nombre: string;
    };
    activo: boolean;
}