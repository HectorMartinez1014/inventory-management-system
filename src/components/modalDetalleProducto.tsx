import type { Producto, PrecioProveedor, ProductoBase } from "../types";
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, X, Package, Ruler, Settings2, ReceiptText, Tags, Truck } from "lucide-react";
import Autocomplete from "./AutoComplete";
import ModalNuevoProductoBase from "./modalNuevoProductoBase";
import ModalConversion from "./modalConversion";
import ModalDecisionConversion from "./modalDecisionConversion";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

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
    const [modalConversion, setModalConversion] = useState(false);
    const [stockActual, setStockActual] = useState(0);
    const [stockConvertido, setStockConvertido] = useState(0);
    const [sobranteConversion, setSobranteConversion] = useState(0);
    const [convirtiendo, setConvirtiendo] = useState(false);
    const [unidadConvertida, setUnidadConvertida] = useState(false);
    const [unidadConversionPendiente, setUnidadConversionPendiente] =
        useState<Producto["unidad_stock"] | null>(null);

    const [factorConversionInput, setFactorConversionInput] = useState("");

    const [preparandoConversion, setPreparandoConversion] = useState(false);
    const [modalDecisionConversion, setModalDecisionConversion] = useState(false);

    useModalScroll(true);


    const mapProductoToForm = (producto: Producto) => ({
        nombre: producto.nombre,
        codigo_barras: producto.codigo_barras,
        unidad_stock: producto.unidad_stock,
        unidad_compra: producto.unidad_compra,
        factor_compra: producto.factor_compra ?? 1,
        requiere_peso: producto.requiere_peso ?? false,
        stock_minimo: producto.stock_minimo ?? 0,
        stock_objetivo: producto.stock_objetivo ?? 0,
        usa_impuesto: producto.usa_impuesto ?? producto.impuesto !== null,
        impuesto: producto.impuesto,
        precio_venta: producto.precio_venta ?? 0,
        precio_mayoreo: producto.precio_mayoreo ?? 0,
    });

    const [form, setForm] = useState(() => mapProductoToForm(producto));

    const [codigoDebounce, setCodigoDebounce] = useState(form.codigo_barras);

    const unidadCompraRequierePeso = form.unidad_compra === "kg" || form.unidad_compra === "bulto";

    const necesitaFactorCompra = form.unidad_compra !== form.unidad_stock;

    const cerrarModal = () => {
        if (
            loading ||
            convirtiendo ||
            preparandoConversion ||
            modalProductoBase ||
            modalDecisionConversion ||
            modalConversion
        ) {
            return;
        }

        onClose();
    };

    const obtenerUnidadesStockPermitidas = (
        unidadCompra: Producto["unidad_compra"]
    ): Producto["unidad_stock"][] => {
        switch (unidadCompra) {
            case "pieza":
                return ["pieza"];

            case "caja":
                return ["pieza", "rollo", "kg", "caja", "bulto"];

            case "bulto":
                return ["pieza", "rollo", "kg", "bulto"];

            case "kg":
                return ["pieza", "rollo", "kg", "caja", "bulto"];

            case "rollo":
                return ["pieza", "rollo", "kg", "caja", "bulto"];

            default:
                return ["pieza"];
        }
    };

    const unidadesStockPermitidas = obtenerUnidadesStockPermitidas(form.unidad_compra);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setErrorMsg("");
        setForm({
            ...form,
            [name]:
                ["precio_venta", "precio_mayoreo", "factor_compra", "stock_minimo", "stock_objetivo",].includes(name)
                    ? Number(value)
                    : value,
        });
    };

    const conversionAutomatica =
        (producto.unidad_stock === "pieza" ||
            producto.unidad_stock === "rollo") &&
        (unidadConversionPendiente === "caja" ||
            unidadConversionPendiente === "bulto") &&
        producto.unidad_compra === unidadConversionPendiente;

    const requiereFactorConversion = !conversionAutomatica;

    const verificarCodigo = async () => {
        if (!form.codigo_barras) {
            setErrorMsg("El codigo de barras es obligatorio");
            return false;
        }

        const { data } = await supabase
            .from("productos")
            .select("id")
            .eq("codigo_barras", form.codigo_barras)
            .neq("id", producto.id)
            .maybeSingle();
        if (data) {
            setErrorMsg("Este código de barras ya está en otro producto")
            return false;
        } else {
            setErrorMsg("");
            return true;
        }
    };

    
    const prepararConversion = async (
        nuevaUnidad: Producto["unidad_stock"]
    ) => {
        if (nuevaUnidad === producto.unidad_stock) {
            setForm((actual) => ({
                ...actual,
                unidad_stock: nuevaUnidad,
                factor_compra:
                    actual.unidad_compra === nuevaUnidad
                        ? 1
                        : actual.factor_compra,
            }));

            return;
        }

        setPreparandoConversion(true);

        try {
            const { data, error } = await supabase
                .from("stock_bodega")
                .select("stock_actual")
                .eq("id", producto.id)
                .single();

            if (error) {
                console.error("Error al obtener el stock:", error);
                toast.error("No se pudo obtener el stock actual");
                return;
            }

            const stock = Number(data.stock_actual ?? 0);

            setStockActual(stock);
            setStockConvertido(0);
            setSobranteConversion(0);
            setFactorConversionInput("");
            setUnidadConversionPendiente(nuevaUnidad);
            if (stock === 0) {
                setForm((actual) => ({
                    ...actual,
                    unidad_stock: nuevaUnidad,
                    factor_compra:
                        actual.unidad_compra === nuevaUnidad
                            ? 1
                            : actual.factor_compra,
                }));

                setUnidadConversionPendiente(null);
                return;
            }
            setModalDecisionConversion(true);
        } finally {
            setPreparandoConversion(false);
        }
    };

    
    const handleUpdate = async () => {
        if (loading) return;
        if (errorMsg) {
            toast.error("Corrige los errores antes de guardar");
            return;
        }

        if (!form.nombre.trim()) {
            toast.error("El nombre del producto es obligatorio");
            return;
        }

        if (form.stock_minimo < 0 || form.stock_objetivo < 0) {
            toast.error("El stock mínimo y objetivo no pueden ser negativos");
            return;
        }

        if (necesitaFactorCompra && (!form.factor_compra || form.factor_compra <= 0)) {
            toast.error("Debes indicar un factor de compra válido");
            return;
        }

        setLoading(true);

        try {

            const esValido = await verificarCodigo();

            if (!esValido) {
                return;
            }

            const datosActualizacion: Record<string, unknown> = {
                nombre: form.nombre.trim(),
                codigo_barras: form.codigo_barras,
                producto_base_id: productoBaseSeleccionado?.id ?? null,
                usa_impuesto: form.usa_impuesto,
                impuesto: form.usa_impuesto
                    ? form.impuesto
                    : null,
                precio_venta: Number(form.precio_venta),
                precio_mayoreo: Number(form.precio_mayoreo),
                stock_minimo: Number(form.stock_minimo),
                stock_objetivo: Number(form.stock_objetivo),
                requiere_peso: unidadCompraRequierePeso
                    ? form.requiere_peso
                    : false,
            };

            if (!unidadConvertida) {
                const unidadesIguales =
                    form.unidad_stock === form.unidad_compra;

                const factorCompra = unidadesIguales
                    ? 1
                    : Number(form.factor_compra);

                if (
                    !unidadesIguales &&
                    (!Number.isFinite(factorCompra) || factorCompra <= 0)
                ) {
                    toast.error(
                        "El factor de compra debe ser un número mayor que cero"
                    );
                    return;
                }

                datosActualizacion.unidad_stock = form.unidad_stock;
                datosActualizacion.unidad_compra = form.unidad_compra;
                datosActualizacion.factor_compra = factorCompra;
            }

            const { data, error } = await supabase
                .from("productos")
                .update(datosActualizacion)
                .eq("id", producto.id)
                .select()
                .single();
            if (error) {
                console.error("ERROR AL ACTUALIZAR PRODUCTO:", error);
                toast.error(error.message || "Error al actualizar");
                return;
            }
            if (data) {
                setEditando(false);
                setUnidadConvertida(false);
                toast.success("Producto actualizado correctamente");
                await onUpdated();
            }
        } catch (error) {
            console.error(error);
            toast.error("Ocurrio un error inesperado");
        } finally {
            setLoading(false);
        }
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

    useEffect(() => {
        const cargarProductoBase = async () => {
            const { data, error } = await supabase
                .from("productos_base")
                .select("*")
                .order("nombre")
            if (!error && data) {
                setProductoBase(data);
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

    useEffect(() => {
        if (!unidadCompraRequierePeso && form.requiere_peso) {
            setForm((actual) => ({
                ...actual,
                requiere_peso: false,
            }));
        }
    }, [unidadCompraRequierePeso, form.requiere_peso]);

    useModalEscape(true, cerrarModal);

    if (!producto) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-3 sm:p-4 z-50">
                <div className="bg-white overflow-hidden rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] sm:max-h-[94vh] flex flex-col">
                    {editando && (
                        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-sm text-amber-800 flex items-center gap-2">
                            <Settings2 size={16} />
                            <span>
                                Estás editando la configuración de este producto.
                            </span>
                        </div>
                    )}
                    <div className="bg-linear-to-r from-blue-600 to-blue-500 px-6 py-4 text-white flex justify-between items-center">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <div className="bg-white/15 p-2 rounded-xl">
                                    <Package size={21} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-lg sm:text-xl truncate font-bold">{producto.nombre}</h2>
                                    <p className="text-white/75 text-sm">{producto.codigo_barras}</p>
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="text-white/90 hover:text-white hover:bg-white/10 p-2 rounded-lg transition cursor-pointer shrink-0" onClick={cerrarModal}><X size={21} />
                        </button>
                    </div>
                    {errorMsg && (
                        <div className="mx-5 mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                            {errorMsg}
                        </div>
                    )}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-7">
                        <section>
                            <div className="flex items-center gap-2 border-b  pb-2 mb-4">
                                <Package size={18} className="text-blue-600" />
                                <h3 className="font-semibold text-gray-800">
                                    Información general
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Código de barras</label>
                                    {editando ? (
                                        <input
                                            name="codigo_barras"
                                            value={form.codigo_barras}
                                            onChange={handleChange}
                                            className={`w-full border rounded-lg px-3 h-11 outline-none transition ${errorMsg
                                                ? "border-red-400 focus:ring-2 focus:ring-red-200"
                                                : "border-gray-300 focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                                                }`}
                                        />
                                    ) : (
                                        <div className="h-11 flex items-center px-3 rounded-xl bg-gray-50 border border-gray-200 font-semibold">{producto.codigo_barras}</div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre</label>
                                    {editando ? (
                                        <input
                                            name="nombre"
                                            value={form.nombre}
                                            onChange={handleChange}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none"
                                        />
                                    ) : (
                                        <div className="h-11 flex items-center px-3 rounded-xl bg-gray-50 border border-gray-200 font-semibold">{producto.nombre}</div>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Producto base
                                    </label>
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
                                                onClick={cerrarModal}
                                                className="h-11 w-11 shrink-0 rounded-xl bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center cursor-pointer transition"
                                            >
                                                <Plus size={20} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="h-11 flex items-center px-3 rounded-xl bg-gray-50 border border-gray-200 font-semibold">
                                            {productoBaseSeleccionado?.nombre ?? "Sin producto base"}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <Package size={18} className="text-blue-600" />
                                <div>
                                    <h3 className="font-semibold text-gray-800">
                                        Inventario
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        Define cuándo restablecer y hasta dónde llegar.
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Stock mínimo</label>
                                    {editando ? (
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            name="stock_minimo"
                                            value={form.stock_minimo}
                                            onChange={handleChange}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-amber-200 focus:border-amber-500 outline-none"
                                        />

                                    ) : (
                                        <p className="text-2xl font-bold text-gray-800">
                                            {producto.stock_minimo}
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-500 mt-1">
                                        Nivel donde debe considerarse restablecer.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Stock objetivo</label>
                                    {editando ? (
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            name="stock_objetivo"
                                            value={form.stock_objetivo}
                                            onChange={handleChange}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:blue-amber-200 focus:border-blue-500 outline-none"

                                        />
                                    ) : (
                                        <p className="text-2xl font-bold text-gray-800">
                                            {producto.stock_objetivo}
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-500 mt-1">
                                        Cantidad deseada después de restablecer.
                                    </p>
                                </div>
                            </div>
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <Ruler size={18} className="text-blue-600" />
                                <div>
                                    <h3 className="font-semibold text-gray-800">
                                        Unidades
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        Define como se controla el stock y cómo se compra.
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-gray-700 block text-sm font-medium mb-1.5">Unidad de stock</label>
                                    {editando ? (
                                        <select
                                            disabled={preparandoConversion}
                                            value={form.unidad_stock}
                                            onChange={(e) => prepararConversion(e.target.value as Producto["unidad_stock"])}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none cursor-pointer"
                                        >

                                            {unidadesStockPermitidas.map((unidad) => (
                                                <option key={unidad} value={unidad}>
                                                    {unidad === "pieza" && "Pieza"}
                                                    {unidad === "rollo" && "Rollo"}
                                                    {unidad === "kg" && "Kg"}
                                                    {unidad === "caja" && "Caja"}
                                                    {unidad === "bulto" && "Bulto"}
                                                </option>
                                            ))}
                                        </select>

                                    ) : (
                                        <div className="h-11 flex items-center px-3 rounded-xl bg-gray-50 border border-gray-200 font-semibold capitalize">{producto.unidad_stock}</div>
                                    )}
                                </div>
                                <div>
                                    <p className="text-gray-700 block text-sm font-medium mb-1.5">Unidad compra</p>
                                    {editando ? (
                                        <select
                                    
                                            value={form.unidad_compra ?? ""}
                                            onChange={(e) => {
                                                const nuevaUnidad =
                                                    e.target.value as Producto["unidad_compra"];

                                                const unidadesPermitidas =
                                                    obtenerUnidadesStockPermitidas(nuevaUnidad);

                                                if (!unidadesPermitidas.includes(form.unidad_stock)) {
                                                    toast.error(
                                                        `Primero cambia la unidad de stock de ${form.unidad_stock} a una unidad compatible con ${nuevaUnidad}`
                                                    );
                                                    return;
                                                }

                                                setForm((actual) => ({
                                                    ...actual,
                                                    unidad_compra: nuevaUnidad,
                                                    factor_compra:
                                                        nuevaUnidad === actual.unidad_stock
                                                            ? 1
                                                            : actual.factor_compra,
                                                }));
                                            }}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none cursor-pointer"
                                        >
                                            <option value="pieza">Pieza</option>
                                            <option value="caja">Caja</option>
                                            <option value="bulto">Bulto</option>
                                            <option value="kg">Kg</option>
                                            <option value="rollo">Rollo</option>
                                        </select>
                                        
                                    ) : (
                                        <div className="h-11 flex items-center px-3 rounded-xl bg-gray-50 border border-gray-200 font-semibold capitalize">{producto.unidad_compra ?? "-"}</div>
                                    )}
                                </div>
                                {preparandoConversion && (
                                    <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
                                        Calculando conversión...
                                    </p>
                                )}
                            </div>
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <Settings2 size={18} className="text-blue-600" />
                                <div>
                                    <h3 className="font-semibold text-gray-800">
                                        Configuración de compra
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        Estas opciones se utilizan al registrar compras.
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                {necesitaFactorCompra && (
                                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Factor compra</label>
                                        {editando ? (
                                            <input
                                                type="number"
                                                min={0.01}
                                                step="0.01"
                                                value={form.factor_compra}
                                                onChange={(e) => setForm({ ...form, factor_compra: Number(e.target.value), })}
                                                className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none"
                                            />
                                        ) : (
                                            <p className="text-xl font-bold text-gray-800">
                                                {producto.factor_compra}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-600 mt-2">
                                            1{" "}
                                            {form.unidad_compra}{" "}equivale a{" "}{form.factor_compra}{" "}{form.unidad_stock}{form.factor_compra !== 1 ? "s" : ""}.
                                        </p>
                                    </div>
                                )}
                                {unidadCompraRequierePeso && (
                                    <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4">
                                        <p className="text-sm font-medium text-gray-700 mb-2">
                                            Control de peso
                                        </p>
                                        {editando ? (
                                            <label className="flex items-center justify-between gap-4 bg-white border border-purple-100 rounded-xl p-4 cursor-pointer">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-800">
                                                        Solicitar peso al comprar
                                                    </p>
                                                    <p className="text-xs text-gray-500 mt-0.5">
                                                        Útil cuando la compra se registra por Kg o bulto.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setForm({
                                                            ...form,
                                                            requiere_peso:
                                                                !form.requiere_peso,
                                                        })
                                                    }
                                                    className={`relative cursor-pointer inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${form.requiere_peso
                                                            ? "bg-blue-600"
                                                            : "bg-gray-300"
                                                        }`}
                                                >
                                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${form.requiere_peso
                                                            ? "translate-x-6"
                                                            : "translate-x-1"
                                                        }`} />
                                                </button>
                                            </label>
                                        ) : (
                                            <div className="flex justify-between items-center bg-white border border-purple-100 rounded-xl p-4">
                                                <span className="text-sm text-gray-600">
                                                    Solicitar peso al comprar
                                                </span>
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${form.requiere_peso
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-gray-100 text-gray-600"
                                                    }`}>
                                                    {form.requiere_peso ? "Si" : "No"}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                                {!necesitaFactorCompra &&
                                    !unidadCompraRequierePeso && (
                                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                                            No hay configuraciones adicionales de compra para estas unidades.
                                        </div>
                                    )
                                }

                            </div>
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <Tags size={18} className="text-blue-600" />
                                <h3 className="font-semibold text-gray-800">
                                    Precios de venta
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-green-50 border border-green-100 rounded-2xl p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">Precio Venta:</p>
                                    {editando ? (
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            name="precio_venta"
                                            value={form.precio_venta}
                                            onChange={handleChange}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-green-200 focus:border-green-500 outline-none"
                                        />
                                    ) : (
                                        <p className="text-2xl text-gray-800 font-bold">${Number(producto.precio_venta ?? 0).toFixed(2)}</p>
                                    )}
                                </div>
                                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">Precio Mayoreo:</p>
                                    {editando ? (
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            name="precio_mayoreo"
                                            value={form.precio_mayoreo}
                                            onChange={handleChange}
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none"
                                        />
                                    ) : (
                                        <p className="text-2xl text-gray-800 font-bold">${Number(producto.precio_mayoreo ?? 0).toFixed(2)}</p>
                                    )}
                                </div>
                            </div>
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <ReceiptText size={18} className="text-blue-600" />
                                <h3 className="font-semibold text-gray-800">
                                    Impuestos
                                </h3>
                            </div>
                            {editando ? (
                                <div className="space-y-3">
                                    <label className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl p-4">
                                        <div>
                                            <p className="text-sm font-medium text-gray-800">
                                                Aplicar impuesto
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                Determina si el producto utiliza un impuesto.
                                            </p>
                                        </div>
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
                                                        ${form.usa_impuesto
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
                                                            ${form.usa_impuesto
                                                        ? "translate-x-6"
                                                        : "translate-x-1"
                                                    }
                                                        `}
                                            />
                                        </button>
                                    </label>
                                    {form.usa_impuesto && (
                                        <select name="impuesto"
                                            value={form.impuesto ?? "IVA"}
                                            onChange={(e) =>
                                                setForm({ ...form, impuesto: e.target.value })
                                            }
                                            className="w-full border border-gray-300 rounded-xl px-3 h-11 focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none"
                                        >
                                            <option value="IVA">IVA</option>
                                            <option value="ISR">ISR</option>
                                        </select>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    {producto.impuesto ? (
                                        <span className="inline-flex px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                                            {producto.impuesto}
                                        </span>
                                    ) : (
                                        <span className="inline-flex px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                                            Sin impuesto
                                        </span>
                                    )}
                                </div>
                            )}
                        </section>
                        <section>
                            <div className="flex items-center gap-2 border-b pb-2 mb-4">
                                <Truck size={18} className="text-blue-600"/>
                            
                                <div>
                                    <h3 className="font-semibold text-gray-800">
                                        Proveedores
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        Consulta los precios registrados
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-2">
                                {precios.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-gray-300 p-5 text-center">
                                        <Truck size={22} className="mx-auto text-gray-400 mb-2"/>
                                        <p className="text-sm text-gray-500">
                                            No hay precios de proveedores registrados.
                                        </p>
                                    </div>
                                    
                                ) : (
                                    precios.map((p, i) => {
                                        const masBarato = i === 0;

                                        return (
                                            <div key={p.id}
                                                className={`flex justify-between items-center rounded-xl px-4 py-3 border ${masBarato ? "bg-green-50 border border-green-200" : "bg-gray-50 border border-gray-200"
                                                    }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-2 h-2 rounded-full ${
                                                        masBarato
                                                            ? "bg-green-500"
                                                            : "bg-gray-300"
                                                    }`}/>
                                                    <span>{p.proveedor}</span>
                                                    {masBarato && (
                                                        <span className="text-[10px] uppercase font-bold bg-green-100 text-green-700 px-2 py-1 rounded-full">
                                                            Más barato
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="font-bold text-gray-800">
                                                    ${Number(
                                                        p.precio
                                                    ).toFixed(2)}
                                                </span>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </section>
                    </div>
                    <div className="flex gap-3 p-4 border-t bg-white">
                        {editando && (
                            <button
                                type="button"
                                disabled={loading}
                                onClick={async () => {
                                    setEditando(false);

                                    const nuevoForm = mapProductoToForm(producto);

                                    setForm(nuevoForm);

                                    setProductoBaseSeleccionado(
                                        productoBase.find(
                                            (p) => p.id === producto.producto_base_id
                                        ) ?? null
                                    );

                                    setErrorMsg("");
                                    setUnidadConvertida(false);
                                }}
                                className="flex-1 bg-red-600 border border-red-600 text-white rounded-xl h-11 hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
                            >
                                {unidadConvertida ? "Cerrar edición" : "Descartar"}
                            </button>
                        )}
                        {!editando && (
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 border border-gray-300 rounded-xl h-11 hover:bg-gray-50 transition cursor-pointer"
                            >
                                Cerrar
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => {
                                if (editando) {
                                    handleUpdate();
                                } else {
                                    setForm(mapProductoToForm(producto));
                                    setProductoBaseSeleccionado(
                                        productoBase.find(
                                            (p) => p.id === producto.producto_base_id
                                        ) ?? null
                                    );
                                    setErrorMsg("");
                                    setEditando(true);
                                    setUnidadConvertida(false);
                                }
                            }}
                            className="flex-1 bg-blue-600 text-white rounded-xl h-11 hover:bg-blue-700 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed">
                            {loading ? "Guardando..." : editando ? "Guardar cambios" : "Editar"}
                        </button>
                    </div>
                </div>
                {modalProductoBase && (
                    <ModalNuevoProductoBase
                        onClose={() =>
                            setModalProductoBase(false)
                        }
                        onCreated={async (nuevoProducto) => {
                            if (nuevoProducto) {
                                setProductoBase((prev) =>
                                    [
                                        ...prev,
                                        nuevoProducto,
                                    ].sort((a, b) =>
                                        a.nombre.localeCompare(
                                            b.nombre
                                        )
                                    )
                                );

                                setProductoBaseSeleccionado(
                                    nuevoProducto
                                );
                            } else {
                                const { data } =
                                    await supabase
                                        .from("productos_base")
                                        .select("*")
                                        .order("nombre");

                                if (data) {
                                    setProductoBase(data);
                                }
                            }

                            setModalProductoBase(false);
                        }}
                    />
                )}
            </div>

            
            <ModalDecisionConversion
                open={modalDecisionConversion}
                unidadAnterior={producto.unidad_stock}
                unidadNueva={
                    unidadConversionPendiente ?? producto.unidad_stock
                }
                stockActual={stockActual}
                onConvertir={() => {
                    setModalDecisionConversion(false);

                    const nuevaUnidad = unidadConversionPendiente;
                    if (!nuevaUnidad) return;

                    // Mantener el comportamiento especial que ya tienes.
                    const conversionAutomatica =
                        (producto.unidad_stock === "pieza" ||
                            producto.unidad_stock === "rollo") &&
                        (nuevaUnidad === "caja" || nuevaUnidad === "bulto") &&
                        producto.unidad_compra === nuevaUnidad;

                    if (conversionAutomatica) {
                        const factor = Number(producto.factor_compra ?? 1);

                        if (!Number.isFinite(factor) || factor <= 0) {
                            toast.error("El factor de compra actual no es válido");
                            setUnidadConversionPendiente(null);
                            return;
                        }

                        const nuevoStock = Math.floor(stockActual / factor);
                        const sobrante = stockActual - nuevoStock * factor;

                        setStockConvertido(nuevoStock);
                        setSobranteConversion(sobrante);
                        setFactorConversionInput(String(factor));

                        setForm((actual) => ({
                            ...actual,
                            unidad_stock: nuevaUnidad,
                            factor_compra:
                                actual.unidad_compra === nuevaUnidad
                                    ? 1
                                    : actual.factor_compra,
                        }));
                    } else {
                        setStockConvertido(0);
                        setSobranteConversion(0);
                        setFactorConversionInput("");

                        setForm((actual) => ({
                            ...actual,
                            unidad_stock: nuevaUnidad,
                            factor_compra:
                                actual.unidad_compra === nuevaUnidad
                                    ? 1
                                    : actual.factor_compra,
                        }));
                    }

                    setModalConversion(true);
                }}
                onCambiarSinConvertir={() => {
                    const nuevaUnidad = unidadConversionPendiente;

                    if (!nuevaUnidad) return;

                    setForm((actual) => ({
                        ...actual,
                        unidad_stock: nuevaUnidad,
                        factor_compra:
                            actual.unidad_compra === nuevaUnidad
                                ? 1
                                : actual.factor_compra,
                    }));

                    setModalDecisionConversion(false);
                    setUnidadConversionPendiente(null);
                    setStockActual(0);
                    setStockConvertido(0);
                    setSobranteConversion(0);
                    setFactorConversionInput("");
                }}
                onClose={() => {
                    setModalDecisionConversion(false);
                    setUnidadConversionPendiente(null);
                    setStockActual(0);
                    setStockConvertido(0);
                    setSobranteConversion(0);
                    setFactorConversionInput("");
                }}
            />


            <ModalConversion
                open={modalConversion}
                titulo="Convertir unidad de inventario"
                stockActual={stockActual}
                unidadAnterior={producto.unidad_stock}
                stockConvertido={stockConvertido}
                unidadNueva={unidadConversionPendiente ?? form.unidad_stock}
                sobrante={sobranteConversion}
                factorInput={factorConversionInput}
                requiereFactor={requiereFactorConversion}
                onFactorChange={(value) => {
                    setFactorConversionInput(value);

                    const factor = Number(value);

                    if (factor <= 0) {
                        setStockConvertido(0);
                        setSobranteConversion(0);
                        return;
                    }

                    const unidadAnterior = producto.unidad_stock;
                    const unidadNueva =
                        unidadConversionPendiente ?? form.unidad_stock;

                    const unidadesEnteras = new Set([
                        "pieza",
                        "caja",
                        "bulto",
                    ]);

                    const esConversionHaciaUnidadEntera =
                        unidadesEnteras.has(unidadNueva);

                    const esConversionDesdeUnidadEntera =
                        unidadesEnteras.has(unidadAnterior);

                    let nuevoStock: number;
                    let sobrante: number;

                    if (
                        esConversionHaciaUnidadEntera &&
                        !esConversionDesdeUnidadEntera
                    ) {

                        nuevoStock = Math.floor(stockActual / factor);
                        sobrante = stockActual - nuevoStock * factor;

                    } else if (
                        unidadAnterior === "pieza" &&
                        (unidadNueva === "caja" ||
                            unidadNueva === "bulto")
                    ) {

                        nuevoStock = Math.floor(stockActual / factor);
                        sobrante = stockActual - nuevoStock * factor;

                    } else {

                        nuevoStock = stockActual * factor;
                        sobrante = 0;
                    }

                    setStockConvertido(nuevoStock);
                    setSobranteConversion(sobrante);
                }}
                cargando={convirtiendo}
                onClose={() => {
                    if (convirtiendo) return;

                    setModalConversion(false);

                    setForm((actual) => ({
                        ...actual,
                        unidad_stock: producto.unidad_stock,
                    }));

                    setStockActual(0);
                    setStockConvertido(0);
                    setSobranteConversion(0);
                    setFactorConversionInput("");
                    setUnidadConversionPendiente(null);
                }}
                onConfirm={async () => {
                    if (!unidadConversionPendiente) {
                        toast.error("No se pudo determinar la nueva unidad");
                        return;
                    }

                    const factorUsuario = Number(factorConversionInput);

                    if (
                        !Number.isFinite(factorUsuario) ||
                        factorUsuario <= 0
                    ) {
                        toast.error("Ingresa un factor de conversión válido");
                        return;
                    }

                    const unidadAnterior = producto.unidad_stock;
                    const unidadNueva = unidadConversionPendiente;
                    const unidadCompra = form.unidad_compra as Producto["unidad_compra"];

                    let factorParaRpc: number;

                    const unidadesEnteras = new Set([
                        "pieza",
                        "caja",
                        "bulto",
                    ]);

                    const esConversionHaciaUnidadEntera =
                        unidadesEnteras.has(unidadNueva);

                    const esConversionDesdeUnidadEntera =
                        unidadesEnteras.has(unidadAnterior);

                    if (
                        esConversionHaciaUnidadEntera &&
                        !esConversionDesdeUnidadEntera
                    ) {
                        factorParaRpc = 1 / factorUsuario;

                    } else if (
                        unidadAnterior === "pieza" &&
                        (unidadNueva === "caja" ||
                            unidadNueva === "bulto")
                    ) {
                        factorParaRpc = 1 / factorUsuario;

                    } else {
                        factorParaRpc = factorUsuario;
                    }

                    let nuevoFactorCompra: number;

                    if (unidadCompra === unidadNueva) {
                        // La unidad de compra y la unidad de stock ahora son iguales.
                        // Ejemplo: compra=caja y stock=caja.
                        nuevoFactorCompra = 1;

                    } else if (unidadCompra === unidadAnterior) {
                        // La unidad de compra era la unidad anterior de stock.
                        // El factor introducido define cuántas unidades nuevas
                        // contiene 1 unidad de compra.
                        //
                        // Ejemplo:
                        // caja → pieza
                        // 1 caja = 20 piezas
                        // factor_compra = 20
                        nuevoFactorCompra = factorUsuario;

                    } else {
                        // La unidad de compra es independiente de esta conversión.
                        // Conservamos su factor actual.
                        nuevoFactorCompra = Number(
                            form.factor_compra ??
                            producto.factor_compra ??
                            1
                        );
                    }

                    if (
                        !Number.isFinite(nuevoFactorCompra) ||
                        nuevoFactorCompra <= 0
                    ) {
                        toast.error("El factor de compra no es válido");
                        return;
                    }

                    setConvirtiendo(true);

                    try {
                        const { error } = await supabase.rpc(
                            "convertir_unidad_inventario",
                            {
                                p_producto_id: producto.id,
                                p_nueva_unidad_stock: unidadNueva,
                                p_nueva_unidad_compra: unidadCompra,
                                p_nuevo_factor_compra: nuevoFactorCompra,
                                p_factor_conversion: factorParaRpc,
                            }
                        );

                        if (error) {
                            console.error(
                                "Error al convertir unidad:",
                                error
                            );

                            toast.error(
                                error.message ||
                                "No se pudo convertir la unidad de inventario"
                            );

                            return;
                        }

                        setForm((actual) => ({
                            ...actual,
                            unidad_stock: unidadNueva,
                            unidad_compra: unidadCompra,
                            factor_compra: nuevoFactorCompra,
                        }));

                        toast.success(
                            `Inventario convertido a ${unidadNueva}`
                        );

                        setModalConversion(false);

                        await onUpdated();

                        setEditando(false);
                        setUnidadConvertida(false);

                        setStockActual(0);
                        setStockConvertido(0);
                        setSobranteConversion(0);
                        setFactorConversionInput("");
                        setUnidadConversionPendiente(null);

                    } finally {
                        setConvirtiendo(false);
                    }
                }}
            />
        </>
    );
}