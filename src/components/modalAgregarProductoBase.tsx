import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Producto } from "../types";
import { X,Search, PackageCheck } from "lucide-react";
import toast from "react-hot-toast";

type Props = {
    productoBaseId: number;
    productoBaseNombre: string;
    onClose: () => void;
    onAdded: () => void;
};

export default function ModalAgregarProductoBase({productoBaseId, productoBaseNombre, onClose, onAdded}:Props) {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
    const [productoPendiente, setProductoPendiente] = useState<Producto | null>(null);

    const cargarProductos = async () => {
        const { data } = await supabase
            .from("productos")
            .select("*")
            .is("producto_base_id", null)
            .order("nombre");
        if (data) {
            setProductos(data);
        }
    };
    useEffect(() => {
        cargarProductos();
    })

    const agregarProducto = async() => {
        if(!productoPendiente) return;
        setGuardando(true);

        const { error } = await supabase
            .from("productos")
            .update({
                producto_base_id: productoBaseId
            })
            .eq("id", productoPendiente.id);
        setGuardando(false);

        if (error) {
            toast.error("Error al agregar");
            return;
        }
        toast.success("Producto agregado");
        setMostrarConfirmacion(false);
        setProductoPendiente(null);
        onAdded();
        onClose();
    };

    const filtrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.codigo_barras.toString().includes(busqueda)
    );

    return(
        <div
            className="fixed inset-0 bg-black/40 flex justify-center items-center z-60 p-4"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-3xl w-full max-w-2xl p-6 max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">
                        Agregar productos
                    </h2>
                    <button className="cursor-pointer hover:bg-gray-100 hover:text-gray-700 rounded-xl p-1" onClick={onClose}>
                        <X size={28}/>
                    </button>
                </div>
                <p className="mb-5">Producto base: {productoBaseNombre}</p>
                <div className="relative mb-5">
                    <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                    <input
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar producto..."
                        className="w-full border rounded-xl pl-10 p-3"
                    />
                </div>
                <div className="border rounded-xl max-h-112.5 overflow-y-auto">
                    {filtrados.length === 0 ? (
                        <p className="p-5 text-center text-gray-500">
                            No hay productos disponibles
                        </p>
                    ) : (
                        filtrados.map((p) => (
                            <div className="flex justify-between items-center p-4 border-b last:border-b-0 hover:bg-gray-50">
                                <div>
                                    <p className="font-medium">{p.nombre}</p>
                                    <p className="text-sm text-gray-500">
                                        {p.codigo_barras}
                                    </p>
                                </div>
                                <button
                                    disabled={guardando}
                                    onClick={() => {
                                        setProductoPendiente(p);
                                        setMostrarConfirmacion(true);
                                    }}
                                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                                >
                                    Agregar
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
            {mostrarConfirmacion && productoPendiente && (
                <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-70 p-6">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
                        <div className="flex items-center gap-2">
                        <PackageCheck size={38} className="text-green-600"/>
                        <h3 className="text-lg font-bold"> 
                            Agregar producto
                        </h3>
                        </div>
                        <p className="text-gray-600 mt-3">
                            ¿Deseas agregar
                            <span className="font-semibold">
                                {" "}{productoPendiente.nombre}{" "}
                            </span>
                            al producto base <span className="font-semibold">{productoBaseNombre}</span>?

                        </p>
                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setMostrarConfirmacion(false);
                                    setProductoPendiente(null);
                                }}
                                className="border px-4 py-2 rounded-xl cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={agregarProducto}
                                disabled={guardando}
                                className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 cursor-pointer"
                            >
                                {guardando ? "Agregando..." : "Agregar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}