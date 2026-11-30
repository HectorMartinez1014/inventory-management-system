
import { Check, CircleX, Minus, Plus, SquareSlash, ArrowLeftRight } from "lucide-react";
import type { ProductoSurtido } from "../types/productoSurtido";
import { formatearCantidad } from "../utils/formatearCantidad";

interface Props {
    producto: ProductoSurtido;
    confirmando: boolean;
    actualizarCantidad: (id: number, cantidad: number) => void;
    onCambiarProducto: (producto: ProductoSurtido) => void;
}

export default function TarjetaProductoSurtido({
    producto,
    confirmando,
    actualizarCantidad,
    onCambiarProducto
}: Props) {
    const completo = producto.cantidad_surtida >= producto.solicitado;

    const parcial =
        producto.cantidad_surtida > 0 &&
        producto.cantidad_surtida < producto.solicitado;

    const porcentaje =
        producto.solicitado === 0
            ? 0
            : Math.round(
                (producto.cantidad_surtida / producto.solicitado) * 100
            );

    const faltante = Math.max(
        producto.solicitado - producto.cantidad_surtida,
        0
    );

    const colorDisponible =
        producto.disponible === 0
            ? "text-red-600"
            : producto.disponible < producto.solicitado
                ? "text-amber-600"
                : "text-green-600";

    const estado = completo
        ? {
            texto: "Completo",
            icono: <Check size={13} />,
            estilo: "bg-green-100 text-green-700"
        }
        : parcial
            ? {
                texto: "Parcial",
                icono: <SquareSlash size={13} />,
                estilo: "bg-amber-100 text-amber-700"
            }
            : {
                texto: "Pendiente",
                icono: <CircleX size={13} />,
                estilo: "bg-red-100 text-red-700"
            };

    const cambiarCantidad = (cantidad: number) => {
        actualizarCantidad(producto.id, cantidad);
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div
                className={`h-1 ${
                    producto.agregado_despues
                        ? "bg-orange-500"
                        : completo
                            ? "bg-green-500"
                            : parcial
                                ? "bg-amber-500"
                                : "bg-red-400"
                }`}
            />

            <div className="p-3 sm:p-4">
                {/* Nombre y estado */}
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-bold leading-tight text-slate-800 break-words">
                            {producto.nombre}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="text-[11px] text-slate-400 font-mono">
                                #{producto.codigo_barras}
                            </span>

                            {producto.producto_base_id && (
                                <button
                                    type="button"
                                    disabled={confirmando}
                                    onClick={() => onCambiarProducto(producto)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <ArrowLeftRight size={13} />
                                    Cambiar presentación
                                </button>
                            )}
                        </div>
                    </div>

                    <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] sm:text-xs font-semibold ${estado.estilo}`}
                    >
                        {estado.icono}
                        {estado.texto}
                    </span>
                </div>

                {/* Información de inventario */}
                <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-[10px] sm:text-xs text-slate-500">
                            Solicitado
                        </p>
                        <p className="text-sm sm:text-base font-bold text-slate-800">
                            {formatearCantidad(
                                producto.solicitado,
                                producto.unidad_stock,
                                producto.unidad_compra,
                                producto.factor_compra
                            )}
                        </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-[10px] sm:text-xs text-slate-500">
                            Disponible
                        </p>
                        <p className={`text-sm sm:text-base font-bold ${colorDisponible}`}>
                            {formatearCantidad(
                                producto.disponible,
                                producto.unidad_stock,
                                producto.unidad_compra,
                                producto.factor_compra
                            )}
                        </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-[10px] sm:text-xs text-slate-500">
                            Faltan
                        </p>
                        <p className="text-sm sm:text-base font-bold text-red-600">
                            {formatearCantidad(
                                faltante,
                                producto.unidad_stock,
                                producto.unidad_compra,
                                producto.factor_compra
                            )}
                        </p>
                    </div>
                </div>

                {/* Progreso */}
                <div className="mt-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-xs text-slate-600">
                            <span className="font-semibold">Surtido:</span>{" "}
                            {formatearCantidad(
                                producto.cantidad_surtida,
                                producto.unidad_stock,
                                producto.unidad_compra,
                                producto.factor_compra
                            )}
                            {" / "}
                            {formatearCantidad(
                                producto.solicitado,
                                producto.unidad_stock,
                                producto.unidad_compra,
                                producto.factor_compra
                            )}
                        </p>

                        <span
                            className={`text-xs font-bold ${
                                completo
                                    ? "text-green-600"
                                    : parcial
                                        ? "text-amber-600"
                                        : "text-red-600"
                            }`}
                        >
                            {porcentaje}%
                        </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                            className={`h-full rounded-full transition-all duration-300 ${
                                completo
                                    ? "bg-green-500"
                                    : parcial
                                        ? "bg-amber-500"
                                        : "bg-red-500"
                            }`}
                            style={{
                                width: `${Math.min(porcentaje, 100)}%`
                            }}
                        />
                    </div>
                </div>

                {/* Control de cantidad */}
                <div className="mt-3 flex items-center justify-center gap-3">
                    <button
                        type="button"
                        disabled={confirmando}
                        onClick={() =>
                            cambiarCantidad(
                                Math.max(producto.cantidad_surtida - 1, 0)
                            )
                        }
                        className="flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Disminuir cantidad"
                    >
                        <Minus size={19} />
                    </button>

                    <input
                        disabled={confirmando}
                        type="number"
                        min={0}
                        onClick={(e) => e.currentTarget.select()}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                            cambiarCantidad(
                                Math.max(0, Number(e.target.value) || 0)
                            )
                        }
                        value={producto.cantidad_surtida}
                        className="h-10 w-24 rounded-xl border border-slate-300 bg-white text-center text-xl font-bold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                    />

                    <button
                        type="button"
                        disabled={confirmando}
                        onClick={() =>
                            cambiarCantidad(producto.cantidad_surtida + 1)
                        }
                        className="flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 hover:bg-green-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Aumentar cantidad"
                    >
                        <Plus size={19} />
                    </button>
                </div>

                {/* Acciones rápidas */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        disabled={confirmando}
                        onClick={() => cambiarCantidad(producto.solicitado)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-green-600 px-2 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-green-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Check size={15} />
                        Completo
                    </button>

                    <button
                        type="button"
                        disabled={confirmando}
                        onClick={() =>
                            cambiarCantidad(
                                Math.min(
                                    producto.solicitado,
                                    producto.disponible
                                )
                            )
                        }
                        className="rounded-xl bg-slate-100 px-2 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Surtir máximo
                    </button>

                    {producto.cantidad_surtida > 0 && (
                        <button
                            type="button"
                            disabled={confirmando}
                            onClick={() => cambiarCantidad(0)}
                            className="col-span-2 rounded-xl border border-red-200 bg-red-50 px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Vaciar surtido
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
