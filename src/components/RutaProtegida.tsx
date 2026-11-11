
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import type { Rol } from "../context/AuthContext";
import { useAuth } from "../context/useAuth";

interface RutaProtegidaProps {
    children: ReactNode;
    rolesPermitidos: Rol[];
}

export default function RutaProtegida({
    children,
    rolesPermitidos,
}: RutaProtegidaProps) {
    const { usuario, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
            </div>
        );
    }

    if (!usuario) {
        return <Navigate to="/login" replace />;
    }

    if (!rolesPermitidos.includes(usuario.rol)) {
        const rutaInicio = {
            admin: "/",
            bodega: "/listas",
            tienda: "/listas",
        };

        return <Navigate to={rutaInicio[usuario.rol]} replace />;
    }

    return <>{children}</>;
}
