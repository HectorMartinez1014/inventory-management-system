import type { Producto, PrecioProveedor } from "../types";
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";

type Props = {
    producto: Producto;
    onClose: () => void;
    onUpdated: () => void;
}

export default function ModalDetalleProducto({ producto, onClose, onUpdated}: Props) {
    const [precios, setPrecios] = useState<PrecioProveedor[]>([]);
    const [editando, setEditando] = useState(false);
    const [loading, setLoading] = useState(false);  
    const [errorMsg, setErrorMsg] = useState("");
    
    
    const mapProductoToForm = (producto: Producto) => ({
        nombre: producto.nombre,
        codigo_barras: producto.codigo_barras,
        piezas: producto.piezas,
        usa_impuesto: producto.usa_impuesto ?? producto.impuesto !== null,
        impuesto: producto.impuesto,
        precio_venta: producto.precio_venta,
        precio_mayoreo: producto.precio_mayoreo,
    });

    const [form, setForm] = useState(() => mapProductoToForm(producto));
    
    const [codigoDebounce, setCodigoDebounce] = useState(form.codigo_barras);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setErrorMsg("");
        setForm({
            ...form,
            [name]: name === "piezas" || name.includes("precio")
                ? Number(value)
                : value,
        });
    };

    const verificarCodigo = async() => {
        const { data } = await supabase
            .from("productos")
            .select("id")
            .eq("codigo_barras", form.codigo_barras)
            .neq("id", producto.id)
            .maybeSingle();
        if (data) {
            setErrorMsg("Este código de barras ya esta en otro producto")
            return false;
        } else {
            setErrorMsg("");
            return true;
        }
    };

    const handleUpdate = async () => {
        if (errorMsg) {
            toast.error("Corrige el código antes de guardar");
            setLoading(false);
            return;
        }
        setLoading(true);

        const esValido = await verificarCodigo();

        if (!esValido) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from("productos")
            .update({
                ...form,
                usa_impuesto: form.usa_impuesto,
                piezas: Number(form.piezas),
                precio_venta: Number(form.precio_venta),
                precio_mayoreo: Number(form.precio_mayoreo),
            })
            .eq("id", producto.id)
            .select()
            .single();
        if (!error && data) {
            setEditando(false);

            toast.success("Producto actualizado correctamente");
            await onUpdated();
        } else {
            toast.error("Error al actualizar");
            console.log(error);
        }
        setLoading(false);
    };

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
    
    useEffect(() => {
        const timeout = setTimeout(() => {
            setCodigoDebounce(form.codigo_barras);
        }, 500);

        return () => clearTimeout(timeout);
    }, [form.codigo_barras]);

    useEffect(() => {
        const validar = async () => {
            if (!codigoDebounce) return;

            const { data, } = await supabase
                .from("productos")
                .select("id")
                .eq("codigo_barras", codigoDebounce)
                .neq("id", producto.id)
                .maybeSingle();

            if (data) {
                setErrorMsg("Este código ya existe");
            } else {
                setErrorMsg("");
            }
        };

        validar();
    }, [codigoDebounce, producto.id]);

    if (!producto) return null;
    
    return(
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white overflow-hidden rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
                <div className="bg-linear-to-r from-blue-600 to-blue-500 px-6 py-4 text-white flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold">Producto</h2>
                        <p className="text-white/80">{producto.nombre}</p>
                    </div>
                    <button className="cursor-pointer text-white text-x1 hover:opacity-70" onClick={onClose}><X size={20}/></button>
                </div>
                <div>
                    {errorMsg && (
                        <div className="bg-red-100 text-red-700 p-3 rounded mb-2">
                            {errorMsg}
                        </div>
                    )}
                </div>
                <div className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Código</p>
                            {editando ? (
                                <input  
                                    name="codigo_barras"
                                    value={form.codigo_barras}
                                    onChange={handleChange}
                                    className={`w-full border rounded-lg px-3 py-2 outline-none ${
                                        errorMsg 
                                            ? "border-red-500 focus:ring-2 focus:ring-red-500"
                                            : "border-gray-300 focus:ring-2 focus:ring-blue-500"
                                    }`}
                                />
                            ) : (
                                <p className="font-semibold">{producto.codigo_barras}</p>
                            )} 
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Nombre</p>
                            {editando ? (
                                <input 
                                    name="nombre"
                                    value={form.nombre}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            ) : (
                                <p className="font-semibold">{producto.nombre}</p>
                            )}
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-gray-900">Piezas</p>
                            {editando ? (
                                <input 
                                    type="number"
                                    min={0}
                                    name="piezas"
                                    value={form.piezas}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            ) : (
                                <p className="font-semibold">{producto.piezas}</p>
                            )}
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg">
                            <p className="text-gray-900 mb-2 text-center">Impuesto</p>
                            {editando ? (
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2 text-sm">
                                        <input 
                                            type="checkbox" 
                                            checked={form.usa_impuesto}
                                            onChange={(e) => 
                                                setForm({
                                                    ...form,
                                                    usa_impuesto: e.target.checked,
                                                    impuesto: e.target.checked ? "IVA" : null
                                                })
                                            }
                                        />
                                        Usa Impuesto
                                    </label>
                                    {form.usa_impuesto && (
                                    <select name="impuesto"
                                        value={form.impuesto ?? "IVA"}
                                        onChange={(e) => 
                                            setForm({ ...form, impuesto: e.target.value })
                                        }
                                        className="w-full border border-gray-300 rounded-lg px-2 py-1 focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="IVA">IVA</option>
                                        <option value="ISR">ISR</option>
                                    </select>
                                    )}
                                </div>
                            ) : ( 
                                <div className="flex justify-center">
                                    {producto.impuesto ? (
                                        <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                                            {producto.impuesto}
                                        </span>
                                    ) : (
                                        <span className="px-3 py-1 rounded-full bg-gray-200 text-gray-600 text-xs font-semibold">
                                            Sin impuesto
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1 bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                            <p className="font-semibold text-green-600">Precio Venta:</p>
                            {editando ? (
                                <input 
                                    type="number"
                                    min={0}
                                    name="precio_venta"
                                    value={form.precio_venta}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 outline-none"
                                />
                            ) : (
                                <p className="text-xl font-bold text-green-700">${producto.precio_venta}</p>
                            )}
                        </div>

                        <div className="flex-1 bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                            <p className="font-semibold text-blue-600">Precio Mayoreo:</p>
                            {editando ? (
                                <input
                                    type="number"
                                    min={0}
                                    name="precio_mayoreo"
                                    value={form.precio_mayoreo}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            ) : (
                                <p className="text-xl font-bold text-blue-700">${producto.precio_mayoreo}</p>
                            )}
                        </div>
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-700 mb-2">Precios de Proveedores</h3>
                        <div className={`space-y-2 max-h-40 overflow-y-auto ${editando ? "opacity-50" : ""}`}>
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
                        {editando && (
                            <button
                                onClick={() => {
                                    setEditando(false);
                                    setForm({
                                        nombre: producto.nombre,
                                        codigo_barras: producto.codigo_barras,
                                        piezas: producto.piezas,
                                        impuesto: producto.impuesto,
                                        usa_impuesto: producto.usa_impuesto ?? producto.impuesto !== null,
                                        precio_venta: producto.precio_venta,
                                        precio_mayoreo: producto.precio_mayoreo,
                                    });
                                }}
                                className="bg-red-600 text-white cursor-pointer hover:bg-red-700 flex-1 border rounded-lg py-2"
                            >
                                Cancelar
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className=" cursor-pointer flex-1 border border-gray-300 rounded-lg py-2 hover:bg-gray-100 transition" 
                        >
                            Cerrar
                        </button>
                        <button 
                            disabled={loading}
                            onClick={() => {
                                if (editando) {
                                    handleUpdate();
                                } else {
                                    setForm({
                                    nombre: producto.nombre,
                                    codigo_barras: producto.codigo_barras,
                                    piezas: producto.piezas,
                                    impuesto: producto.impuesto,
                                    usa_impuesto: producto.usa_impuesto ?? producto.impuesto !== null,
                                    precio_venta: producto.precio_venta,
                                    precio_mayoreo: producto.precio_mayoreo,
                                    });
                                    setEditando(true);
                                }
                            }}
                            className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 transition cursor-pointer">
                            {loading ? "Guardando..." : editando ? "Guardar" : "Editar"}
                        </button>
                </div>
            </div>

        </div>
    );
}