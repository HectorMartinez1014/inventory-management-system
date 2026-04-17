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
            <h1 className="text-2xl font-bold mb-6">Productos</h1>
            <button className="bg-blue-600 text-white px-4 py-2 rounded mb-4 cursor-pointer hover:bg-blue-800" onClick={() => setMostrarModal(true)}>
                + Nuevo Producto
            </button>
            <input type="text" placeholder="Buscar Producto..." className="border p-2 rounded mb-4 ml-4" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}/>
            <table className="w-full bg-white shadow rounded-lg">
                <thead className="bg-black text-white">
                    <tr>
                        <th className="p-3 text-left">ID</th>
                        <th className="p-3 text-left">Nombre</th>
                        <th className="p-3 text-left">Venta</th>
                        <th className="p-3 text-left">Mayoreo</th>
                        <th className="p-3 text-left">Piezas</th>
                        <th className="p-3 text-left">Impuesto</th>
                    </tr>
                </thead>
                <tbody>
                    {productosFiltrados.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-100 cursor-pointer" onClick={() => setProductoSeleccionado(p)}>
                            <td className="p-3">{p.codigo_barras}</td>
                            <td className="p-3">{p.nombre}</td>
                            <td className="p-3">{p.precio_venta}</td>
                            <td className="p-3">{p.precio_mayoreo}</td>
                            <td className="p-3">{p.piezas}</td>
                            <td className="p-3">{p.impuesto}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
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