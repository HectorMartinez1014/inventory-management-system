import { useEffect, useMemo, useState } from "react";
import {
    ClipboardList,
    Loader2,
    Package,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";

type Producto = {
    id: number;
    nombre: string;
    codigo_barras: string | null;
    unidad_stock: string;
};

type DetallePedido = {
    producto: Producto;
    cantidad: number;
};

type Props = {
    open: boolean;
    onClose: () => void;
    onCreate: () => void;
};

export default function ModalNuevoPedidoBodega({
    open,
    onClose,
    onCreate,
}: Props) {
    const [visible, setVisible] = useState(false);

    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [detalles, setDetalles] = useState<DetallePedido[]>([]);
    const [observaciones, setObservaciones] = useState("");

    const [cargandoProductos, setCargandoProductos] = useState(false);
    const [guardando, setGuardando] = useState(false);

    /*
     * Controla la animación de entrada y salida.
     */
    useEffect(() => {
        if (open) {
            setBusqueda("");
            setDetalles([]);
            setObservaciones("");

            requestAnimationFrame(() => {
                setVisible(true);
            });
        } else {
            setVisible(false);
        }
    }, [open]);

    /*
     * Carga los productos cuando se abre el modal.
     */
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

    /*
     * Filtra productos por nombre o código.
     */
    const productosFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        if (!texto) {
            return [];
        }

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
            .slice(0, 8);
    }, [productos, busqueda, detalles]);

    /*
     * Agrega un producto al pedido.
     */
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

    /*
     * Elimina un producto del pedido.
     */
    const eliminarProducto = (productoId: number) => {
        setDetalles((actuales) =>
            actuales.filter(
                (detalle) =>
                    detalle.producto.id !== productoId
            )
        );
    };

    const cambiarCantidad = (
        productoId: number,
        cantidad: number
    ) => {
        setDetalles((actuales) =>
            actuales.map((detalle) =>
                detalle.producto.id === productoId
                    ? {
                          ...detalle,
                          cantidad,
                      }
                    : detalle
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

    const crearPedido = async () => {
        if (detalles.length === 0) {
            toast.error("Agrega al menos un producto.");
            return;
        }

        const hayCantidadInvalida = detalles.some(
            (detalle) =>
                !Number.isFinite(detalle.cantidad) ||
                detalle.cantidad <= 0
        );

        if (hayCantidadInvalida) {
            toast.error(
                "Todas las cantidades deben ser mayores a cero."
            );
            return;
        }

        setGuardando(true);

        try {
            const detallesRPC = detalles.map((detalle) => ({
                producto_id: detalle.producto.id,
                cantidad: detalle.cantidad,
            }));

            const { error } = await supabase.rpc(
                "crear_pedido_bodega",
                {
                    p_detalles: detallesRPC,
                    p_observaciones:
                        observaciones.trim() || null,
                }
            );

            if (error) {
                throw error;
            }

            toast.success(
                "Pedido creado correctamente."
            );

            onCreate();

            /*
             * Cerramos utilizando la animación.
             */
            setVisible(false);

            setTimeout(() => {
                onClose();
            }, 300);
        } catch (error) {
            console.error(error);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "No fue posible crear el pedido."
            );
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

    if (!open) {
        return null;
    }

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center p-0 transition-colors duration-300 sm:items-center sm:p-4 ${
                visible
                    ? "bg-black/40"
                    : "bg-black/0"
            }`}
        >
            <div
                className={`flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl transition-all duration-300 ease-out sm:rounded-3xl ${
                    visible
                        ? "translate-y-0 opacity-100 sm:scale-100"
                        : "translate-y-full opacity-100 sm:translate-y-0 sm:scale-95 sm:opacity-0"
                }`}
            >
                <div className="flex justify-center pt-3 sm:hidden">
                    <div className="h-1.5 w-12 rounded-full bg-slate-300" />
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                            <ClipboardList size={20} />
                        </div>

                        <div>
                            <h2 className="font-bold text-slate-900">
                                Nuevo pedido de bodega
                            </h2>

                            <p className="text-xs text-slate-500">
                                Solicita productos a la bodega
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Contenido */}
                <div className="flex-1 overflow-y-auto p-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Agregar productos
                        </label>

                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                value={busqueda}
                                onChange={(e) =>
                                    setBusqueda(
                                        e.target.value
                                    )
                                }
                                placeholder="Buscar por nombre o código..."
                                className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                        {busqueda.trim() && (
                            <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
                                {cargandoProductos ? (
                                    <div className="flex items-center gap-2 p-4 text-sm text-slate-500">
                                        <Loader2
                                            size={16}
                                            className="animate-spin"
                                        />
                                        Buscando productos...
                                    </div>
                                ) : productosFiltrados.length > 0 ? (
                                    productosFiltrados.map(
                                        (producto) => (
                                            <button
                                                key={producto.id}
                                                type="button"
                                                onClick={() =>
                                                    agregarProducto(
                                                        producto
                                                    )
                                                }
                                                className="cursor-pointer flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50"
                                            >
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                                    <Package
                                                        size={17}
                                                    />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-slate-800">
                                                        {
                                                            producto.nombre
                                                        }
                                                    </p>

                                                    <p className="text-xs text-slate-500">
                                                        {producto.codigo_barras
                                                            ? producto.codigo_barras
                                                            : "Sin código"}{" "}
                                                        ·{" "}
                                                        {
                                                            producto.unidad_stock
                                                        }
                                                    </p>
                                                </div>

                                                <Plus
                                                    size={18}
                                                    className="shrink-0 text-blue-600"
                                                />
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
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                                <Package
                                    size={32}
                                    className="mx-auto text-slate-300"
                                />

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
                                        key={
                                            detalle.producto.id
                                        }
                                        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
                                    >
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                            <Package size={18} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-800">
                                                {
                                                    detalle.producto
                                                        .nombre
                                                }
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {
                                                    detalle.producto
                                                        .unidad_stock
                                                }
                                            </p>
                                        </div>

                                        <input
                                            type="number"
                                            min="0.01"
                                            step="any"
                                            onFocus={(e) => e.target.select()}
                                            value={
                                                detalle.cantidad
                                            }
                                            onChange={(e) =>
                                                cambiarCantidad(
                                                    detalle.producto
                                                        .id,
                                                    Number(
                                                        e.target
                                                            .value
                                                    )
                                                )
                                            }
                                            className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-center text-sm font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                eliminarProducto(
                                                    detalle.producto
                                                        .id
                                                )
                                            }
                                            className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="mt-6">
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Observaciones{" "}
                            <span className="font-normal text-slate-400">
                                (opcional)
                            </span>
                        </label>

                        <textarea
                            value={observaciones}
                            onChange={(e) =>
                                setObservaciones(
                                    e.target.value
                                )
                            }
                            rows={3}
                            placeholder="Ej. Pedido para evento del sábado..."
                            className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={cerrarModal}
                        disabled={guardando}
                        className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={crearPedido}
                        disabled={
                            guardando ||
                            detalles.length === 0
                        }
                        className="cursor-pointer flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {guardando ? (
                            <>
                                <Loader2
                                    size={17}
                                    className="animate-spin"
                                />
                                Creando...
                            </>
                        ) : (
                            <>
                                <ClipboardList size={17} />
                                Crear pedido
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}