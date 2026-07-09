import { useState, useEffect } from "react"
import { supabase } from "../lib/supabase"
import ModalNuevoProducto from "../components/modalNuevoProducto";
import { useNavigate } from "react-router-dom";
import ModalDetalleProducto from "../components/modalDetalleProducto"
import type { Producto } from "../types";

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
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Productos</h1>

                <div className="flex gap-3">
                    <input
                        type="text"
                        placeholder="Buscar producto..."
                        className="border p-2 rounded-xl w-72 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />

                    <button
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition cursor-pointer"
                        onClick={() => setMostrarModal(true)}
                    >
                        + Nuevo Producto
                    </button>
                </div>
            </div>
            <p className="text-sm text-gray-500 mb-3">
                {productosFiltrados.length} productos encontrados
            </p>
            <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                <div className="max-h-[70vh] overflow-y-auto">
                    <table className="w-full">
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