import { useState, useEffect } from "react"
import { supabase } from "../lib/supabase"
import ModalNuevoProducto from "../components/modalNuevoProducto";
import { useNavigate } from "react-router-dom";
import ModalDetalleProducto from "../components/modalDetalleProducto"
import type { Producto } from "../types";
import { Plus } from "lucide-react";

export default function Productos() {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [mostrarModal, setMostrarModal] = useState(false);
    const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const checkUser = async () => {
            const { data } = await supabase.auth.getUser();

            if (!data.user) {
                navigate("/login");
            }
        };
        checkUser();
    }, [navigate])

    const fetchProductos = async () => {
        const {data, error} = await supabase 
            .from("tabla_productos")
            .select("*");

        if (!error && data) {
            setProductos(data);

            if (productoSeleccionado) {
                const actualizado = data.find(p => p.id === productoSeleccionado.id);
                if (actualizado) {
                    setProductoSeleccionado(actualizado);
                }
            }
        }
    };

    useEffect(() => {
        const cargar = async () => {
            const { data, error } = await supabase
            .from("tabla_productos")
            .select("*")

            if (!error && data) {
                setProductos(data);
            }
        };
        cargar();
    }, []);

    const productosFiltrados = productos.filter((p) => 
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.codigo_barras.toString().includes(busqueda)
    );

    return (
        <div className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
                <h1 className="text-2xl font-bold">Productos</h1>

                <div className="flex gap-3 flex-col sm:flex-row w-full lg:w-auto">
                    <input
                        type="text"
                        placeholder="Buscar producto..."
                        className="border p-2 rounded-xl w-full sm:w-72 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />

                    <button
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition cursor-pointer flex justify-center"
                        onClick={() => setMostrarModal(true)}
                    >
                        <Plus size={22}/> Nuevo
                        
                    </button>
                </div>
            </div>
            <p className="text-sm text-gray-500 mb-3">
                {productosFiltrados.length} productos encontrados
            </p>
            <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                <div className="md:hidden space-y-4">
                    {productosFiltrados.map((p) => {
                        const colorExistencia = 
                            p.piezas === 0
                                ? "text-red-600"
                                : p.piezas < 10
                                ? "text-yellow-600"
                                : "text-green-600";
                        return (
                            <div
                                key={p.id}
                                onClick={() => setProductoSeleccionado(p)}
                                className="bg-white rounded-xl shadow-md p-4 cursor-pointer"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Código
                                        </p>
                                        <p className="font-semibold">
                                            {p.codigo_barras}
                                        </p>
                                    </div>
                                    <span className={`font-bold ${colorExistencia}`}>
                                        {p.piezas}
                                    </span>
                                </div>
                                <h2 className="mt-3 text-lg font-bold">
                                    {p.nombre}
                                </h2>
                                <div className="grid grid-cols-2 gap-3 mt-4">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Venta
                                        </p>
                                        <p className="font-semibold">
                                            ${Number(p.precio_venta).toFixed(2)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Mayoreo
                                        </p>
                                        <p className="font-semibold">
                                            ${Number(p.precio_mayoreo).toFixed(2)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Existencia
                                        </p>
                                        <p className={`font-semibold ${colorExistencia}`}>
                                            {p.piezas}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            IVA
                                        </p>
                                        <p className="font-semibold">
                                            {p.impuesto}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="max-h-[70vh] overflow-y-auto">
                    <table className="hidden md:table w-full">
                        <thead className="sticky top-0 bg-gray-50 border-b">
                            <tr>
                                <th className="p-3 text-left">Código</th>
                                <th className="p-3 text-left">Nombre</th>
                                <th className="p-3 text-center">Precio venta</th>
                                <th className="p-3 text-center">Precio mayoreo</th>
                                <th className="p-3 text-center">Existencia</th>
                                <th className="p-3 text-center">Impuesto</th>
                            </tr>
                        </thead>
                        <tbody>
                            {productosFiltrados.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-100 cursor-pointer" onClick={() => setProductoSeleccionado(p)}>
                                    <td className="p-3 text-left text-sm font-semibold text-gray-600">{p.codigo_barras}</td>
                                    <td className="p-3 text-left text-sm font-semibold text-gray-600">{p.nombre}</td>
                                    <td className="p-3 text-center text-sm font-semibold text-gray-600">${Number(p.precio_venta).toFixed(2)}</td>
                                    <td className="p-3 text-center text-sm font-semibold text-gray-600">${Number(p.precio_mayoreo).toFixed(2)}</td>
                                    <td className="p-3 text-center text-sm font-semibold text-gray-600">{p.piezas}</td>
                                    <td className="p-3 text-center text-sm font-semibold text-gray-600">{p.impuesto}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {mostrarModal && (
                <ModalNuevoProducto
                    onClose={() => setMostrarModal(false)}
                    onProductoCreado={fetchProductos}
                />
            )
            }
            { productoSeleccionado && (
                <ModalDetalleProducto
                producto={productoSeleccionado}
                onClose={() => setProductoSeleccionado(null)}
                onUpdated={fetchProductos}
                />
            )}
        </div>
    );
}