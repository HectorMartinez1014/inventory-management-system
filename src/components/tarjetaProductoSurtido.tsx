import { Check, CircleX, Minus, Plus, SquareSlash } from "lucide-react";
import type { ProductoSurtido } from "../types/productoSurtido";
import { formatearCantidad } from "../utils/formatearCantidad";

interface Props {
    producto: ProductoSurtido;
    confirmando: boolean;
    actualizarCantidad: (id: number, cantidad: number) => void;
    onCambiarProducto: (producto: ProductoSurtido) => void;
}

export default function TarjetaProductoSurtido({ producto, confirmando, actualizarCantidad, onCambiarProducto }: Props) {
    const completo =
        producto.cantidad_surtida >= producto.solicitado;

    const parcial =
        producto.cantidad_surtida > 0 &&
        producto.cantidad_surtida < producto.solicitado;

    const porcentaje =
        producto.solicitado === 0
            ? 0
            : Math.round(
                producto.cantidad_surtida /
                producto.solicitado *
                100
            );

    const faltante = Math.max(
        producto.solicitado - producto.cantidad_surtida,
        0
    );

    const colorDisponible =
        producto.disponible === 0
            ? "text-red-600"
            : producto.disponible < producto.solicitado
                ? "text-yellow-600"
                : "text-green-600";

    return (
        <div>
            <div
                key={producto.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            >
                <div
                    className={`h-2 transition-colors duration-300 ${producto.agregado_despues
                            ? "bg-orange-500"
                            : "bg-blue-500"
                        }`}
                />
                <div className="p-4 sm:p-5 md:p-6">
                    <div className="flex justify-between items-start">

                        <div>
                            <h3 className="text-xl sm:text-2xl font-bold text-slate-800">
                                {producto.nombre}
                            </h3>
                            <p className="text-xs text-slate-400 font-mono">
                                #{producto.codigo_barras}
                            </p>
                            {producto.producto_base_id && (
                                <button
                                    onClick={() => onCambiarProducto(producto)}
                                    className="mt-1 text-sm text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                                >
                                    Cambiar presentación
                                </button>
                            )}
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                            {completo && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                    <Check size={14} />
                                    Completo
                                </span>
                            )}
                            {parcial && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                                    <SquareSlash size={14} />
                                    Parcial
                                </span>
                            )}
                            {!completo && !parcial && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                                    <CircleX size={14} />
                                    Pendiente
                                </span>
                            )}
                        </div>

                    </div>
                    <div className="mb-1 flex flex-wrap items-center gap-4">
                        <p>
                            <span className="text-slate-500">
                                Solicitado
                            </span>
                            <span className="font-bold ml-1">
                                {producto.solicitado}
                            </span>
                        </p>
                        <p>
                            <span className="text-slate-500">
                                Disponible
                            </span>
                            <span className={`font-bold ml-1 ${colorDisponible}`}>
                                {producto.disponible}
                            </span>
                        </p>
                        <p className="text-sm">
                            <span className="text-slate-500">
                                Faltan
                            </span>
                            <span className="font-bold ml-1 text-red-600">
                                {faltante}
                            </span>
                        </p>

                    </div>
                    <div className="mt-3">
                        <div className="mb-2 flex items-center justify-between">
                            <p className="mt-2 text-sm text-slate-500">
                                <div className="mt-2 text-sm text-slate-500">
                                    <div>
                                        <strong>Surtido:</strong>{" "}
                                        {formatearCantidad(
                                            producto.cantidad_surtida,
                                            producto.unidad_stock,
                                            producto.unidad_compra,
                                            producto.factor_compra
                                        )}
                                    </div>

                                    <div>
                                        <strong>Solicitado:</strong>{" "}
                                        {formatearCantidad(
                                            producto.solicitado,
                                            producto.unidad_stock,
                                            producto.unidad_compra,
                                            producto.factor_compra
                                        )}
                                    </div>
                                </div>
                            </p>
                            <span
                                className={`text-lg font-bold ${completo
                                    ? "text-green-600"
                                    : parcial
                                        ? "text-yellow-600"
                                        : "text-red-600"
                                    }`}
                            >
                                {porcentaje}%
                            </span>

                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                            <div className={`h-full rounded-full transition-all duration-300 ${completo
                                ? "bg-green-500"
                                : parcial
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{ width: `${Math.min(porcentaje, 100)}%` }}
                            />

                        </div>
                    </div>
                    <div className="mb-1">
                        <div className="mt-4 flex items-center justify-center gap-3 sm:justify-start">
                            <button
                                disabled={confirmando}
                                onClick={() =>
                                    actualizarCantidad(
                                        producto.id,
                                        Math.max(
                                            producto.cantidad_surtida - 1,
                                            0
                                        )
                                    )
                                }
                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-100 text-red-700 font-bold text-xl hover:bg-red-200 cursor-pointer"
                            >
                                <Minus size={20} />
                            </button>
                            <div>
                                <input
                                    disabled={confirmando}
                                    type="number"
                                    min={0}
                                    onClick={(e) => e.currentTarget.select()}
                                    onFocus={(e) => e.currentTarget.select()}
                                    onChange={(e) => actualizarCantidad(
                                        producto.id,
                                        Math.min(
                                            Number(e.target.value),
                                            producto.disponible
                                        )
                                    )}
                                    max={producto.disponible}
                                    value={producto.cantidad_surtida}
                                    className="w-28 sm:w-32 h-12 text-center text-2xl font-bold border border-slate-300 rounded-2xl bg-slate-50 shadow-sm focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                                />
                            </div>
                            <button
                                disabled={confirmando}
                                onClick={() => actualizarCantidad(
                                    producto.id,
                                    Math.min(
                                        producto.cantidad_surtida + 1,
                                        producto.disponible
                                    )
                                )}
                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-green-100 text-green-700 font-bold text-xl hover:bg-green-200 cursor-pointer"
                            >
                                <Plus size={20} />
                            </button>
                        </div>
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                                onClick={() =>
                                    actualizarCantidad(
                                        producto.id,
                                        producto.solicitado
                                    )
                                }
                                className="flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-3 text-white font-semibold shadow-sm hover:bg-green-700 transition-colors cursor-pointer"
                            >
                                <Check size={18} />
                                Completo
                            </button>
                            <button
                                onClick={() => {
                                    actualizarCantidad(
                                        producto.id,
                                        Math.min(
                                            producto.solicitado,
                                            producto.disponible
                                        )
                                    )
                                }}
                                className="rounded-2xl bg-slate-100 px-4 py-3 text-slate-700 font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                                Surtir máximo
                            </button>
                            {producto.cantidad_surtida > 0 && (
                                <button
                                    onClick={() =>
                                        actualizarCantidad(producto.id, 0)
                                    }
                                    className="sm:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2 text-red-700 font-semibold hover:bg-red-100 transition-colors cursor-pointer"
                                >
                                    Vaciar surtido
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}