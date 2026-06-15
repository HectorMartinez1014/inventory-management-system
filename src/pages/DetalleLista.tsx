import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase";
import type { Producto, Lista } from "../types";

export default function DetalleLista() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [lista, setLista] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const cargarLista = async () => {
        setLoading(true);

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
                        codigo_barras
                    )
                )    
            `)
            .eq ("id", id)
            .single();
        if (error) {
            console.error(error);
        } else {
            setLista(data)
        }
        setLoading(false);
    };

    useEffect(() => {
        void cargarLista();
    }, [id]);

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

    const pendiente = lista.estado === "pendiente";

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
                                Lista #{lista.id}
                            </h1>
                            <p className="text-gray-500 mt-1">
                                {lista.sucursal?.nombre}
                            </p>
                            <p className="text-sm text-gray-400 mt-1">
                                {lista.fecha}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <span className={`px-4 py-2 rounded-full font-semibold ${
                                pendiente
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-green-100 text-green-700" 
                            }`}>
                                {pendiente ? "Pendiente" : "Surtida"}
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
                {pendiente && (
                    <div className="flex justify-end">
                        <button className="px-5 py-3 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 transition font-semibold shadow-lg cursor-pointer">
                            + Agregar producto
                        </button>
                    </div>
                )}
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-gray-800">
                        Productos solicitados
                    </h2>
                    {lista.detalle_lista?.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center">
                            <p className="text-gray-500">
                                La lista no tiene productos
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {lista.detalle_lista.map((item: Producto) => (
                                <div 
                                    key={item.id}
                                    className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition"
                                >
                                    <h3 className="font-bold text-lg text-gray-800">
                                        {item.nombre}
                                    </h3>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Código: {item.codigo_barras}
                                    </p>
                                    <div className="mt-4">
                                        <span className="text-sm text-gray-500">
                                            Cantidad Solicitada
                                        </span>
                                        <h4 className="text-3xl font-bold text-blue-600 mt-1">
                                            {item.cantidad}
                                        </h4>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                {pendiente && (
                    <div className="sticky bottom-4">
                        <button className="w-full  bg-green-700 hover:bg-green-700 text-white py-4 rounded-3xl font-bold text-lg shadow-xl transition cursor-pointer">
                            Confirmar lista
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}