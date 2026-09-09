import { useEffect, useState } from "react"
import { X, History, Truck, Package } from "lucide-react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { DetalleInventario } from "../types/detalleInventario"

type Props = {
    open: boolean;
    productoId: number | null;
    onClose: () => void;
}

export default function ModalDetalleInventario({ open, productoId, onClose }: Props) {
    const [producto, setProducto] = useState<DetalleInventario | null>(null);
    const [cargando, setCargando] = useState(false);

    useEffect(() => {
        if (!open || productoId === null) {
            setProducto(null);
            return;
        }

        const cargarDetalle = async () => {
            setCargando(true);

            const [
                { data: productoData, error: productoError },
                { data: proveedoresData, error: proveedoresError },
                { data: movimientosData, error: movimientosError },
            ] = await Promise.all([
                supabase
                    .from("stock_bodega")
                    .select("*")
                    .eq("id", productoId)
                    .single(),

                supabase
                    .from("precios_producto")
                    .select(`
                        proveedor_id,
                        precio,
                        created_at,
                        proveedores (
                            nombre
                        )    
                    `)
                    .eq("producto_id", productoId)
                    .order("created_at", { ascending: false }),

                supabase
                    .from("movimientos_inventario")
                    .select(`
                        id,
                        tipo,
                        origen,
                        cantidad,
                        signo_ajuste,
                        observaciones,
                        created_at,
                        usuario: usuarios(
                            nombre
                        )    
                    `)
                    .eq("producto_id", productoId)
                    .eq("sucursal_id", 1)
                    .order("created_at", { ascending: false })
                    .limit(10),
            ]);
            if (productoError) {
                console.error("Error al cargar el producto", productoError);
                toast.error("Error al cargar producto")
                setProducto(null);
                setCargando(false);
                return;
            }
            if (proveedoresError) {
                console.error("Error al cargar proveedores: ", proveedoresError);
            }
            if (movimientosError) {
                console.error("Error al cargar movimientos");
            }

            const proveedoresUnicos = new Map<
                number,
                {
                    proveedor_id: number;
                    nombre: string;
                    precio: number | null;
                    fecha_precio: string | null;
                }
            >();

            for (const p of proveedoresData ?? []) {
                const proveedor = Array.isArray(p.proveedores)
                    ? p.proveedores[0]
                    : p.proveedores;

                if (!proveedoresUnicos.has(p.proveedor_id)) {
                    proveedoresUnicos.set(p.proveedor_id, {
                        proveedor_id: p.proveedor_id,
                        nombre: proveedor?.nombre ?? "Sin proveedor",
                        precio: p.precio,
                        fecha_precio: p.created_at,
                    });
                }
            }

            setProducto({
                ...productoData,

                proveedores: Array.from(proveedoresUnicos.values()),

                movimientos: (movimientosData ?? []).map((m) => {
                    const usuario = Array.isArray(m.usuario)
                        ? m.usuario[0]
                        : m.usuario;

                    return {
                        id: m.id,
                        tipo: m.tipo,
                        origen: m.origen,
                        cantidad: m.cantidad,
                        signo_ajuste: m.signo_ajuste,
                        observaciones: m.observaciones,
                        created_at: m.created_at,
                        usuario: usuario?.nombre
                            ? { nombre: usuario.nombre }
                            : null,
                    };
                }),
            } as DetalleInventario);
            setCargando(false);
        };
        void cargarDetalle();
    }, [open, productoId]);

    if (!open) return null;


    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-xl">

                <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
                    <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Inventario
                        </p>
                        {producto && (
                            <p className="mt-1 truncate text-lg font-bold text-gray-900">
                                {producto?.nombre ?? "Detalle del producto"}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-4 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="max-h-[calc(90vh-73px)] overflow-y-auto p-5">
                    {cargando ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-sm text-gray-500">
                                Cargando detalle
                            </p>
                        </div>
                    ) : !producto ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-sm text-gray-500">
                                No se encontró el producto
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded-2xl border border-gray-200/70 bg-white p-4 flex justify-between items-end">
                                    
                                    <div>
                                    <p className="mt-3 text-xs font-medium text-gray-500">
                                        Stock actual
                                    </p>

                                    <p className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
                                        {producto.stock_actual}
                                    </p>

                                    <p className="mt-0.5 text-xs text-gray-400">
                                        {producto.unidad_stock}
                                    </p>
                                    </div>
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                                        <Package size={18} className="text-blue-600"/>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-gray-200/70 bg-white p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Stock mínimo
                                    </p>

                                    <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                                        {producto.stock_minimo}
                                    </p>

                                    <p className="mt-0.5 text-xs text-gray-400">
                                        Nivel de alerta
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-gray-200/70 bg-white p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Stock objetivo
                                    </p>

                                    <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                                        {producto.stock_objetivo}
                                    </p>

                                    <p className="mt-0.5 text-xs text-gray-400">
                                        Nivel recomendado
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-gray-200/70 bg-white p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Unidad
                                    </p>

                                    <p className="mt-3 text-xl font-bold capitalize text-gray-900">
                                        {producto.unidad_stock}
                                    </p>

                                    <p className="mt-0.5 text-xs text-gray-400">
                                        Unidad de inventario
                                    </p>
                                </div>
                            </div>
                            <section>
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                                            <Truck size={19} className="text-gray-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-900">
                                                Proveedores
                                            </h3>
                                            <p className="text-xs text-gray-400">
                                                Proveedores y precios registrados
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="rounded-xl border border-gray-200">
                                    {producto.proveedores.length === 0 ? (
                                        <p className="p-4 text-sm text-gray-500">
                                            No hay proveedores registrados para este producto.
                                        </p>
                                    ) : (
                                        producto.proveedores.map((proveedor) => (
                                            <div
                                                key={proveedor.proveedor_id}
                                                className="flex items-center justify-between border-b border-gray-100 p-4 last:border-b-0"
                                            >
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {proveedor.nombre}
                                                    </p>
                                                    {proveedor.fecha_precio && (
                                                        <p className="mt-0.5 text-xs text-gray-500">
                                                            Actualizado:{" "}
                                                            {new Date(
                                                                proveedor.fecha_precio
                                                            ).toLocaleDateString(
                                                                "es-MX"
                                                            )}
                                                        </p>
                                                    )}
                                                </div>
                                                <p className="font-semibold text-gray-900">
                                                    {proveedor.precio !== null
                                                        ? `$${proveedor.precio.toLocaleString(
                                                            "es-MX",
                                                            {
                                                                minimumFractionDigits: 2,
                                                            }
                                                        )}`
                                                        : "Sin precio"
                                                    }
                                                </p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </section>
                            <section>
                                <div className="mb-3 flex items-center gap-2">
                                    <History size={19} className="text-gray-500" />
                                    <h3 className="font-semibold text-gray-900">
                                        Últimos movimientos
                                    </h3>
                                </div>
                                <div className="rounded-xl border border-gray-200">
                                    {producto.movimientos.length === 0 ? (
                                        <p className="p-4 text-sm text-gray-500">
                                            No hay movimientos registrados.
                                        </p>
                                    ) : (
                                        producto.movimientos.map((movimiento) => {

                                            const esNegativo =
                                                movimiento.tipo === "salida" ||
                                                (
                                                    movimiento.tipo === "ajuste" &&
                                                    movimiento.signo_ajuste === -1
                                                );

                                            const signo = esNegativo ? "-" : "+";

                                            const titulo =
                                                movimiento.tipo === "entrada"
                                                    ? "Entrada de inventario"
                                                    : movimiento.tipo === "salida"
                                                        ? "Salida de inventario"
                                                        : "Ajuste de inventario";

                                            const esEntrada = movimiento.tipo === "entrada";
                                            const esSalida = movimiento.tipo === "salida";

                                            const colorMovimiento = esEntrada
                                                ? "bg-emerald-50 text-emerald-700"
                                                : esSalida
                                                    ? "bg-red-50 text-red-700"
                                                    : esNegativo
                                                        ? "bg-red-50 text-red-700"
                                                        : "bg-amber-50 text-amber-700"

                                            return (


                                                <div
                                                    key={movimiento.id}
                                                    className="flex items-center justify-between border-b border-gray-100 p-4 last:border-b-0"
                                                >
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <div
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorMovimiento}`}
                                                        >
                                                            {esEntrada ? (
                                                                <span className="text-sm font-bold">+</span>
                                                            ) : (
                                                                <span className="text-sm font-bold">−</span>
                                                            )}
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="font-medium text-gray-900">
                                                                {titulo}
                                                            </p>

                                                            <p className="mt-0.5 text-xs capitalize text-gray-500">
                                                                Origen: {movimiento.origen}
                                                            </p>

                                                            {movimiento.observaciones && (
                                                                <p className="mt-1 text-xs text-gray-500">
                                                                    {movimiento.observaciones}
                                                                </p>
                                                            )}

                                                            {movimiento.usuario && (
                                                                <p className="mt-1 text-xs text-gray-400">
                                                                    Por: {movimiento.usuario.nombre}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0 text-right">
                                                        <p className="font-semibold text-gray-900">
                                                            {signo}
                                                            {movimiento.cantidad}
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {new Date(
                                                                movimiento.created_at
                                                            ).toLocaleDateString("es-MX", {
                                                                day: "2-digit",
                                                                month: "short",
                                                                year: "numeric",
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                            )

                                        })
                                    )}
                                </div>
                            </section>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}