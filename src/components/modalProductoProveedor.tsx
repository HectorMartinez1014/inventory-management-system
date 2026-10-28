import { useEffect, useMemo, useState } from "react";
import { Search, Package, DollarSign, X, Loader2, Plus, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";

type Producto = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    activo: boolean | null;
} 

type Props = {
    open: boolean;
    proveedorId: number;
    proveedorNombre: string | null;
    onClose: () => void;
    onSave: () => void;
    onCreateItem: () => void;
}

export default function ModalProductoProveedor({ open, proveedorId, proveedorNombre, onClose, onSave, onCreateItem }: Props) {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [preciosActuales, setPreciosActuales] = useState<Record<number, number>>({});
    const [busqueda, setBusqueda] = useState("");
    const [productoId, setProductoId] = useState<number | null>(null);
    const [precio, setPrecio] = useState("");
    const [cargando, setCargando] = useState(false);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!open) return;

        const cargarDatos = async () => {
            setCargando(true);

            try {
                const [
                    { data: productosData, error: errorProductos },
                    { data: preciosData, error: errorPrecios },
                ] = await Promise.all([
                    supabase
                        .from("productos")
                        .select("id, nombre, codigo_barras, activo")
                        .eq("activo", true)
                        .order("nombre"),

                    supabase
                        .from("precios_producto")
                        .select("producto_id, precio, created_at")
                        .eq("proveedor_id", proveedorId)
                        .order("created_at", { ascending: false }),
                ]);
                if (errorProductos) throw errorProductos;
                if (errorPrecios) throw errorPrecios;

                setProductos(productosData ?? []);

                const precios: Record<number, number> = {};

                for (const registro of preciosData ?? []) {
                    if (precios[registro.producto_id] === undefined) {
                        precios[registro.producto_id] = Number(
                            registro.precio
                        );
                    }
                }
                setPreciosActuales(precios);
            } catch (error) {
                console.error("Error al cargar productos del proveedor:", error);
                toast.error("No se pudieron cargar los productos");
            } finally {
                setCargando(false);
            }
        };
        setBusqueda("");
        setProductoId(null);
        setPrecio("");
        cargarDatos();
    }, [open, proveedorId]);

    useEffect(() => {
        if (!open) return;

        const manejarEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !guardando) {
                onClose();
            }
        };

        window.addEventListener("keydown", manejarEscape);
        return () => {
            window.removeEventListener("keydown", manejarEscape);
        };
    }, [open, guardando, onClose]);

    useEffect(() => {
        if (!open) return;

        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden"

        return () => {
            document.body.style.overflow = overflowAnterior;
        };
    }, [open]);

    const productosFiltrados = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();
        if (!termino) return productos;

        return productos.filter((producto) => 
            producto.nombre.toLowerCase().includes(termino) ||
            producto.codigo_barras?.toLowerCase().includes(termino)
        );
    }, [productos, busqueda])

    const productoSeleccionado = productos.find(
        (producto) => producto.id === productoId
    );

    const precioActual = productoId !== null
        ? preciosActuales[productoId]
        : undefined;

    const precioNuevo = precio.trim() === "" ? NaN : Number(precio);

    const seleccionarProducto = (producto: Producto) => {
        setProductoId(producto.id);

        const precioExistente = preciosActuales[producto.id];

        setPrecio(
            precioExistente !== undefined
                ? String(precioExistente)
                : ""
        );
    };

    const guardarPrecio = async () => {
        if (!productoSeleccionado) {
            toast.error("Selecciona un producto");
            return;
        }

        if (precio.trim() === "" ||
            !Number.isFinite(precioNuevo) ||
        precioNuevo < 0) {
                toast.error("Ingresa un precio válido");
                return;
        }
        setGuardando(true);

        try {
            const { data: ultimoPrecio, error: errorConsulta } =
                await supabase
                    .from("precios_producto")
                    .select("precio")
                    .eq("producto_id", productoSeleccionado.id)
                    .eq("proveedor_id", proveedorId)
                    .order("created_at", { ascending: false })
                    .limit(1)
                    .maybeSingle();

            if (errorConsulta) throw errorConsulta;

            if (ultimoPrecio && Number(ultimoPrecio.precio) === precioNuevo) {
                toast("El precio no ha cambiado");
                onClose();
                return;
            }
            const { error: errorInsert } = await supabase
                .from("precios_producto")
                .insert({
                    producto_id: productoSeleccionado.id,
                    proveedor_id: proveedorId,
                    precio: precioNuevo,
                });
            if (errorInsert) throw errorInsert;

            toast.success(ultimoPrecio ? "Precio actualizado correctamente" : "Producto asociado al proveedor");
            onSave();
            onClose();
        } catch (error) {
            console.error("Error al guardar el precio del proveedor:", error);
            toast.error("No se pudo guardar el precio");
        } finally {
            setGuardando(false);
        }
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/30 p-3 sm:p-5"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !guardando) {
                    onClose();
                }
            }}
        >
            <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Package size={22}/>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">
                                Agregar producto
                            </h2>
                            <p className="mt-0.5 text-sm text-gray-500">
                                Proveedor: {proveedorNombre}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={guardando}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 cursor-pointer"
                        aria-label="Cerrar"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="overflow-y-auto px-5 py-5 sm:px-6">
                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-sm text-blue-800">
                        Selecciona un producto para asociarlo con este proveedor o modifica su precio de compra.
                    </div>
                    <div className="mt-5">
                        <label className="text-xs font-semibold text-gray-600">
                            Buscar producto
                        </label>
                        <div className="relative mt-1">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                            <input 
                                type="text" 
                                value={busqueda}
                                onChange={(event) => setBusqueda(event.target.value)}
                                placeholder="Nombre o código de barras..."
                                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>
                    </div>
                    <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                        {cargando ? (
                            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                                <Loader2 size={18} className="animate-spin"/>
                                Cargando productos...
                            </div>
                        ) : productosFiltrados.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-gray-200 px-4 py-8 text-center">
                                <Package size={25} className="mx-auto text-gray-300"/>
                                <p className="mt-2 text-sm font-medium text-gray-700">
                                    No se encontraron productos
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    Puedes registrar uno nuevo.
                                </p>
                            </div>
                        ) : (
                            productosFiltrados.map((producto) => {
                                const seleccionado = producto.id === productoId;
                                const tienePrecio = preciosActuales[producto.id] !== undefined;

                                return (
                                    <button
                                        key={producto.id}
                                        type="button"
                                        onClick={() => seleccionarProducto(producto)}
                                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                                            seleccionado
                                                ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/10"
                                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                                        }`}
                                    >
                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                            seleccionado
                                                ? "bg-blue-100 text-blue-600"
                                                : "bg-gray-100 text-gray-500"
                                        }`}>
                                            <Package size={19}/>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-gray-800">
                                                {producto.nombre}
                                            </p>
                                            <p className="mt-0.5 text-xs text-gray-500">
                                                {producto.codigo_barras
                                                    ? ` Código: ${producto.codigo_barras}`
                                                    : "Sin código de barras"}
                                            </p>
                                            {tienePrecio && (
                                                <p className="mt-1 text-xs font-medium text-emerald-700">
                                                    Precio actual: $
                                                    {preciosActuales[producto.id].toLocaleString(
                                                        "es-MX",
                                                        {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        }
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                        {seleccionado && (
                                            <CheckCircle2 size={20} className="shrink-0 text-blue-600"/>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                    {productoSeleccionado && (
                        <div className="mt-5 rounded-xl border border-gray-200 p-4">
                            <label className="text-sm font-semibold text-gray-800">
                                Precio de compra
                            </label>
                            <p className="mt-1 text-xs text-gray-500">
                                {precioActual !== undefined
                                    ? "Ingresa el nuevo precio si cambió"
                                    : "Este producto aún no tiene un precio registrado con este proveedor."}
                            </p>
                            <div className="relative mt-3">
                                <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                <input 
                                    type="number" 
                                    min="0"
                                    step="0.01"
                                    inputMode="decimal"
                                    value={precio}
                                    onChange={(event) => setPrecio(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" && !guardando) {
                                            event.preventDefault();
                                            void guardarPrecio();
                                        }
                                    }}
                                    placeholder="0.00"
                                    autoFocus
                                    className="h-12 w-full rounded-xl border border-gray-200 pl-10 pr-3 text-lg font-semibold text-gray-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                
                                />
                            </div>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={onCreateItem}
                        disabled={guardando}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                        <Plus size={18}/>
                        Crear producto nuevo
                    </button>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={guardando}
                        className="h-11 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => void guardarPrecio()}
                        disabled={
                            guardando ||
                            cargando ||
                            !productoSeleccionado ||
                            precio.trim() === "" ||
                            !Number.isFinite(precioNuevo) ||
                            precioNuevo < 0
                        }
                        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        {guardando ? (
                            <>
                                <Loader2 size={17} className="animate-spin"/>
                                Guardando...
                            </>
                        ) : (
                            "Guardar precio"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}