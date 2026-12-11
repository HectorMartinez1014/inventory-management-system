import type { PedidoBodega } from "../types";
import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Loader2, Package, Plus, Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useModalScroll } from "../hooks/useModalScroll";
import { useModalEscape } from "../hooks/useModalEscape";

type Producto = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    unidad_stock: string;
}

type DetallePedido = {
    producto: Producto;
    cantidad: number;
}

type Props = {
    open: boolean;
    pedido: PedidoBodega | null;
    onClose: () => void;
    onUpdate: () => void;
}

export default function ModalEditarPedidoBodega({ open, pedido, onClose, onUpdate }: Props) {
    
    const [visible, setVisible] = useState(false);
    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [detalles, setDetalles] = useState<DetallePedido[]>([]);
    const [observaciones, setObservaciones] = useState("");
    const [cargandoProductos, setCargandoProductos] = useState(false);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (open && pedido) {
            setBusqueda("");
            setDetalles(
                pedido.detalle_pedido_bodega.map((detalle) => ({
                    producto: {
                        id: detalle.producto_id,
                        nombre: detalle.producto?.nombre ?? "Producto deconocido",
                        codigo_barras: detalle.producto?.codigo_barras ?? null,
                        unidad_stock: detalle.producto?.unidad_stock ?? "",
                    },
                    cantidad: Number(detalle.cantidad_solicitada),
                }))
            );
            setObservaciones(pedido.observaciones ?? "");
            requestAnimationFrame(() => {
                setVisible(true);
            });
        } else {
            setVisible(false);
        }
    }, [open, pedido])

    useEffect(() => {
        if (!open) {
            return;
        }

        const cargarProductos = async () => {
            setCargandoProductos(true);

            const { data, error } = await supabase
                .from("productos")
                .select(`
                    id,
                    nombre,
                    codigo_barras,
                    unidad_stock    
                `)
                .eq("activo", true)
                .order("nombre");
            if (error) {
                console.error(error);
                toast.error("No fue posible cargar los productos.");
                setProductos([]);
            } else {
                setProductos(data ?? []);
            }
            setCargandoProductos(false);
        };
        cargarProductos();

    }, [open]);

    const productosFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();
        if (!texto) {
            return [];
        }

        return productos
            .filter((producto) => {
                return (
                    producto.nombre
                        .toLowerCase()
                        .includes(texto) ||
                    producto.codigo_barras
                        ?.toLowerCase()
                        .includes(texto)
                );
            })
            .filter(
                (producto) => 
                    !detalles.some(
                        (detalle) => 
                            detalle.producto.id ===
                            producto.id
                    )
            )
            .slice(0, 8);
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

    const eliminarProducto = (productoId: number) => {
        setDetalles((actuales) => 
            actuales.filter(
                (detalle) => 
                    detalle.producto.id !== productoId
            )
        );
    };

    const cambiarCantidad = (productoId: number, cantidad: number) => {
        setDetalles((actuales) => 
            actuales.map((detalle) => 
                detalle.producto.id === productoId
                    ? {
                        ...detalle,
                        cantidad,
                    }
                    :detalle
            )
        );
    };

    const cerrarModal = () => {
        if (guardando) {
            return;
        }
        setVisible(false);
        setTimeout(() => {
            onClose();
        }, 300);
    };

    const guardarCambios = async () => {
        if(!pedido) {
            return;
        }

        if (detalles.length === 0) {
            toast.error("El pedido debe contener al menos un producto");
            return;
        }

        const hayCantidadInvalida = detalles.some(
            (detalle) => 
                !Number.isFinite(detalle.cantidad) ||
                detalle.cantidad <= 0
        );

        if (hayCantidadInvalida) {
            toast.error("Todas las cantidades deben ser mayor a 0.");
            return;
        }
        setGuardando(true);

        try {
            const detallesRPC = detalles.map(
                (detalle) => ({
                    producto_id: detalle.producto.id,
                    cantidad: detalle.cantidad,
                })
            );

            const { error } = await supabase.rpc(
                "editar_pedido_bodega",
                {
                    p_pedido_id: pedido.id,
                    p_detalles: detallesRPC,
                    p_observaciones: observaciones.trim() || null,
                }
            );
            if (error) {
                throw error;
            }
            toast.success("Pedido actualizado correctamente.");
            onUpdate();
            setVisible(false);
            setTimeout(() => {
                onClose();
            }, 300);
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "No fue posible actualizar el pedido.");
        } finally {
            setGuardando(false);
        }
    };

    const cerrarSiEsPosible = () => {
        cerrarModal();
    };

    useModalEscape(open && pedido !== null, cerrarSiEsPosible, guardando);

    useModalScroll(open);

    if (!open || !pedido) {
        return null;
    }
    

    return (
        <div className={`fixed inset-0 z-55 flex items-end justify-center p-0 transition-colors duration-300 sm:items-center sm:p-4 ${
            visible
                ? "bg-black/40"
                : "bg-black/0"
        }`}>
            <div className={`flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl transition-all duration-300 ease-out sm:rounded-3xl ${
                visible
                    ? "translate-y-0 opacity-100 sm:scale-100"
                    : "translate-y-full opacity-100 sm:translate-y-0 sm:scale-95 sm:opacity-0"
            }`}>
                <div className="flex justify-center pt-3 sm:hidden">
                    <div className="h-1.5 w-12 rounded-full bg-slate-300"/>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                            <ClipboardList size={20}/>
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">
                                Editar pedido {pedido.id}
                            </h2>
                            <p className="text-xs text-slate-500">
                                Modifica los productos y cantidades
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Agregar productos</label>
                        <div className="relative">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                            <input 
                                type="text" 
                                value={busqueda}
                                onChange={(e) => 
                                    setBusqueda(e.target.value)
                                }
                                placeholder="Buscar por nombre o código..."
                                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                        {busqueda.trim() && (
                            <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
                                {cargandoProductos ? (
                                    <div className="flex items-center gap-2 p-4 text-sm text-slate-500">
                                        <Loader2 size={16} className="animate-spin"/>
                                        Buscando productos...
                                    </div>
                                ) : productosFiltrados.length > 0 ? (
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
                                                        {producto.codigo_barras ?? "Sin código"}
                                                        {" · "}
                                                        {producto.unidad_stock}
                                                    </p>
                                                </div>
                                                <Plus size={18} className="shrink-0 text-blue-600"/>
                                            </button>
                                        )
                                    )
                                ) : (
                                    <p className="p-4 text-sm text-slate-500">
                                        No se encontraron productos.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="mt-6">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-800">
                                Productos solicitados
                            </h3>
                            <span className="text-xs text-slate-500">
                                {detalles.length}{" "}
                                {detalles.length === 1
                                    ? "producto"
                                    : "productos"}
                            </span>
                        </div>
                        {detalles.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                                <Package size={32} className="mx-auto text-slate-300"/>
                                <p className="mt-2 text-sm font-medium text-slate-600">
                                    No hay productos
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Busca un producto arriba para agregarlo.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {detalles.map((detalle) => (
                                    <div
                                        key={detalle.producto.id}
                                        className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 sm:gap-3"
                                    >
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                            <Package size={18}/>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-slate-800">
                                                {detalle.producto.nombre}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {detalle.producto.unidad_stock}
                                            </p>
                                        </div>

                                        <div className="shrink-0">
                                            <label className="mb-1 block text-right text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                                Cantidad
                                            </label>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                onFocus={(e) => e.target.select()}
                                                value={detalle.cantidad}
                                                onChange={(e) =>
                                                    cambiarCantidad(
                                                        detalle.producto.id,
                                                        Number(e.target.value)
                                                    )
                                                }
                                                disabled={guardando}
                                                className="w-20 rounded-xl border border-slate-200 bg-white px-2 py-2 text-center text-sm font-bold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 sm:w-24"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => eliminarProducto(detalle.producto.id)}
                                            disabled={guardando}
                                            title="Eliminar producto"
                                            aria-label={`Eliminar ${detalle.producto.nombre}`}
                                            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 size={17}/>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="mt-6">
                        <label className="mb-2 block text-sm font-medium text-slate-700">Observaciones{" "}
                            <span className="font-normal text-slate-400">
                                (opcional)
                            </span>
                        </label>
                        <textarea
                            value={observaciones}
                            onChange={(e) => setObservaciones(e.target.value)}
                            rows={3}
                            placeholder="Ej. Pedido para evento del sábado..."
                            className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                    </div>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-32"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={guardarCambios}
                        disabled={guardando || detalles.length === 0}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-44"
                    >
                        {guardando ? (
                            <>
                                <Loader2 size={17} className="animate-spin"/>
                                Guardando...
                            </>
                        ) : (
                            <>
                                <ClipboardList size={17}/>
                                Guardar cambios
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}