import type { Producto, PrecioProveedor } from "../types";
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";

type Props = {
    producto: Producto;
    onClose: () => void;
}

export default function ModalDetalleProducto({ producto, onClose }: Props) {
    const [precios, setPrecios] = useState<PrecioProveedor[]>([]);
    
    useEffect(() => {
        const fetchPrecios = async () => {
            const { data, error } = await supabase
                .from("precios_proveedores_productos")
                .select("*")
                .eq("producto_id", producto.id)
                .order("precio", {ascending: true});
            if (!error && data) {
                setPrecios(data);
            }
        };
        fetchPrecios();
    }, [producto.id]);

    if (!producto) return null;
    
    return(
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 ">
            <div className="bg-white overflow-hidden rounded-2x1 shadow-2xl w-full max-w-md">
                <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-4 text-white flex justify-between items-center">
                    <div>
                        <h2 className="text-lg font-semibold">Producto</h2>
                        <p className=" opacity-80">{producto.nombre}</p>
                    </div>
                    <button className="cursor-pointer text-white text-x1 hover:opacity-70" onClick={onClose}>X</button>
                </div>
                <div className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Código</p>
                            <p className="font-semibold">{producto.codigo_barras}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Nombre</p>
                            <p className="font-semibold">{producto.nombre}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Piezas</p>
                            <p className="font-semibold">{producto.piezas}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Impuesto</p>
                            <p className="font-semibold">{producto.impuesto}</p>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1 bg-green-50 border border-green-200 rounded-x1 p-4 text-center">
                            <p className="font-semibold text-green-600">Precio Venta:</p>
                            <p className="text-xl font-bold text-green-700">${producto.precio_venta}</p>
                        </div>

                        <div className="flex-1 bg-blue-50 border-blue-200 rounded-x1 p-4 text-center">
                            <p className="font-semibold text-blue-600">Precio Mayorero:</p>
                            <p className="text-xl font-bold text-blue-700">${producto.precio_mayoreo}</p>
                        </div>
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-700 mb-2">Precios de Proveedores</h3>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                            {precios.length === 0 ? (
                                <p className="text-xs text-gray-400">
                                    No hay precios registrados
                                </p>
                            ) : (
                                precios.map((p, i) => {
                                    const masBarato = i ===0;
                                    
                                    return (
                                        <div key={i}
                                        className={`flex justify-between p-2 rounded-md ${
                                            masBarato ? "bg-green-100" : "bg-gray-50"
                                        }`}
                                        >
                                            <span>{p.proveedor}</span>
                                            <span className="font-semibold">${p.precio}</span>
                                        </div>
                                    );
                                })
                            )}

                        </div>
                    </div>
                </div>
                <div className="flex gap-3 p-4 border-t bg-gray-50">
                        <button
                            onClick={onClose}
                            className=" cursor-pointer flex-1 border border-gray-300 rounded-lg py-2 hover:bg-gray-100 transition" 
                        >
                            Cerrar
                        </button>
                        <button className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 transition cursor-pointer">
                            Editar
                        </button>
                </div>
            </div>

        </div>
    );
}