import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase";
import type { ListaDetalle } from "../types";
import ModalAgregarProductoLista from "../components/modalAgregarProductoLista";
import ModalEditarCantidad from "../components/modalEditarCantidad";
import ModalConfirmarEliminar from "../components/modalConfirmarEliminar";
import { formatearCantidad } from "../utils/formatearCantidad";

type ItemLista = ListaDetalle["detalle_lista"][number]

export default function DetalleLista() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [busqueda, setBusqueda] = useState("");
    const [lista, setLista] = useState<ListaDetalle | null>(null);
    const [loading, setLoading] = useState(true);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [mostrarModalCantidad, setMostrarModalCantidad] = useState(false);
    const [mostrarModalEliminar, setMostrarModalEliminar] = useState(false);
    const [detalleEliminar, setDestalleEliminar] = useState<number | null>(null);
    const [detalleEditar, setDetalleEditar] = useState<number | null>(null);
    const [nombre, setNombre] = useState("");
    

    const cargarLista = useCallback(async () => {

        const { data, error } = await supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                creada_automaticamente,
                sucursal: sucursal_id(nombre),
                detalle_lista(
                    id,
                    cantidad,
                    producto:producto_id(
                        id,
                        nombre,
                        codigo_barras,
                        requiere_peso,
                        unidad_stock,
                        unidad_compra,
                        factor_compra
                    )
                )    
            `)
            .eq ("id", id)
            .order("id", {
                foreignTable: "detalle_lista",
                ascending: true,
            })
            .single<ListaDetalle>();
        if (error) {
            console.error(error);
        } else {
            setLista(data)

        }
    }, [id]);

    const productosFiltrados = lista?.detalle_lista.filter((item) => 
        item.producto.nombre
            .toLowerCase()
            .includes(busqueda.toLowerCase())
    ) ?? [];

    useEffect(() => {
        const cargar = async () => {
            setLoading(true);
            await cargarLista();
            setLoading(false);
        };

        void cargar();
    }, [cargarLista]);
    
        useEffect(() => {
        if (!id) return;
        const channel = supabase
            .channel(`detalle-lista-${id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "detalle_lista",
                    filter: `lista_id=eq.${id}`,
                },
                (payload) => {
                    console.log("Realtime", payload.eventType, payload)
                    void cargarLista();
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "listas",
                    filter: `id=eq.${id}`,
                },
                (payload) => {
                    const listaNueva = payload.new as {
                        estado: string;
                    };
                    setLista((prev) => 
                        prev
                            ? {
                                ...prev,
                                estado: listaNueva.estado as ListaDetalle["estado"],
                            }
                            : prev
                    );
                } 
            )
            .subscribe();
        return () => {
            void supabase.removeChannel(channel);
        };
    }, [id, cargarLista]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <p>Cargando lista...</p>
            </div>
        )
    }
    if (!lista) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center"> 
                <p className="text-red-500">No se encontro la lista</p>
            </div>
        );
    }

    const pendiente = lista.estado === "pendiente" || lista.estado === "surtiendo";

    function obtenerTextoCantidad(item: ItemLista) {
        return formatearCantidad(
            item.cantidad,
            item.producto.unidad_stock,
            item.producto.unidad_compra,
            item.producto.factor_compra
        )
    }
    const estadoPendiente = lista.estado === "pendiente";
    const estadoSurtiendo = lista.estado === "surtiendo";
    

    return (
        <div className="min-h-screen bg-gray-100 p-4 md:p-6">
            <div className="max-w-6xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                    <button
                        onClick={() => navigate("/listas")}
                        className="mb-4 text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                    >
                        ← Volver
                    </button>
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">
                                Lista de {lista.sucursal.nombre}
                            </h1>
                            <p className="text-sm text-gray-400 mt-1">
                                {lista.fecha}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <span
                                className={`px-4 py-2 rounded-full font-semibold ${
                                    estadoPendiente
                                        ? "bg-yellow-100 text-yellow-700"
                                        : estadoSurtiendo
                                            ? "bg-blue-100 text-blue-700"
                                            : "bg-green-100 text-green-700"
                                }`}
                            >
                                {estadoPendiente
                                    ? "Pendiente"
                                    : estadoSurtiendo
                                        ? "Surtiendo"
                                        : "Surtida"}
                            </span>
                            <span className="px-4 py-2 rounded-full bg-blue-100 text-blue-700 font-semibold">
                                {lista.creada_automaticamente
                                ? "Automática"
                                : "Manual"}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-3xl border border-gray-200 p-5">
                        <p className="text-gray-500 text-sm">Productos</p>
                        <h2 className="text-4xl font-bold text-blue-600 mt-2">{lista.detalle_lista?.length ?? 0}</h2>
                    </div>
                    <div className="bg-white rounded-3xl border border-gray-200 p-5">
                        <p className="text-gray-500 text-sm">
                            Estado
                        </p>
                        <h2 className={`text-2xl font-bold mt-2 ${
                            pendiente
                                ? "text-yellow-600"
                                : "text-green-600" 
                        }`}>
                            {lista.estado}
                        </h2>
                    </div>
                    <div className="bg-white rounded-3xl border border-gray-200 p-5">
                        <p className="text-gray-500 text-sm">
                            Tipo
                        </p>
                        <h2 className="text-2xl font-bold text-gray-800 mt-2">
                            {lista.creada_automaticamente
                            ? "Automática"
                            : "Manual"}
                        </h2>
                    </div>
                </div>
                
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-gray-800">
                        Productos solicitados
                    </h2>
                     <div className="flex flex-col md:flex-row gap-3">
                        <input
                            type="text"
                            placeholder="Buscar producto..."
                            className="flex-1 bg-white border border-gray-200 rounded-2xl px-4 py-3"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                        {pendiente && (
                            <button className="px-5 py-3 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 transition font-semibold shadow-lg cursor-pointer"
                                onClick={() => setMostrarModal(true)}
                            >
                                + Agregar producto
                            </button>
                        )}
                    </div>
                    {lista.detalle_lista?.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center">
                            <p className="text-gray-500">
                                La lista no tiene productos
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                           
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                
                                {productosFiltrados.map((item) => (
                                    
                                    <div 
                                        key={item.id}
                                        className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition"
                                    >
                                        
                                            <div className="flex items-start gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-bold text-lg text-gray-800 wrap-break-word">
                                                        {item.producto?.nombre}
                                                    </h3>
                                                    <p className="text-sm text-gray-500 truncate mt-1">
                                                        Código: {item.producto?.codigo_barras}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">
                                                   
                                                    {obtenerTextoCantidad(item)}
                                                </span>
                                            </div>
                                     
                                        <div className="mt-4 items-center justify-center bg-blue-50 rounded-2xl py-6">
                                            <div className="text-center">
                                                <p className="text-xs uppercase text-blue-500">
                                                    Cantidad
                                                </p>
                                                <p className="text-4xl font-extrabold leading-tight text-blue-700">
                                                    {obtenerTextoCantidad(item)}
                                                </p>
                                            </div>
                                        </div>
                                        {pendiente && (
                                                <div className="border-t border-gray-100 flex gap-2 p-4">
                                                    <button 
                                                        onClick={() => {
                                                            setDetalleEditar(item.id);
                                          
                                                            setMostrarModalCantidad(true)
                                                        }}
                                                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white rounded-xl py-2 font-medium cursor-pointer">
                                                        Editar
                                                    </button>
                                                    <button 
                                                        onClick={() => {
                                                            setDestalleEliminar(item.id)
                                                            setMostrarModalEliminar(true);
                                                            setNombre(item.producto.nombre)
                                                        }}
                                                        className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium cursor-pointer"
                                                    >
                                                        Eliminar
                                                    </button>
                                                </div>
                                            )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <ModalAgregarProductoLista
                open={mostrarModal}
                listaId={lista.id}
                onClose={() => setMostrarModal(false)}
                onAdded={cargarLista}
            />
            <ModalEditarCantidad
                open={mostrarModalCantidad}
                item={
                    lista.detalle_lista.find(
                        (item) => item.id === detalleEditar
                    ) ?? null
                }
                onClose={() => {
                    setMostrarModalCantidad(false);
                    setDetalleEditar(null);
                }}
                onSave={async (cantidad) => {
                    if (!detalleEditar) return;
                    const {
                        data: { user },
                    } = await supabase.auth.getUser();
                    const {error} = await supabase.rpc(
                        "actualizar_cantidad_lista",
                        {
                            p_detalle_id: detalleEditar,
                            p_cantidad: cantidad,
                            p_update_by: user?.id,
                        }
                    );
                    if (error) {
                        console.error(error);
                        throw error;
                    }
                    setMostrarModalCantidad(false);
                    setDetalleEditar(null);
                    await cargarLista();
                }}
            />

            <ModalConfirmarEliminar
                open={mostrarModalEliminar}
                nombre={nombre}
                onClose={() => setMostrarModalEliminar(false)}
                onConfirm={async () => {
                    if (!detalleEliminar) return;
                    const {error} = await supabase.rpc(
                        "eliminar_producto_lista",
                        {
                            p_detalle_id: detalleEliminar,
                        }
                    );
                    if (!error) {
                        await cargarLista();
                    }
                    setMostrarModalEliminar(false);
                    setDestalleEliminar(null);
                }}
            />
        </div>
    );
}