import { LayoutDashboard, Package, ShoppingCart, ClipboardList, Truck, List, ShieldUser, ShoppingBag, NotebookTabs, DollarSign  } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useNavigate, NavLink, useLocation } from "react-router-dom";
import { useState } from "react";
import { useNavigationGuard } from "../context/useNavigationGuard";
import { useAuth } from "../context/useAuth";

type Props = {
    open: boolean;
    onClose: () => void;
}

export default function Sidebar({open, onClose}: Props) {
    const navigate = useNavigate();
    const location = useLocation();
    const {
        hayCambiosSinGuardar,
        setHayCambiosSinGuardar,
        ejecutarGuardarCambios
    } = useNavigationGuard();
    const [ mostrarModalSalida, setMostrarModalSalida]  = useState(false);
    const { usuario, esAdmin, esBodega } = useAuth();
    const puedeGestionar = esAdmin || esBodega;
    const [rutaPendiente, setRutaPendiente] = useState<string | null>(null);

    const esCompra = location.pathname === "/compras";
    const esListaCompra = location.pathname === "/listas-compra";
    const requiereConfirmacion =
        (esCompra || esListaCompra) && hayCambiosSinGuardar;

    const handleLogout = async () => {
        if (requiereConfirmacion) {
            setRutaPendiente("/login");
            setMostrarModalSalida(true);
            return;
        }

        await supabase.auth.signOut();
        navigate("/login");
    };

    const manejarNavegacion = (
        event: React.MouseEvent<HTMLAnchorElement>,
        destino: string
    ) => {

        event.preventDefault();

        if (requiereConfirmacion) {
            setRutaPendiente(destino);
            setMostrarModalSalida(true);
            return;
        }

        onClose();
        navigate(destino);
    };

    const continuarEditando = () => {
        setMostrarModalSalida(false);
        setRutaPendiente(null);
    };

    const salirSinGuardar = async () => {
        setHayCambiosSinGuardar(false);
        setMostrarModalSalida(false);

        if (rutaPendiente) {
            if (rutaPendiente === "/login") {
                await supabase.auth.signOut();
            }

            navigate(rutaPendiente);
        }

        setRutaPendiente(null);
        onClose();
    };

    const guardarYSalir = async () => {
        if (!rutaPendiente) return;

        const guardado = await ejecutarGuardarCambios();

        if (!guardado) return;

        setHayCambiosSinGuardar(false);
        setMostrarModalSalida(false);

        navigate(rutaPendiente);
        setRutaPendiente(null);
        onClose();
    };

    return (
        <>
            {open && (
                <div
                    onClick={onClose}
                    className="fixed inset-0 h-dvh bg-black/40 z-40 lg:hidden"
                />
            )}
            <div
                className={`
                    fixed left-0 top-0 w-64 h-dvh bg-gray-900 text-white p-4 flex flex-col justify-between z-50 transform transition-transform duration-300
                    ${
                        open
                            ? "translate-x-0"
                            : "-translate-x-full"
                    }
                    lg:translate-x-0    
                `}
            >
            <div className="flex-1 min-h-0 overflow-y-auto">
                <h1 className="text-xl font-bold mb-6">Bodega</h1>
                
                    <nav className="flex flex-col gap-2">

                        {esAdmin && (
                            <>
                                <NavLink
                                    to="/"
                                    onClick={(event) => manejarNavegacion(event, "/")}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 p-2 rounded ${
                                            isActive
                                                ? "bg-blue-600 text-white"
                                                : "hover:bg-gray-700 text-gray-300"
                                        }`
                                    }
                                >
                                    <LayoutDashboard size={20} />
                                    Dashboard
                                </NavLink>
                                <NavLink
                                    to="/inventario"
                                    onClick={(event) => manejarNavegacion(event, "/inventario")}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 p-2 rounded ${
                                            isActive
                                                ? "bg-blue-600 text-white"
                                                : "hover:bg-gray-700 text-gray-300"
                                        }`
                                    }
                                >
                                    <Package size={20} />
                                    Inventario
                                </NavLink>
                            
                                <NavLink
                                    to="/listas-compra"
                                    onClick={(event) => manejarNavegacion(event, "/listas-compra")}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 p-2 rounded ${
                                            isActive
                                                ? "bg-blue-600 text-white"
                                                : "hover:bg-gray-700 text-gray-300"
                                        }`
                                    }
                                >
                                    <ShoppingBag size={20} />
                                    Listas Compras
                                </NavLink>
                            </>
                        )}

                        {puedeGestionar && (
                            <NavLink
                                to="/compras"
                                onClick={(event) => manejarNavegacion(event, "/compras")}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 p-2 rounded ${
                                        isActive
                                            ? "bg-blue-600 text-white"
                                            : "hover:bg-gray-700 text-gray-300"
                                        }`
                                    }
                            >
                                <ShoppingCart size={20} />
                                    Compras
                            </NavLink>
                        )}

                        <NavLink
                            to="/listas"
                            onClick={(event) => manejarNavegacion(event, "/listas")}
                            className={({ isActive }) =>
                                `flex items-center gap-2 p-2 rounded ${
                                    isActive
                                        ? "bg-blue-600 text-white"
                                        : "hover:bg-gray-700 text-gray-300"
                                }`
                            }
                        >
                            <ClipboardList size={20} />
                            Listas Tiendas
                        </NavLink>

                        {esAdmin && (
                            <NavLink
                                to="/proveedores"
                                onClick={(event) => manejarNavegacion(event, "/proveedores")}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 p-2 rounded ${
                                        isActive
                                            ? "bg-blue-600 text-white"
                                            : "hover:bg-gray-700 text-gray-300"
                                    }`
                                }
                            >
                                <Truck size={20} />
                                Proveedores
                            </NavLink>
                        )}

                        <NavLink
                            to="/pedidos-bodega"
                            onClick={(event) => manejarNavegacion(event, "/pedidos-bodega")}
                            className={({ isActive }) =>
                                `flex items-center gap-2 p-2 rounded ${
                                    isActive
                                        ? "bg-blue-600 text-white"
                                        : "hover:bg-gray-700 text-gray-300"
                                }`
                            }
                        >
                            <NotebookTabs size={20} />
                            Pedidos Bodega
                        </NavLink>

                        {esAdmin && (
                            <NavLink
                                to="/ganancias-mensuales"
                                onClick={(event) => manejarNavegacion(event, "/ganancias-mensuales")}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 p-2 rounded ${
                                        isActive
                                            ? "bg-blue-600 text-white"
                                            : "hover:bg-gray-700 text-gray-300"
                                    }`
                                }
                            >
                                <DollarSign size={20} />
                                Ganancias
                            </NavLink>
                        )}

                        {puedeGestionar && (
                            <>
                                <NavLink
                                    to="/productos"
                                    onClick={(event) => manejarNavegacion(event, "/productos")}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 p-2 rounded ${
                                            isActive
                                                ? "bg-blue-600 text-white"
                                                : "hover:bg-gray-700 text-gray-300"
                                        }`
                                    }
                                >
                                    <List size={20} />
                                    Productos
                                </NavLink>

                                {esAdmin && (
                                    <NavLink
                                        to="/administracion"
                                        onClick={(event) => manejarNavegacion(event, "/administracion")}
                                        className={({ isActive }) =>
                                            `flex items-center gap-2 p-2 rounded ${
                                                isActive
                                                    ? "bg-blue-600 text-white"
                                                    : "hover:bg-gray-700 text-gray-300"
                                            }`
                                        }
                                    >
                                        <ShieldUser size={20} />
                                        Administración
                                    </NavLink>
                                )}
                            </>
                        )}

                    </nav>

            </div>
            <div className="border-t border-gray-700 pt-4 mt-4">
                <div className="mb-3">
                    <p className="text-xs text-gray-400">Sesión iniciada</p>
                    <p className="text-sm font-medium truncate">
                        {usuario?.email}
                    </p>
                </div>
                <button onClick={handleLogout} className="cursor-pointer w-full bg-red-600 hover:bg-red-700 p-2 rounded text-sm font-medium transition">
                    Cerrar sesión
                </button>
            </div>
        </div>
        {mostrarModalSalida && (
            <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4">
                <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
                    <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                            <ClipboardList size={22} className="text-amber-600" />
                        </div>

                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                {esCompra
                                    ? "Tienes una compra pendiente"
                                    : "Tienes cambios sin guardar"}
                            </h2>

                            <p className="mt-1 text-sm leading-5 text-gray-500">
                                {esCompra
                                    ? `Tienes ${" "} ${hayCambiosSinGuardar ? "productos" : "cambios"} en el carrito. Si sales ahora, perderás todos los artículos capturados. ¿Deseas continuar?`
                                    : "Modificaste la lista de compra. Si sales ahora, podrías perder los cambios realizados."}
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-2">
                        {!esCompra && (
                            <button
                                type="button"
                                onClick={() => void guardarYSalir()}
                                className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                            >
                                Guardar cambios y salir
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => void salirSinGuardar()}
                            className="flex w-full cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700"
                        >
                            {esCompra
                                ? "Salir y descartar artículos"
                                : "Salir sin guardar"}
                        </button>

                        <button
                            type="button"
                            onClick={continuarEditando}
                            className="flex w-full cursor-pointer items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
                        >
                            Seguir editando
                        </button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}