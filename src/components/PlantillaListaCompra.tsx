import { forwardRef } from "react";
import {
    ShoppingCart,
    Store,
    CalendarDays,
    Package,
} from "lucide-react";
import type {
    DetalleListaCompra,
    HistorialListasCompras,
} from "../types";

type Props = {
    lista: HistorialListasCompras;
    detalles: DetalleListaCompra[];
    parte?: number;
    totalPartes?: number;
    tipoPagina?: TipoPagina;
};

type TipoPagina = "unica" | "primera" | "intermedia" | "ultima";

const PlantillaListaCompra = forwardRef<HTMLDivElement, Props>(
    ({ lista, detalles, parte = 1, totalPartes = 1, tipoPagina = "unica" }, ref) => {



        const fecha = new Date(
            lista.fecha_generacion
        ).toLocaleDateString("es-MX", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });

        const mostrarEncabezado =
            tipoPagina === "unica" || tipoPagina === "primera";

        const mostrarFooter =
            tipoPagina === "unica" || tipoPagina === "ultima";

        const mostrarResumen =
            tipoPagina === "unica" || tipoPagina === "ultima";

        return (
            <div
                ref={ref}
                className="w-[900px] overflow-hidden bg-white font-sans text-slate-900"
            >
                {mostrarEncabezado && (
                    <div className="relative overflow-hidden bg-slate-900 px-10 py-7 text-white">
                        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-blue-500/20" />

                        <div className="relative flex items-center gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                                <ShoppingCart size={30} />
                            </div>

                            <div>
                                <h1 className="text-3xl font-bold tracking-tight">
                                    LISTA DE COMPRA
                                </h1>

                                <p className="mt-1 text-base text-slate-300">
                                    Pedido de productos
                                </p>
                            </div>
                        </div>
                    </div>
                )}
                <div className="px-10 py-5">
                    {mostrarEncabezado && (
                        <>
                            <div className="grid grid-cols-2 gap-10">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                                        <Store
                                            size={21}
                                            className="text-slate-700"
                                        />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Proveedor
                                        </p>

                                        <p className="truncate text-base font-semibold text-slate-900">
                                            {lista.proveedor_nombre}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                                        <CalendarDays
                                            size={21}
                                            className="text-slate-700"
                                        />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Fecha
                                        </p>

                                        <p className="truncate text-base font-semibold text-slate-900">
                                            {fecha}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-100 px-5 py-3.5">

                                <div>
                                    <p className="text-xs font-medium text-slate-500">
                                        Lista de compra
                                    </p>

                                    <p className="mt-0.5 text-xl font-bold text-slate-900">
                                        #{lista.id}
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                    {totalPartes > 1 && (
                            <div className="mb-3 flex justify-end">
                                <span className="text-xs font-medium text-slate-400">
                                    Página {parte} de {totalPartes}
                                </span>
                            </div>
                        )}
                    <div className="overflow-hidden rounded-2xl border border-slate-200">
                        <div className="grid grid-cols-[1fr_190px] items-center bg-slate-900 px-5 py-3">
                            <span className="text-xs font-semibold uppercase tracking-wide text-white">
                                Producto
                            </span>

                            <span className="text-right text-xs font-semibold uppercase tracking-wide text-white">
                                Cantidad
                            </span>
                        </div>

                        {detalles.map((producto) => (
                            <div
                                key={producto.id}
                                className="grid grid-cols-[1fr_190px] items-center border-t border-slate-200 px-5 py-2"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                        <Package
                                            size={16}
                                            className="text-slate-700"
                                        />
                                    </div>

                                    <span className="break-words text-sm font-medium text-slate-900">
                                        {producto.nombre_producto}
                                    </span>
                                </div>

                                <div className="text-right">
                                    <span className="text-base font-bold text-slate-900">
                                        {Number(
                                            producto.cantidad
                                        ).toLocaleString("es-MX")}
                                    </span>

                                    <span className="ml-1.5 text-xs text-slate-500">
                                        {producto.unidad_compra}{producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : ""}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                    {mostrarResumen && (

                        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-100 px-5 py-3.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
                                <Package
                                    size={21}
                                    className="text-slate-700"
                                />
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    Productos en esta lista
                                </p>

                                <p className="text-base font-bold text-slate-900">
                                    {detalles.length}{" "}
                                    {detalles.length === 1
                                        ? "producto"
                                        : "productos"}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {mostrarFooter && (
                    <div className="bg-slate-900 px-10 py-4 text-center">
                        <p className="text-sm font-medium text-white">
                            Gracias por tu pedido
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Esperamos que tengas un excelente día.
                        </p>
                    </div>
                )}
            </div>
        );
    }
);

PlantillaListaCompra.displayName = "PlantillaListaCompra";

export default PlantillaListaCompra;