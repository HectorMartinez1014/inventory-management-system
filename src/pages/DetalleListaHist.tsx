import { supabase } from "../lib/supabase"
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, User, PackageCheck, Pencil, Clock3, CircleCheck, Package, CircleX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { histListaDetalle } from "../types/histListaDetalle";

export default function DetalleListaHist() {

    const navigate = useNavigate();
    const { id } = useParams();

    const [lista, setLista] = useState<histListaDetalle | null>(null);
    const [loading, setLoading] = useState(true);

    const obtenerLista = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                observaciones,
                creada_automaticamente,
                surtido_iniciado_en,
                lista_confirmada_en,
                sucursal: sucursal_id(
                    nombre
                ),
                iniciado:surtido_iniciado_por(
                    nombre
                ),
                confirmado:lista_confirmada_por(
                    nombre
                ),

                detalle_lista(
                    id,
                    cantidad,
                    cantidad_surtida,
                    created_at,
                    ultima_modificacion,
                    creado:created_by(
                        nombre
                    ),
                    editado:updated_by(
                        nombre
                    ),
                    surtido:surtido_por(
                        nombre
                    ),
                    producto:producto_id(
                        id,
                        nombre,
                        unidad_stock
                    )
                )
            `)
            .eq("id", id)
            .single();

        if (!error && data) {
            const lista = data as unknown as histListaDetalle;
            setLista(lista)
        }
        setLoading(false);
    }, [id]);

    const totalProductos = lista?.detalle_lista.length ?? 0;

    const completos = lista?.detalle_lista.filter(
        (p) => p.cantidad_surtida >= p.cantidad
    ).length ?? 0;

    const sinSurtir = lista?.detalle_lista.filter(
        (p) => p.cantidad_surtida === 0
    ).length ?? 0;

    const parciales = totalProductos - completos - sinSurtir;

    useEffect(() => {
        if (id) {
            void obtenerLista();
        }
    }, [id, obtenerLista]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p>Cargando...</p>
            </div>
        )
    }

    if (!lista) {
        return (
            <div className="min-h-screen items-center justify-center">
                <p>No se encontro la lista</p>
            </div>
        )
    }

    const totalSolicitado = lista.detalle_lista.reduce(
        (acc, p) => acc + p.cantidad,
        0
    );

    const totalSurtido = lista.detalle_lista.reduce(
        (acc, p) => acc + p.cantidad_surtida,
        0
    );

    const porcentaje =
        totalSolicitado === 0
            ? 0
            : Math.round((totalSurtido / totalSolicitado) * 100)

    function tiempoRelativo(fecha: string) {
        const ahora = new Date().getTime();
        const f = new Date(fecha).getTime();
        const diff = Math.floor((ahora - f) / 1000);
        if (diff < 60) return "Hace unos segundos";
        if (diff < 3600) return `Hace ${Math.floor(diff / 60)} minutos`;
        if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} horas`;
        if (diff < 604800) return `Hace ${Math.floor(diff / 86400)} días`;
        return "";
    }
    console.log(lista.surtido_iniciado_en);
    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
            <div className="max-w-7xl mx-auto space-y-4">
                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-5">
                    <button
                        onClick={(() => navigate("../listas/historialListas"))}
                        className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition mb-5 cursor-pointer"
                    >
                        <ArrowLeft /> Volver
                    </button>
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div>
                            <span className="text-sm font-semibold text-blue-600">
                                Lista #{String(lista.id).padStart(3, "0")}
                            </span>
                            <h1 className="text-3xl font-bold text-gray-800 mt-2">
                                {lista.sucursal.nombre}
                            </h1>
                            <p className="text-gray-500 mt-2">
                                {new Date(lista.fecha).toLocaleDateString("es-MX", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric"
                                })}
                            </p>
                        </div>
                        <div>
                            <span className={`px-5 py-2 rounded-full font-semibold
                                    ${lista.estado === "pendiente"
                                    ? "bg-yellow-100 text-yellow-700"
                                    : lista.estado === "surtiendo"
                                        ? "bg-blue-100 text-blue-700"
                                        : "bg-green-100 text-green-700"
                                }    
                                `}
                            >
                                {lista.estado}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm hover:scale-[1.02] hover:shadow-lg transition-all duration-300">
                        <div className="flex justify-between text-gray-500">
                            <p className=" text-sm">
                                Productos
                            </p>
                            <Package size={28}/>
                        </div>
                        <h2 className="text-3xl font-bold mt-2">
                            {totalProductos}
                        </h2>
                    </div>
                    <div className="bg-white rounded-3xl p-5 shadow-sm hover:scale-[1.02] hover:shadow-lg transition-all duration-300">
                        <div className="flex justify-between ">
                            <p className="text-gray-500 text-sm">
                                Completos
                            </p>
                            <CircleCheck size={28} className="text-green-600"/>
                        </div>
                        <h2 className="text-3xl font-bold text-green-600 mt-2">
                            {completos}
                        </h2>
                    </div>
                    <div className="bg-white rounded-3xl p-5 shadow-sm hover:scale-[1.02] hover:shadow-lg transition-all duration-300">
                        <div className="flex justify-between">
                            <p className="text-gray-500 text-sm">
                                Parciales
                            </p>
                            <Clock3 size={28} className="text-yellow-600"/>
                        </div>
                        <h2 className="text-3xl font-bold text-yellow-600 mt-2">
                            {parciales}
                        </h2>
                    </div>
                    <div className="bg-white rounded-3xl p-5 shadow-sm hover:scale-[1.02] hover:shadow-lg transition-all duration-300">
                        <div className="flex justify-between">
                            <p className="text-gray-500 text-sm">
                                Sin surtir
                            </p>
                            <CircleX size={28} className="text-red-600"/>
                        </div>
                        <h2 className="text-3xl font-bold text-red-600 mt-2">
                            {sinSurtir}
                        </h2>        
                    </div>
                </div>
                <div className="bg-white rounded-3xl shadow-sm p-6">
                    <h2 className="text-xl font-bold text-gray-800 mb-6">
                        Información del surtido
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-xs text-gray-500">Creada automáticamente</p>
                            <p className="font-semibold text-gray-800 mt-1">
                                {lista.creada_automaticamente ? "Si" : "No"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">
                                Inicio del surtido
                            </p>
                            <p className="font-semibold text-gray-800 mt-1">
                                {lista.surtido_iniciado_en
                                    ? new Date(lista.surtido_iniciado_en).toLocaleString("es-MX", {
                                        timeZone: "America/Mexico_City",
                                    })
                                    : "Sin iniciar"
                                }
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">
                                Iniciado por
                            </p>
                            <p className="font-semibold text-gray-800 mt-1">
                                {lista.iniciado?.nombre ?? "_"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">
                                Confirmada por
                            </p>
                            {lista.estado === "surtida" ? (
                            <p className="font-semibold text-gray-800 mt-1">
                                {lista.confirmado?.nombre ?? "Sistema"}
                            </p>
                            ) : (
                                <p>
                                    -
                                </p>
                            )}
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">
                                Confirmada el
                            </p>
                            <p className="font-semibold text-gray-800 mt-1">
                                {lista.lista_confirmada_en
                                    ? new Date(lista.lista_confirmada_en).toLocaleString("es-MX")
                                    : "Pendiente"
                                }
                            </p>
                        </div>
                    </div>
                </div>
                {lista.observaciones && (
                    <div className="mt-6 border-t pt-6">
                        <p className="text-xs text-gray-500">
                            Observaciones
                        </p>
                        <p className="mt-2 text-gray-700">
                            {lista.observaciones}
                        </p>
                    </div>
                )}
                <div className="rounded-3xloverflow-hidden">
                    <div className="space-y-5 mt-6">
                    <div className="p-6 border-b bg-white rounded-2xl mb-1 border border-slate-200">
                        <h2 className="text-xl font-bold text-gray-800">
                            Productos de la lista
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">
                            {totalProductos} productos registrados
                        </p>
                        <div className="mt-3">
                            <div className="flex justify-between text-sm text-gray-600 mb-2">
                                <span>Progreso del surtido</span>
                                <span>{porcentaje}%</span>
                            </div>
                            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-600 transition-all duration-500"
                                    style={{ width: `${porcentaje}%` }}
                                >
                                </div>
                            </div>
                        </div>
                    </div>
                    </div>
                    <div className="space-y-4">

                        {lista.detalle_lista.map((item) => {
                            const estado =
                                item.cantidad_surtida === 0
                                    ? "Sin Surtir" 
                                    : item.cantidad_surtida >= item.cantidad
                                        ? "Completo" 
                                        : "Parcial";

                            const colorEstado =
                                estado === "Completo"
                                    ? "bg-green-100 text-green-700"
                                    : estado === "Parcial"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-red-100 text-red-700"
                            const colorBarra =
                                estado === "Completo"
                                    ? "bg-green-500"
                                    : estado === "Parcial"
                                        ? "bg-yellow-500"
                                        : "bg-red-500";

                            return (
                                
                                <div
                                    key={item.id}
                                    className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-200 hover:shadow-xl hover:-translate-y-1 transition duration-300"
                                >
                                    
                                    <div className="flex justify-between items-start gap-4">
                                        <div className="flex-1">
                                            <h3 className="sm:text-xl font-semibold text-gray-800">
                                                {item.producto.nombre}
                                            </h3>
                                            {item.editado && item.ultima_modificacion !== item.created_at && (
                                                <span className="text-[11px] bg-orange-100 text-orange-700 px-2 py-1 rounded-full">
                                                    Editado
                                                </span>
                                            )}
                                            <p className="text-sm text-gray-500 mt-1">
                                                Unidad: {item.producto.unidad_stock}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colorEstado}`}>
                                            {estado}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                            <p className="text-xs text-gray-500">
                                                Solicitado
                                            </p>
                                            <p className="font-bold text-lg">
                                                {item.cantidad}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                            <p className="text-xs text-gray-500">
                                                Surtido
                                            </p>
                                            <p className="font-bold text-lg text-blue-600">
                                                {item.cantidad_surtida}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                            <p className="text-xs text-gray-500">
                                                Pendiente
                                            </p>
                                            <p className="font-bold text-lg text-red-600">
                                                {Math.max(
                                                    item.cantidad - item.cantidad_surtida,
                                                    0
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                                            <span>Avance</span>
                                            <span>
                                                {Math.round((item.cantidad_surtida / item.cantidad) * 100) || 0}%
                                            </span>
                                        </div>
                                        <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full duration-700 ${colorBarra} transition-all`}
                                                style={{width: `${Math.min((item.cantidad_surtida / item.cantidad) * 100, 100)}%`}}  
                                            />
                                        </div>
                                    </div>
                                    <div className="grid sm:grid-cols-3 gap-4 text-sm">
                                        <div className="flex items-center gap-2">
                                            <User size={18} className="text-slate-400"/>
                                            <div>
                                                <p className="text-gray-500">
                                                    Solicitó
                                                </p>
                                                <p className="font-semibold">
                                                    {item.creado?.nombre ?? "-"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Pencil size={18} className="text-slate-400"/>
                                            <div>
                                                <p className="text-gray-500">
                                                    Última edición
                                                </p>
                                                <p className="font-semibold">
                                                    {item.editado?.nombre ?? "-"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <PackageCheck size={18} className="text-slate-400"/>
                                            <div>
                                                <p className="text-slate-400">
                                                    Surtió
                                                </p>
                                                <p className="font-semibold">
                                                    {item.surtido?.nombre ?? "-"}
                                                </p>
                                                </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 border-t pt-4">
                                        <Clock3 size={16} className="text-gray-400"/>
                                        <div>
                                            <p className="text-gray-500 text-xs">
                                                Ultima modificación
                                            </p>
                                            <p className="font-medium text-xs">
                                                {new Date(item.ultima_modificacion).toLocaleString("es-MX")}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                                {tiempoRelativo(item.ultima_modificacion)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                    
                </div>
            </div>
        </div>
    );
}