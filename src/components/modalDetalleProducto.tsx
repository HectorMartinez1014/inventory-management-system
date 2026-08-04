import type { Producto, PrecioProveedor } from "../types";
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, X } from "lucide-react";
import type { ProductoBase } from "../types";
import Autocomplete from "./AutoComplete";
import ModalNuevoProductoBase from "./modalNuevoProductoBase";

type Props = {
    producto: Producto;
    onClose: () => void;
    onUpdated: () => void;
}

export default function ModalDetalleProducto({ producto, onClose, onUpdated }: Props) {
    const [precios, setPrecios] = useState<PrecioProveedor[]>([]);
    const [editando, setEditando] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [productoBase, setProductoBase] = useState<ProductoBase[]>([]);
    const [productoBaseSeleccionado, setProductoBaseSeleccionado] = useState<ProductoBase | null>(null);
    const [modalProductoBase, setModalProductoBase] = useState(false);


    const mapProductoToForm = (producto: Producto) => ({
        nombre: producto.nombre,
        codigo_barras: producto.codigo_barras,
        unidad_stock: producto.unidad_stock,
        unidad_compra: producto.unidad_compra,
        factor_compra: producto.factor_compra,
        requiere_peso: producto.requiere_peso,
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
            [name]:
                ["precio_venta", "precio_mayoreo", "factor_compra"].includes(name)
                    ? Number(value)
                    : value,
        });
    };

    const verificarCodigo = async () => {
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
                producto_base_id: productoBaseSeleccionado?.id ?? null,
                usa_impuesto: form.usa_impuesto,
                unidad_stock: form.unidad_stock,
                unidad_compra: form.unidad_compra,
                factor_compra: form.factor_compra,
                requiere_peso: form.requiere_peso,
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
                .order("precio", { ascending: true });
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

    useEffect (() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, []);

    useEffect(() => {
        const cargarProductoBase = async () => {
            const { data } = await supabase
                .from("productos_base")
                .select("*")
                .order("nombre")
            if (data) {
                setProductoBase(data);
                        console.log(data)
            }
        };
        cargarProductoBase();
    }, []);

    useEffect(() => {
        if (!producto || productoBase.length === 0) return;
        setProductoBaseSeleccionado(
            productoBase.find(
                p => p.id === producto.producto_base_id
            ) ?? null
        );
    }, [producto, productoBase])

    if (!producto) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white overflow-hidden rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
                {editando && (
                <div className="bg-yellow-50 border-b border-yellow-300 p-3 text-sm text-yellow-800">
                    Estás editando este producto.
                </div>
                )}
                <div className="bg-linear-to-r from-blue-600 to-blue-500 px-6 py-4 text-white flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold">{producto.nombre}</h2>
                        <p className="text-white/80">{producto.codigo_barras}</p>
                    </div>
                    <button className="cursor-pointer text-white text-x1 hover:opacity-70" onClick={() => {
                        if (!modalProductoBase) {
                            onClose();
                        }
                    }}><X size={20} /></button>
                </div>
                <div>
                    {errorMsg && (
                        <div className="bg-red-100 text-red-700 p-3 rounded mb-2">
                            {errorMsg}
                        </div>
                    )}
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    <div>
                        <div className="border-b pb-2 mb-4">
                            <h3 className="text-lg font-semibold text-gray-800">
                                Información general
                            </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 rounded-lg text-center">
                                <p className="text-gray-900">Código</p>
                                {editando ? (
                                    <input
                                        name="codigo_barras"
                                        value={form.codigo_barras}
                                        onChange={handleChange}
                                        className={`w-full border rounded-lg px-3 h-11 outline-none ${errorMsg
                                                ? "border-red-500 focus:ring-2 focus:ring-red-500"
                                                : "border-gray-300 focus:ring-2 focus:ring-blue-500"
                                            }`}
                                    />
                                ) : (
                                    <p className="font-semibold">{producto.codigo_barras}</p>
                                )}
                            </div>
                            <div className="p-3 rounded-lg text-center">
                                <p className="text-gray-900">Nombre</p>
                                {editando ? (
                                    <input
                                        name="nombre"
                                        value={form.nombre}
                                        onChange={handleChange}
                                        className="w-full border border-gray-300 rounded-lg px-3 h-11 focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                ) : (
                                    <p className="font-semibold">{producto.nombre}</p>
                                )}
                            </div>
                            <div className="p-3 rounded-lg col-span-2">
                                <p className="text-gray-900 mb-2">
                                    Producto base
                                </p>
                                {editando ? (
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <Autocomplete
                                            items={productoBase}
                                            value={productoBaseSeleccionado}
                                            onChange={setProductoBaseSeleccionado}
                                            getLabel={(p) => p.nombre}
                                            placeholder="Buscar producto base..."
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setModalProductoBase(true)}
                                        className="h-11 w-11 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center cursor-pointer"
                                    >
                                        <Plus />
                                    </button>
                                </div>
                                    
                                ) : (
                                    <p className="font-semibold">
                                        {productoBaseSeleccionado?.nombre ?? "Sin producto base"}
                                    </p>
                                )}
                            </div>
                            <div className="p-3 rounded-lg text-center">
                                <p className="text-gray-900">Unidad stock</p>
                                {editando ? (
                                    <select
                                        value={form.unidad_stock}
                                        onChange={(e) => setForm({ ...form, unidad_stock: e.target.value as Producto["unidad_stock"], requiere_peso: e.target.value === "rollo" ? form.requiere_peso : false })}
                                        className="w-full border rounded-lg px-3 h-11"
                                    >
                                        <option value="pieza">Pieza</option>
                                        <option value="rollo">Rollo</option>
                                        <option value="kg">Kg</option>
                                        <option value="caja">Caja</option>
                                        <option value="bulto">Bulto</option>
                                    </select>

                                ) : (
                                    <p className="font-semibold">{producto.unidad_stock}</p>
                                )}
                            </div>
                            <div className="p-3 rounded-lg text-center">
                                <p className="text-gray-900">Unidad compra</p>
                                {editando ? (
                                    <select
                                        value={form.unidad_compra ?? ""}
                                        onChange={(e) => setForm({ ...form, unidad_compra: e.target.value as Producto["unidad_compra"] })}
                                        className="w-full border rounded-lg px-3 h-11"
                                    >
                                        <option value="pieza">Pieza</option>
                                        <option value="caja">Caja</option>
                                        <option value="bulto">Bulto</option>
                                        <option value="kg">Kg</option>
                                    </select>

                                ) : (
                                    <p className="font-semibold">{producto.unidad_compra}</p>
                                )}
                            </div>
                        </div>
                    </div>
                    <div>
                        <div className="border-b pb-2 mb-4">
                            <h3 className="text-lg font-semibold text-gray-800">
                                Configuración
                            </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 rounded-lg text-center">
                                <p className="text-gray-900">
                                    Factor Compra
                                </p>
                                {editando ? (
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={form.factor_compra}
                                        onChange={(e) => setForm({ ...form, factor_compra: Number(e.target.value) })}
                                        className="w-full border rounded-lg px-3 h-11"
                                    />
                                ) : (
                                    <p className="font-semibold">
                                        {producto.factor_compra}
                                    </p>
                                )}
                            </div>
                            {form.unidad_stock === "rollo" && (
                                <div className="p-3 rounded-lg">
                                    <p className="text-gray-900 mb-2 text-center">
                                        Peso
                                    </p>
                                    {editando ? (
                                        <label className="flex items-center gap-2 text-sm bg-blue-50 border rounded-xl p-4">
                                            <input
                                                type="checkbox"
                                                checked={form.requiere_peso}
                                                onChange={(e) => setForm({ ...form, requiere_peso: e.target.checked })}
                                            />
                                            Solicitar peso al Comprar
                                        </label>
                                    ) : (
                                        <div className="text-center font-semibold">
                                            {form.requiere_peso ? "Si" : "No"}
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="p-3 rounded-lg col-span-2">
                                <p className="text-gray-900 mb-2 text-center">Impuesto</p>
                                {editando ? (
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-sm">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setForm({
                                                        ...form,
                                                        usa_impuesto: !form.usa_impuesto,
                                                        impuesto: !form.usa_impuesto ? "IVA" : null
                                                    })
                                                }
                                                className={`
                                                    relative
                                                    inline-flex
                                                    h-6
                                                    w-11
                                                    items-center
                                                    rounded-full
                                                    transition
                                                    ${
                                                        form.usa_impuesto
                                                            ? "bg-blue-600"
                                                            : "bg-gray-300"
                                                    }
                                                `}
                                            >
                                                <span
                                                    className={`
                                                        inline-block
                                                        h-4
                                                        w-4
                                                        transform
                                                        rounded-full
                                                        bg-white
                                                        transition
                                                        ${
                                                            form.usa_impuesto
                                                                ? "translate-x-6"
                                                                : "translate-x-1"
                                                        }
                                                    `}
                                                />
                                            </button>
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
                    </div>
                    <div>
                        <div className="border-b pb-2 mb-4">
                            <h3 className="text-lg font-semibold text-gray-800">
                                Precios
                            </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex-1 bg-green-50 border border-green-100  rounded-2xl p-4 text-center">
                                <p className="text-xs uppercase tracking-wide text-gray-500">Precio Venta:</p>
                                {editando ? (
                                    <input
                                        type="number"
                                        min={0}
                                        name="precio_venta"
                                        value={form.precio_venta}
                                        onChange={handleChange}
                                        className="w-full border border-gray-300 rounded-lg px-3 h-11 focus:ring-2 focus:ring-green-500 outline-none"
                                    />
                                ) : (
                                    <p className="text-2xl md:text-3xl font-bold">${producto.precio_venta}</p>
                                )}
                            </div>

                            <div className="flex-1 bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center">
                                <p className="text-xs uppercase tracking-wide text-gray-500">Precio Mayoreo:</p>
                                {editando ? (
                                    <input
                                        type="number"
                                        min={0}
                                        name="precio_mayoreo"
                                        value={form.precio_mayoreo}
                                        onChange={handleChange}
                                        className="w-full border border-gray-300 rounded-lg px-3 h-11 focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                ) : (
                                    <p className="text-2xl md:text-3xl font-bold">${producto.precio_mayoreo}</p>
                                )}
                            </div>
                        </div>
                    </div>
                    <div>
                        <div className="border-b pb-2 mb-4">
                            <h3 className="text-lg font-semibold text-gray-800">
                                Precios Proveedores
                            </h3>
                        </div>
                        <div className={`space-y-2 max-h-40 overflow-y-auto ${editando ? "opacity-50" : ""}`}>
                            {precios.length === 0 ? (
                                <p className="text-xs text-gray-400">
                                    No hay precios registrados
                                </p>
                            ) : (
                                precios.map((p, i) => {
                                    const masBarato = i === 0;

                                    return (
                                        <div key={i}
                                            className={`flex justify-between items-center rounded-xl px-4 py-3 ${masBarato ? "bg-green-100 border border-green-200" : "bg-gray-50 border border-gray-200"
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
                <div className="flex gap-3 p-4 border-t bg-white shadow-inner">
                    {editando && (
                        <button
                            onClick={() => {
                                setEditando(false);
                                setForm(mapProductoToForm(producto));
                                setProductoBaseSeleccionado(
                                    productoBase.find(
                                        p => p.id === producto.producto_base_id
                                    ) ?? null
                                );
                            }}
                            className="bg-red-600 text-white cursor-pointer hover:bg-red-700 flex-1 border rounded-xl h-11"
                        >
                            Descartar cambios
                        </button>
                    )}
                    {!editando && (
                    <button
                        onClick={() => {
                            if (!modalProductoBase) {
                                onClose();
                            }
                        }}
                        className=" cursor-pointer flex-1 border border-gray-300 rounded-lg h-11 hover:bg-gray-100 transition"
                    >
                        Cerrar
                    </button>
                    )}
                    <button
                        disabled={loading}
                        onClick={() => {
                            if (editando) {
                                handleUpdate();
                            } else {
                                setForm(mapProductoToForm(producto));
                                setProductoBaseSeleccionado(
                                    productoBase.find(
                                        p => p.id === producto.producto_base_id
                                    ) ?? null
                                );
                                setEditando(true);
                            }
                        }}
                        className="flex-1 bg-blue-600 text-white rounded-xl py-2 hover:bg-blue-700 transition cursor-pointer">
                        {loading ? "Guardando..." : editando ? "Guardar cambios" : "Editar"}
                    </button>
                </div>
            </div>
            {modalProductoBase && (
                <ModalNuevoProductoBase
                    onClose={() => setModalProductoBase(false)}
                    onCreated={async () => {
                        const { data } = await supabase
                            .from("producto_base")
                            .select("*")
                            .order("nombre");
                        if (data) {
                            setProductoBase(data);
                        }
                    }}
                />
            )}
        </div>
    );
}