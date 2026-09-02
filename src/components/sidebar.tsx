import { LayoutDashboard, Package, ShoppingCart, ClipboardList, Truck, List, ShieldUser, ShoppingBag  } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useNavigate, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";

type Props = {
    open: boolean;
    onClose: () => void;
}

export default function Sidebar({open, onClose}: Props) {
    const navigate = useNavigate();
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    useEffect (() => {  
        const getUser = async() => {
            const {data} = await supabase.auth.getUser();
            setUserEmail(data.user?.email || null);
        }
        getUser();
    }, []);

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
                    <NavLink to="/" 
                    onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <LayoutDashboard size={20} />
                        Dashboard
                    </NavLink>
                    <NavLink to="/inventario" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <Package size={20} />
                        Inventario
                    </NavLink>
                    <NavLink to="/listas-compra" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <ShoppingBag size={20} />
                        Listas Compras
                    </NavLink>
                    <NavLink to="/compras" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <ShoppingCart size={20} />
                        Compras
                    </NavLink>
                    <NavLink to="/listas" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <ClipboardList size={20} />
                        Listas Tiendas
                    </NavLink>

                    <NavLink to="/proveedores" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <Truck size={20} />
                        Proveedores
                    </NavLink>
                    <NavLink to="/productos" 
                        onClick={onClose}
                        className={({ isActive }) => 
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <List size={20} />
                        Productos
                    </NavLink>
                    <NavLink to="/administracion"
                        onClick={onClose}
                        className={({ isActive }) =>
                            `flex items-center gap-2 p-2 rounded ${
                                isActive
                                    ?"bg-blue-600 text-white"
                                    :"hover:bg-gray-700 text-gray-300"
                            }`
                        }
                    >
                        <ShieldUser  size={20}/>
                        Administración
                    </NavLink>
                </nav>
            </div>
            <div className="border-t border-gray-700 pt-4 mt-4">
                <div className="mb-3">
                    <p className="text-xs text-gray-400">Sesión iniciada</p>
                    <p className="text-sm font-medium truncate">
                        {userEmail}
                    </p>
                </div>
                <button onClick={handleLogout} className="cursor-pointer w-full bg-red-600 hover:bg-red-700 p-2 rounded text-sm font-medium transition">
                    Cerrar sesión
                </button>
            </div>
        </div>
        </>
    );
}