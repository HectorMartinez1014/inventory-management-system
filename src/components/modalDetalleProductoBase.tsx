import { useEffect, useState } from "react";
import type { ProductoBase, Producto } from "../types"
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { Plus, X } from "lucide-react";
import ModalDetalleProducto from "./modalDetalleProducto";
import ModalAgregarProductoBase from "./modalAgregarProductoBase";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    producto: ProductoBase;
    onClose: () => void;
    onUpdated: () => void;
}


export default function ModalDetalleProductoBase({ producto, onClose, onUpdated }: Props) {
    const [nombre, setNombre] = useState(producto.nombre);
    const [guardando, setGuardando] = useState(false);
    const [productoRelacionados, setProductoRelacionados] = useState<Producto[]>([]);
    const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
    const [mostrarModalAgregarProducto, setMostrarModalAgregarProducto] = useState(false)

    const guardar = async () => {
        if (!nombre.trim()) {
            toast.error("Escriba un nombre");
            return;
        }
        setGuardando(true);
        const { error } = await supabase
            .from("productos_base")
            .update({
                nombre
            })
            .eq("id", producto.id);
        setGuardando(false);
        if (!error) {
            toast.success("Producto base actualizado");
            onUpdated();
            onClose();
        } else {
            toast.error("Error al actualizar")
        }
    }

    const cargarProductos = async () => {
        const { data } = await supabase
            .from("productos")
            .select(`
                    * 
                `)
            .eq("producto_base_id", producto.id)
            .order("nombre");
        if (data) {
            setProductoRelacionados(data);
        }
    };




    useEffect(() => {
        setNombre(producto.nombre);
    }, [producto])

    useEffect(() => {
        const cargarProductos = async () => {
            const { data } = await supabase
                .from("productos")
                .select("*")
                .eq("producto_base_id", producto.id)
                .order("nombre");

            if (data) {
                setProductoRelacionados(data);
            }
        };

        cargarProductos();
    }, [producto.id]);

    useModalScroll(true);

    const hayModalSecundarioAbierto =
    productoSeleccionado !== null || mostrarModalAgregarProducto;

    const cerrarSiEsPosible = () => {
        if (!guardando && !hayModalSecundarioAbierto) {
            onClose();
        }
    };

    useModalEscape(
        true,
        cerrarSiEsPosible,
        guardando || hayModalSecundarioAbierto
    );

    return (
        <>
            <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
                <div className="bg-white rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] flex flex-col">
                    <div className="flex justify-between p-0">
                        <h2 className="text-2xl font-bold mb-5">
                            Editar producto base
                        </h2>
                        <div className="text-gray-600 hover:text-gray-800 cursor-pointer" onClick={cerrarSiEsPosible}>
                            <X size={28} />
                        </div>

                    </div>
                    <label className="block text-sm text-gray-500 mb-2">
                        Nombre
                    </label>
                    <input
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        className="w-full border rounded-xl p-3"
                        placeholder="producto base"
                    />

                    <div className="flex justify-between items-center mt-6 mb-3">
                        <div>
                            <h3 className="font-semibold text-lg">
                                Productos relacionados
                            </h3>
                            <p>
                                {productoRelacionados.length} producto
                                {productoRelacionados.length !== 1 && "s"}
                            </p>

                        </div>
                        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-sm cursor-pointer" onClick={() => setMostrarModalAgregarProducto(true)}>
                            <Plus size={16}/>
                            Agregar
                        </button>

                    </div>
                    <div className="border rounded-xl overflow-hidden flex-1 min-h-0">
                        <div className="max-h-80 overflow-y-auto">
                    {productoRelacionados.length === 0 ? (
                            <p className="p-8 text-sm text-gray-500 flex justify-center">
                                No hay productos asociados.
                            </p>
                        ) : (
                            <div className="border rounded-xl max-h-64 overflow-y-auto">
                                {productoRelacionados.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex justify-between items-center p-4 border-b last:border-b-0 hover:bg-gray-50 cursor-pointer transition"
                                        onClick={() => setProductoSeleccionado(p)}
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {p.nombre}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {p.codigo_barras}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold">
                                                ${Number(p.precio_venta).toFixed(2)}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                Stock: {p.piezas}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            onClick={cerrarSiEsPosible}
                            className="px-5 py-2 rounded-xl border cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            disabled={guardando}
                            onClick={guardar}
                            className="bg-green-600 text-white px-5 py-2 rounded-xl cursor-pointer"
                        >
                            {guardando
                                ? "Guardando..."
                                : "Guardar cambios"
                            }
                        </button>
                    </div>
                </div>
            </div>
            {productoSeleccionado && (
                <ModalDetalleProducto
                    producto={productoSeleccionado}
                    onClose={() => setProductoSeleccionado(null)}
                    onUpdated={() => {
                        cargarProductos();
                        onUpdated();
                    }}
                />
            )}
            {
                mostrarModalAgregarProducto && (
                    <ModalAgregarProductoBase
                        productoBaseId={producto.id}
                        productoBaseNombre={producto.nombre}
                        onClose={() => setMostrarModalAgregarProducto(false)}
                        onAdded={cargarProductos}
                    />
                )
            }
        </>
    );
}