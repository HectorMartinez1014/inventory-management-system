import { LayoutDashboard, Package, ShoppingCart, ClipboardList, Truck, List, ShieldUser  } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useNavigate, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";


export default function Sidebar() {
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
        <div className="fixed left-0 top-0 w-64 h-screen bg-gray-900 text-white p-4 flex flex-col justify-between">
            <div>
                <h1 className="text-x1 font-bold mb-6">Bodega</h1>
                <nav className="flex flex-col gap-2">
                    <NavLink to="/" 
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
                    <NavLink to="/compras" 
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
            <div className="border-t border-gray-700 pt-4">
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
    );
}