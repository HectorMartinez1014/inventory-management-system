import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import type { ProductoSurtido } from "../types/productoSurtido";
import type { Sucursal } from "../types";
import toast from "react-hot-toast";
import { X, ListCheck, Plus, Minus, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Surtido() {
    const {id} = useParams();
    const [productos, setProductos] = useState<ProductoSurtido[]>([]);
    const [loading, setLoading] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [modalFinalizar, setModalFinalizar] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [sucursal, setSucursal] = useState<Sucursal | null>(null);
    const navigate = useNavigate();

    const obtenerProductos = async () => {
        if (!id) return;
        setLoading(true);
        const { data, error } = await supabase
            .from("vista_surtido")
            .select("*")
            .eq("lista_id", id)
            .order("nombre");
        if (error) {
            console.error(error);
        } else {
            setProductos(
                (data || []).map((p) => ({
                    ...p,
                    cantidad_surtida:
                        p.cantidad_surtida ??
                        Math.min(p.solicitado, p.disponible),
                }))
            );
        }
        setLoading(false);
    };
    
    const obtenerSucursal = async () => {
        if (!id) return;
        const { error, data } = await supabase
            .from("listas")
            .select(`
                sucursal:sucursal_id(
                    id,
                    nombre
                )
            `)
            .eq("id", id)
            .single();

        if (!error && data) {
            const sucursalData = data.sucursal as unknown as Sucursal;
            setSucursal(sucursalData);
        }
    };

    const confirmarLista = async () => {
        try {
            setConfirmando(true);
            await guardar(false);
            const { error } = await supabase.rpc(
                "confirmar_lista",
                {
                    p_lista_id: Number(id),
                }
            );
            if (error) throw error;
            toast.success("Lista surtida correctamente");
            navigate("/listas");
        } catch (error) {
            console.error(error);
            toast.error("No fue posible finalizar")
        } finally {
            setConfirmando(false);
        }
    }

    const productosFiltrados = productos.filter((p) =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    )

    useEffect(() => {
        void obtenerProductos();
        void obtenerSucursal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const autoSurtir = () => {
        setProductos((prev) => 
            prev.map((p) => ({
                ...p,
                cantidad_surtida: Math.min(
                    p.solicitado,
                    p.disponible
                ),
            }))
        );
    };
    const actualizarCantidad = (
        detalleId: number,
        cantidad: number
    ) => {
        setProductos((prev) =>
            prev.map((p) =>
                p.id === detalleId
                    ? {
                        ...p,
                        cantidad_surtida: cantidad,
                    }
                    : p
            )
        );
    };
    const guardar = async (mostrarToast = true) => {
        try {
            for (const producto of productos) {
                const { error } = await supabase
                    .from("detalle_lista")
                    .update({
                        cantidad_surtida:
                            producto.cantidad_surtida,
                    })
                    .eq("id", producto.id);
                if (error) throw error;
            }
            if (mostrarToast) {
                toast.success("Cambios guardados")
            }
        } catch(error) {
            console.error(error);
            toast.error("Error al guardar");
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl p-6 shadow-sm border">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate("/listas")}
                                className="w-12 h-12 flex items-center justify-center rounded-2xl border border-gray-200 hover:bg-gray-100 cursor-pointer"
                            >
                                <ArrowLeft size={22} />
                            </button>
                            <div className="w-14 h-14 bg-blue-100 text-blue-700 rounded-2xl flex justify-center items-center">
                                <ListCheck size={38}/>
                            </div>
                            <div>
                                <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-sm font-medium">
                                    {sucursal?.nombre}
                                </span>
                                <h1 className="text-3xl font-bold mt-2">
                                    Surtido de Productos
                                </h1>
                            </div>
                        </div>
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-2xl font-semibold cursor-pointer"  onClick={autoSurtir}>
                            Auto Surtir
                        </button>
                    </div>
                </div>
                <input
                    placeholder="Buscar producto..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full border rounded-2xl px-4 py-3 bg-white"
                />
                {loading ? (
                    <div className="bg-white rounded-3xl p-10 text-center">
                        Cargando...
                    </div>
                ) : (
                    <div className="space-y-4">
                        {productosFiltrados.map((producto) => {
                            const completo =
                                producto.cantidad_surtida >=
                                producto.solicitado;
                            const parcial =
                                producto.cantidad_surtida > 0 &&
                                producto.cantidad_surtida <
                                    producto.solicitado;
                            const color =
                                completo
                                    ? "border-green-300"
                                    : parcial
                                    ? "border-yellow-300"
                                    : "border-red-300";
                            const porcentaje =
                                producto.solicitado === 0
                                    ? 0
                                    : Math.round(
                                        (producto.cantidad_surtida /
                                            producto.solicitado) *
                                                100
                                    );
                            const faltante = Math.max(
                                producto.solicitado - producto.cantidad_surtida, 0
                            )
                            return (
                                <div
                                    key={producto.id}
                                    className={`bg-white rounded-3xl border-2 ${color} p-5 shadow-sm`}
                                >
                                    <h3 className="text-lg font-bold">
                                        {producto.nombre}
                                    </h3>
                                    <div className="flex justify-between items-start">
                                        <div className="grid grid-cols-3 gap-4 mt-4">
                                            <div className="bg-gray-50 rounded-2xl p-3">
                                                <p className="text-gray-500">
                                                    Solicitado:
                                                </p>
                                                <p className="text-2xl font-bold text-center">
                                                    {producto.solicitado}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-2xl p-3">
                                                <p className="text-gray-500">
                                                    Disponible:
                                                </p>
                                                <p className="text-2xl font-bold text-center">
                                                    {producto.disponible}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-2xl p-3">
                                                {faltante > 0 ? (
                                                    <p className="font-bold text-center text-red-600">
                                                        Faltan {faltante} piezas
                                                    </p>
                                                ) : (
                                                    <p className="font-bold text-center text-green-600 ">
                                                        Completo
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            {completo && (
                                                <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
                                                    Completo
                                                </span>
                                            )}
                                            {parcial && (
                                                <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold">
                                                    Parcial
                                                </span>
                                            )}
                                            {!completo && !parcial && (
                                                <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">
                                                    Sin stock
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                            <div
                                                className={`h-full ${
                                                    completo
                                                        ? "bg-green-500"
                                                        : parcial
                                                        ? "bg-yellow-500"
                                                        : "bg-red-500"
                                                }`}
                                                style={{
                                                    width: `${Math.min(
                                                        porcentaje,
                                                        100
                                                    )}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {producto.cantidad_surtida} /{""}
                                            {producto.solicitado}
                                        </p>
                                    </div>
                                    <div className="mt-4">
                                        <label className="block text-sm font-medium text-gray-600 mb-2">
                                            Cantidad surtida
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => 
                                                    actualizarCantidad(
                                                        producto.id,
                                                        Math.max(
                                                            producto.cantidad_surtida - 1,
                                                            0
                                                        )
                                                    )
                                                }
                                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-100 text-red-700 font-bold text-xl hover:bg-red-200 cursor-pointer"
                                            >
                                                <Minus size={20}/>
                                            </button>
                                            <div>
                                            <input 
                                                type="number"
                                                min={0}
                                                onClick={(e) => e.currentTarget.select()}
                                                onFocus={(e) => e.currentTarget.select()}
                                                max={producto.disponible}
                                                value={producto.cantidad_surtida}
                                                onChange={(e) => 
                                                    actualizarCantidad(
                                                        producto.id,
                                                        Number(e.target.value)
                                                    )
                                                }
                                                className="w-20 border rounded-xl px-3 py-2"
                                            />
                                            </div>
                                            <button
                                                onClick={() => actualizarCantidad(
                                                    producto.id,
                                                    Math.min(
                                                        producto.cantidad_surtida + 1,
                                                        producto.disponible
                                                    )
                                                )}
                                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-green-100 text-green-700 font-bold text-xl hover:bg-green-200 cursor-pointer"
                                            >
                                                <Plus size={20}/>
                                            </button>
                                        </div>
                                        <div className="flex gap-2 mt-2">
                                            <button
                                                onClick={() => 
                                                    actualizarCantidad(
                                                        producto.id,
                                                        Math.min(
                                                            producto.solicitado,
                                                            producto.disponible
                                                        )
                                                    )
                                                }
                                                className="px-3 py-2 rounded-xl bg-blue-100 text-blue-700 text-sm cursor-pointer"
                                            >
                                                Todo disponible
                                            </button>
                                            <button 
                                                onClick={() => {
                                                    actualizarCantidad(
                                                        producto.id,
                                                        producto.solicitado
                                                    )
                                                }}
                                                className="px-3 py-2 rounded-xl bg-green-100 text-green-700 text-sm cursor-pointer"
                                            >
                                                Completo
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            
            <div className="sticky bottom-0 pt-4">
                <div className="bg-white border-t shadow-2xl rounded-t-3xl p-5">
                    <div className="max-w-7xl mx-auto flex justify-between items-center">
                        <div>
                            <p className="text-sm text-gray-500 text-center">
                                Productos
                            </p>
                            <p className="font-bold text-lg text-center">
                                {productos.length}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => guardar()}
                                className="px-6 py-3 rounded-2xl border border-gray-300 bg-white hover:bg-gray-50 font-semibold cursor-pointer"
                            >
                                Guardar cambios
                            </button>
                            <button className="px-8 py-3 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-semibold shadow-lg cursor-pointer" onClick={() => setModalFinalizar(true)}>
                                Finalizar surtido
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            {modalFinalizar && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md">
                        <div className="flex justify-between border-b border-gray-400 ">
                            <h2 className="text-xl font-bold mb-2">
                                Finalizar surtido
                            </h2>
                            <X onClick={() => setModalFinalizar(false)} className="text-gray-700 hover:text-gray-800 cursor-pointer" size={22}/>
                        </div>
                        <div className="bg-gray-50 rounded-2xl p-4 mb-4">
                            <div className="flex justify-between">
                                <span>Productos</span>
                                <span className="font-bold">{productos.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Sin surtir</span>
                                <span className="font-bold text-red-600">
                                    {
                                        productos.filter(
                                            p => p.cantidad_surtida === 0
                                        ).length
                                    }
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>Parciales</span>
                                <span className="font-bold text-yellow-600">
                                    {productos.filter(
                                        p =>
                                            p.cantidad_surtida > 0 &&
                                            p.cantidad_surtida < p.solicitado
                                    ).length}
                                </span>
                            </div>
                        </div>
                        <p className="text-gray-600 mb-6">
                            Se descontará el inventario y la lista quedará marcada como surtida.
                            Está acción no se puede deshacer.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setModalFinalizar(false)}
                                className="px-5 py-3 rounded-2xl border hover:bg-gray-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                onClick={confirmarLista}
                                disabled={confirmando}
                                className="px-5 py-3 rounded-2xl bg-green-600 text-white hover:bg-green-700 cursor-pointer"
                            >
                                {confirmando ? "Finalizando..." : "Confirmar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}