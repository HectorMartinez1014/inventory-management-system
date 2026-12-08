import { useEffect, useState } from "react";
import { Package, X, Store, CalendarDays, LoaderCircle, AlertCircle, BadgeCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { StockBodega } from "../types";

interface Props {
    open: boolean;
    producto: StockBodega | null;
    onClose: () => void;
}

interface PrecioProveedor {
    producto_id: number;
    proveedor_id: number;
    proveedor: string;
    precio: number | string;
    created_at: string;
}

interface DatosConversion {
    unidad_stock: string | null;
    unidad_compra: string | null;
    factor_compra: number | string | null;
    requiere_peso: boolean;
}

const moneda = (valor: number) =>
    valor.toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN",
    });

const cantidad = (valor: number) =>
    valor.toLocaleString("es-MX", {
        maximumFractionDigits: 4,
    });

const fecha = (valor: string) =>
    new Date(valor).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

export default function ModalProveedoresProductos({ open, producto, onClose, }: Props) {

    const [precios, setPrecios] = useState<PrecioProveedor[]>([]);
    const [conversion, setConversion] = useState<DatosConversion | null>(null);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open || !producto) return;
        let cancelado = false;

        const cargarDatos = async () => {
            setCargando(true);
            setError("");
            setPrecios([]);
            setConversion(null);

            const [preciosResult, productoResult] = await Promise.all([
                supabase
                    .from("precios_proveedores_productos")
                    .select("producto_id, proveedor_id, proveedor, precio, created_at")
                    .eq("producto_id", producto.id)
                    .order("created_at", { ascending: false }),

                supabase
                    .from("productos")
                    .select("unidad_stock, unidad_compra, factor_compra, requiere_peso")
                    .eq("id", producto.id)
                    .single(),
            ]);
            if (cancelado) return;

            if (preciosResult.error || productoResult.error) {
                console.error("Error al consultar proveedores y precios:", preciosResult.error || productoResult.error);
                setError("No fue posible cargar los precios de este producto.")
            } else {
                setPrecios((preciosResult.data ?? []) as PrecioProveedor[]);
                setConversion(productoResult.data as DatosConversion);
            }
            setCargando(false);
        };
        void cargarDatos();

        return () => {
            cancelado = true;
        };
    }, [open, producto])

    if (!open || !producto) return null;

    const factor = Number(conversion?.factor_compra);
    const unidadCompra = conversion?.unidad_compra;
    const unidadStock = conversion?.unidad_stock || producto.unidad_stock;
    const requierePeso = conversion?.requiere_peso === true;

    const puedeComparar = requierePeso ||
        (Boolean(unidadCompra) && Number.isFinite(factor) && factor > 0);

    const preciosValidos = precios
        .map((item) => ({
            ...item,
            precioNumerico: Number(item.precio),
        }))
        .filter(
            (item) =>
                Number.isFinite(item.precioNumerico) &&
                item.precioNumerico > 0
        );

    const costosUnitarios = puedeComparar
        ? preciosValidos.map((item) => ({
            ...item,
            costoUnitario: requierePeso
                ? item.precioNumerico
                : item.precioNumerico / factor,
        }))
        : [];

    const costoMinimo =
        costosUnitarios.length > 0
            ? Math.min(
                ...costosUnitarios.map((item) => item.costoUnitario)
            )
            : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="titulo-proveedores-producto" className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <header className="flex items-start justify-between gap-4 border-b border-gray-100 p-5">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Store size={21} />
                        </div>
                        <div className="min-w-0">
                            <h2 id="titulo-proveedores-producto" className="text-lg font-bold text-gray-900">
                                Proveedores y precios
                            </h2>
                            <p className="mt-1 wrap-break-word text-sm text-gray-500">
                                {producto.nombre}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar modal"
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </header>
                <div className="overflow-y-auto p-5">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-gray-200 p-4">
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Package size={17} />
                                Stock actual
                            </div>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                                {cantidad(Number(producto.stock_actual))}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                {unidadStock}
                            </p>
                        </div>
                        <div className="rounded-xl border border-gray-200 p-4">
                            <p className="text-sm text-gray-500">
                                Presentación de compra
                            </p>
                            <p className="mt-2 text-lg font-bold text-gray-900">
                                {unidadCompra || "No definida"}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                {requierePeso
                                    ? "Precio y comparación por kilogramo"
                                    : puedeComparar
                                        ? `${cantidad(factor)} ${unidadStock} por unidad de compra`
                                        : "Conversión pendiente"
                                }
                            </p>
                        </div>
                    </div>
                    <div className="mb-3 mt-6 flex items-center justify-between gap-3">
                        <h3 className="font-semibold text-gray-900">
                            Precios registrados
                        </h3>
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                            {precios.length}{" "}
                            {precios.length === 1
                                ? "proveedor"
                                : "proveedores"}
                        </span>
                    </div>
                    {cargando ? (
                        <div className="flex flex-col items-center gap-3 py-12 text-gray-500">
                            <LoaderCircle size={26} className="animate-spin" />
                            <p className="text-sm">
                                Consultando precios...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                            <AlertCircle size={19} className="mt-0.5 shrink-0" />
                            {error}
                        </div>
                    ) : precios.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center">
                            <Store size={28} className="mx-auto text-gray-400" />
                            <p className="mt-3 font-medium text-gray-700">
                                Sin proveedores registrados
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                                Este producto todavía no tiene precios asociados a proveedores.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {precios.map((item) => {
                                const precio = Number(item.precio);
                                const valido = Number.isFinite(precio) && precio > 0;

                                const costoUnitario = valido && puedeComparar
                                    ? requierePeso
                                        ? precio
                                        : precio / factor
                                    : null;

                                const esMasEconomico =
                                    costoUnitario !== null &&
                                    costoMinimo !== null &&
                                    Math.abs(costoUnitario - costoMinimo) < 0.000001;

                                return (
                                    <article
                                        key={`${item.producto_id}-${item.proveedor_id}`}
                                        className={`rounded-xl border p-4 ${esMasEconomico
                                            ? "border-emerald-200 bg-emerald-50/50"
                                            : "border-gray-200"
                                            }`}
                                    >
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="min-w-0">

                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h4 className="font-semibold text-gray-900">
                                                        {item.proveedor}
                                                    </h4>
                                                    {esMasEconomico && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">
                                                            <BadgeCheck size={13} />
                                                            Menor costo unitario
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                                                    <CalendarDays size={14} />
                                                    Precio actualizado:{" "}
                                                    {fecha(item.created_at)}
                                                </p>
                                            </div>
                                            <div className="sm:text-right">
                                                {valido ? (
                                                    <p className="text-xl font-bold text-gray-900">
                                                        {moneda(precio)}
                                                    </p>
                                                ) : (
                                                    <p className="text-sm font-semibold text-amber-700">
                                                        Pendiente de confirmar
                                                    </p>
                                                )}
                                                <p className="mt-1 text-xs text-gray-500">
                                                    Por{" "}
                                                    {requierePeso
                                                        ? "kilogramo"
                                                        : unidadCompra || "unidad de compra no definida"}
                                                </p>
                                            </div>
                                        </div>
                                        {valido && costoUnitario !== null && (
                                            <div className="mt-3 border-t border-gray-200/80 pt-3">
                                                <p className="text-sm text-gray-600">
                                                    {requierePeso
                                                        ? "Costo por kilogramo"
                                                        : `Costo equivalente por ${unidadStock}`}
                                                </p>
                                                <p className="mt-1 font-semibold text-gray-900">
                                                    {moneda(costoUnitario)}
                                                </p>
                                            </div>
                                        )}
                                        {!valido && (
                                            <p className="mt-3 text-xs text-amber-700">
                                                Registra un precio válido para poder comparar este proveedor.
                                            </p>
                                        )}
                                    </article>
                                )
                            })}
                        </div>
                    )}
                    {!cargando &&
                        !error &&
                        precios.length > 0 &&
                        !puedeComparar && (
                            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                No se puede comparar el costo por unidad todavía. Revisa la unidad de compra y el factor de conversión de este producto.
                            </div>
                        )}
                </div>
                <footer className="border-t border-gray-100 bg-gray-50/70 p-4 text-right">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 cursor-pointer"
                    >
                        Cerrar
                    </button>
                </footer>
            </section>
        </div>
    )
}