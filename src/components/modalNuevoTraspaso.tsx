import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Loader2, Package, Plus, Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import type { Sucursal } from "../types";

type Props = {
    open: boolean;
    onClose: () => void;
    onCreate: () => void;
};

type DetalleTraspaso = {
    producto: Producto;
    cantidad: number;
};

type Producto = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    unidad_stock: string;
}

export default function ModalNuevoTraspaso({open, onClose, onCreate}: Props) {
    const [visible, setVisible] = useState(false);
    const [sucursales, setSucursales] = useState<Sucursal[]>([]);
    const [productos, setProductos] = useState<Producto[]>([]);

    const [origenId, setOrigenId] = useState("");
    const [destinoId, setDestinoId] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [detalles, setDetalles] = useState<DetalleTraspaso[]>([]);
    const [observaciones, setObservaciones] = useState("");

    const [cargandoCatalogos, setCargandoCatalogos] = useState(false);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (open) {
            setBusqueda("");
            setDetalles([]);
            setOrigenId("");
            setDestinoId("");
            setObservaciones("");

            requestAnimationFrame(() => setVisible(true));
        } else {
            setVisible(false);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        let activo = true;

        const cargarCatalogos = async () => {
            setCargandoCatalogos(true);

            try {
                const [resSucursales, resProductos] =
                    await Promise.all([
                        supabase
                            .from("sucursales")
                            .select("id, nombre")
                            .neq("id", 1)
                            .eq("activo", true)
                            .order("nombre"),
                        supabase
                            .from("productos")
                            .select("id, nombre, codigo_barras, unidad_stock")
                            .eq("activo", true)
                            .order("nombre"),
                    ]);
                if (!activo) return;
                if (resSucursales.error) {
                    throw resSucursales.error;
                }
                if (resProductos.error) {
                    throw resProductos.error;
                }
                setSucursales(resSucursales.data ?? []);
                setProductos(resProductos.data ?? []);
            } catch (error) {
                console.error(error);
                if (activo) {
                    toast.error("No fue posible cargar sucursales y productos.");
                }
            } finally {
                if (activo) {
                    setCargandoCatalogos(false);
                }
            }
        };
        void cargarCatalogos();
        return () => {
            activo = false;
        };
    }, [open]);

    const productosFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        if (!texto) return [];

        return productos
            .filter((producto) => {
                return (
                    producto.nombre.toLowerCase().includes(texto) ||
                    producto.codigo_barras
                        ?.toLowerCase()
                        .includes(texto)
                );
            })
            .filter(
                (producto) => 
                    !detalles.some(
                        (detalle) => 
                            detalle.producto.id === producto.id
                    )
            )
            .slice(0, 8)
    }, [productos, busqueda, detalles]);

    const agregarProducto = (producto: Producto) => {
        setDetalles((actuales) => [
            ...actuales,
            {
                producto,
                cantidad: 1,
            },
        ]);
        setBusqueda("");
    };

    const eliminarPRoducto = (productoId: number) => {
        setDetalles((actuales) => 
            actuales.filter(
                (detalle) => detalle.producto.id !== productoId
            )
        );
    };

    const cambiarCantidad = (productoId: number, cantidad: number) => {
        setDetalles((actuales) => 
            actuales.map((detalle) => 
                detalle.producto.id === productoId
                    ? { ...detalle, cantidad }
                    : detalle
            )
        );
    };

    const cerrarModal = () => {
        if (guardando) return;

        setVisible(false);

        window.setTimeout(() => {
            onClose();
        }, 300);
    };

    const crearTraspaso = async () => {
        if(!origenId || !destinoId) {
            toast.error("Selecciona las sucursales de origen y destino.")
            return;
        }
        if (origenId === destinoId) {
            toast.error("Las sucursales deben ser diferentes.")
            return;
        }
        if (detalles.length === 0) {
            toast.error("Agrega al menos un producto.");
            return;
        }
        const cantidadInvalida = detalles.some(
            (detalle) => 
                !Number.isFinite(detalle.cantidad) ||
                detalle.cantidad <= 0
        );
        if (cantidadInvalida) {
            toast.error("Todas las cantidades deben ser mayores a cero.");
            return;
        }
        setGuardando(true);

        try {
            const detallesRPC = detalles.map((detalle) => ({
                producto_id: detalle.producto.id,
                cantidad_enviada: detalle.cantidad,
            }));

            const { data, error } = await supabase.rpc(
                "registrar_traspaso_sucursal",
                {
                    p_sucursal_origen_id: Number(origenId),
                    p_sucursal_destino_id: Number(destinoId),
                    p_productos: detallesRPC,
                    p_observaciones: observaciones.trim() || null,
                }
            );
            if (error) {
                throw error;
            }
            toast.success(`Traspaso #${data} registrado correctamente.`);
            onCreate();
            cerrarModal();
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "No fue posible registrar el traspaso.");
        } finally {
            setGuardando(false);
        }
    };

    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    if (!open) return null;

    return (
        <div className={`fixed inset-0 z-50 flex items-end justify-center p-0 transition-colors duration-300 sm:items-center sm:p-4 ${visible ? "bg-black/40" : "bg-black/0"}`} onMouseDown={(e) => {if (e.target === e.currentTarget) { cerrarModal();}}}>
            <div className={`flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl transition-all duration-300 ease-out sm:rounded-3xl ${visible ? "translate-y-0 opacity-100 sm:scale-100" : "translate-y-full opacity-100 sm:translate-y-0 sm:scale-95 sm:opacity-0"}`}>
                <div className="flex justify-center pt-3 sm:hidden">
                    <div className="h-1.5 w-12 rounded-full bg-slate-300"/>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                            <ArrowLeftRight size={20}/>
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">
                                Nuevo traspaso
                            </h2>
                            <p className="text-xs text-slate-500">
                                Envía productos a otra sucursal
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                    {cargandoCatalogos ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                            <Loader2 size={18} className="animate-spin"/>
                            Cargando sucursales y productos...
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Sucursal de origen
                                    </label>
                                    <select
                                        value={origenId}
                                        onChange={(e) => setOrigenId(e.target.value)}
                                        className="cursor-pointer w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    >
                                        <option value="">Selecciona el origen</option>
                                        {sucursales.map((sucursal) => (
                                            <option
                                                key={sucursal.id}
                                                value={sucursal.id}
                                            >
                                                {sucursal.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">Sucursal de destino</label>
                                    <select
                                        value={destinoId}
                                        onChange={(e) => setDestinoId(e.target.value)}
                                        className="cursor-pointer w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    >
                                        <option value="">Selecciona destino</option>
                                        {sucursales.filter(
                                            (sucursal) => 
                                                String(sucursal.id) !==
                                                origenId
                                        )
                                        .map((sucursal) => (
                                            <option
                                                key={sucursal.id}
                                                value={sucursal.id}
                                            >
                                                {sucursal.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="mt-6">
                                <label className="mb-2 block text-sm font-medium text-slate-700">Agregar productos</label>
                                <div className="relative">
                                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                                    <input 
                                        type="text" 
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        placeholder="Buscar por nombre o código..."
                                        className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    
                                    />
                                </div>
                                {busqueda.trim() && (
                                    <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
                                        {productosFiltrados.length > 0 ? (
                                            productosFiltrados.map(
                                                (producto) => (
                                                    <button
                                                        key={producto.id}
                                                        type="button"
                                                        onClick={() => agregarProducto(producto)}
                                                        className="flex w-full cursor-pointer items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50"
                                                    >
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                                            <Package size={17}/>
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-medium text-slate-800">
                                                                {producto.nombre}
                                                            </p>
                                                            <p className="text-xs text-slate-500">
                                                                {producto.codigo_barras || "Sin código"}{" "}·{" "}{producto.unidad_stock}
                                                            </p>
                                                        </div>
                                                        <Plus size={18} className="shrink-0 text-indigo-600"/>
                                                    </button>
                                                )
                                            )
                                        ) : (
                                            <p className="p-4 text-sm text-slate-500">
                                                No se encontraron productos disponibles.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="mt-6">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-slate-800">
                                        Productos del traspaso
                                    </h3>
                                    <span className="text-xs text-slate-500">
                                        {detalles.length}{" "}
                                        {detalles.length === 1
                                            ? "producto"
                                            : "productos"}
                                    </span>
                                </div>
                                {detalles.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                                        <Package size={32} className="mx-auto text-slate-300"/>
                                        <p className="mt-2 text-sm font-medium text-slate-600">
                                            No has agregado productos
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Busca un producto arriba para comenzar.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {detalles.map((detalle) => (
                                            <div
                                                key={detalle.producto.id}
                                                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
                                            >
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                                    <Package size={18}/>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-slate-800">
                                                        {detalle.producto.nombre}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {detalle.producto.unidad_stock}
                                                    </p>
                                                </div>
                                                <input 
                                                    type="number" 
                                                    min="0.001"
                                                    step="any"
                                                    value={detalle.cantidad}
                                                    onFocus={(e) => e.target.select()}
                                                    onChange={(e) => cambiarCantidad(detalle.producto.id, e.target.value === "" ? 0 : Number(e.target.value))}
                                                    className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-center text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => eliminarPRoducto(detalle.producto.id)}
                                                    title="Eliminar producto"
                                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                                >
                                                    <Trash2 size={17}/>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="mt-6">
                                <label className="mb-2 block text-sm font-medium text-slate-800">
                                    Observaciones{" "}
                                    <span className="font-normal text-slate-400">
                                        (opcional)
                                    </span>
                                </label>
                                <textarea
                                    value={observaciones}
                                    onChange={(e) => setObservaciones(e.target.value)}
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="Notas sobre el envío..."
                                    className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />
                            </div>
                        </>
                    )}
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => void crearTraspaso()}
                        disabled={guardando || cargandoCatalogos || detalles.length === 0}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {guardando ? (
                            <>
                                <Loader2 size={17} className="animate-spin"/>
                                Registrando...
                            </>
                        ) : (
                            <>
                                <ArrowLeftRight size={17}/>
                                Registrar traspaso
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}