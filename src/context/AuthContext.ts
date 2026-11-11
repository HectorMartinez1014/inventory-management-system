
import { createContext } from "react";

export type Rol = "admin" | "bodega" | "tienda";

export interface PerfilUsuario {
    id: string;
    nombre: string;
    email: string;
    rol: Rol;
    sucursal_id: number | null;
    activo: boolean;
}

export interface AuthContextType {
    usuario: PerfilUsuario | null;
    loading: boolean;
    esAdmin: boolean;
    esBodega: boolean;
    esTienda: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
