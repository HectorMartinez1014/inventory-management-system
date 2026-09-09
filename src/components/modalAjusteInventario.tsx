import { useState } from "react";
import type { StockBodega } from "../types";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { Minus, Package, Plus, X } from "lucide-react";

type Props = {
    open: boolean;
    producto: StockBodega | null;
    onClose: () => void;
    onSave: () => void;
};

export default function ModalAjusteInventario({ open, producto, onClose, onSave }: Props) {
    const [tipoAjuste, setTipoAjuste] = useState<"aumentar" | "disminuir">("aumentar");
    const [cantidad, setCantidad] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [guardando, setGuardando] = useState(false);

    if (!open || !producto) return null;

    const cantidadNumerica = Number(cantidad);

    const guardarAjuste = async () => {
        if (!cantidad || cantidadNumerica <= 0) {
            toast.error("Ingresa una cantidad válida");
            return;
        }
        if (tipoAjuste === "disminuir" && cantidadNumerica > producto.stock_actual) {
            toast.error("No puedes retirar mas stock del disponible");
            return;
        }
        setGuardando(true);
        const { data: usuarioData, error: usuarioError } =
            await supabase.auth.getUser();
        if (usuarioError || !usuarioData.user) {
            toast.error("No se pudo identificar el usuario");
            setGuardando(false);
            return;
        }
        const { error } = await supabase
            .from("movimientos_inventario")
            .insert({
                usuario_id: usuarioData.user.id,
                sucursal_id: 1,
                producto_id: producto.id,
                tipo: "ajuste",
                origen: "bodega",
                cantidad: cantidadNumerica,
                signo_ajuste: tipoAjuste === "aumentar" ? 1 : -1,
                observaciones: observaciones.trim() || null,
            });
        if (error) {
            console.error("Error al guardar ajuste:", error);
            toast.error("No se pudo guardar el ajuste");
            setGuardando(false);
            return;
        }
        toast.success("Ajuste guardado correctamente");
        setCantidad("");
        setObservaciones("");
        setTipoAjuste("aumentar");
        setGuardando(false);
        onSave();
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-1 sm:py-4 ">
                    <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Inventario
                        </p>
                        <h2 className="mt-1 truncate text-lg font-bold text-gray-900">
                            Ajustar inventario
                        </h2>
                        <p className="mt-0.5 truncate text-sm text-gray-500">
                            {producto.nombre}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={guardando}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="space-y-1 sm:space-y-5 p-5">
                    <div className="flex items-center justify-between rounded-2xl border border-gray-200/70 bg-white p-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
                                <Package size={19} className="text-blue-600" />
                            </div>

                            <div>
                                <p className="text-xs font-medium text-gray-500">
                                    Stock actual
                                </p>

                                <p className="mt-0.5 text-xl font-bold text-gray-900">
                                    {producto.stock_actual}{" "}
                                    <span className="text-sm font-medium text-gray-400">
                                        {producto.unidad_stock}
                                        {producto.stock_actual !== 1 ? "s" : ""}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Tipo de ajuste
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setTipoAjuste("aumentar")}
                                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                                    tipoAjuste === "aumentar"
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                            >
                                <Plus size={18} />
                                Aumentar
                            </button>
                            <button
                                type="button"
                                onClick={() => setTipoAjuste("disminuir")}
                                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                                    tipoAjuste === "disminuir"
                                        ? "border-red-200 bg-red-50 text-red-700"
                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                            >
                                <Minus size={18} />
                                Disminuir
                            </button>
                        </div>
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Cantidad</label>
                        <input 
                            type="number"
                            min={0.01}
                            step={0.01}
                            value={cantidad}
                            onChange={(e) => setCantidad(e.target.value)}
                            placeholder="0"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Motivo / observaciones</label>
                        <textarea 
                            value={observaciones}
                            onChange={(e) => setObservaciones(e.target.value)}
                            placeholder="Ej. Diferencia encontrada en conteo físico..."
                            rows={3}
                            className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                        />
                    </div>
                    {cantidadNumerica > 0 && (
                        <div
                            className={`rounded-2xl border p-4 ${
                                tipoAjuste === "aumentar"
                                    ? "border-emerald-100 bg-emerald-50/50"
                                    : "border-red-100 bg-red-50/50"
                            }`}
                        >
                            <p className="text-xs font-medium text-gray-500">
                                Nuevo stock estimado
                            </p>

                            <p
                                className={`mt-1 text-2xl font-bold ${
                                    tipoAjuste === "aumentar"
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                }`}
                            >
                                {tipoAjuste === "aumentar"
                                    ? producto.stock_actual + cantidadNumerica
                                    : producto.stock_actual - cantidadNumerica}{" "}
                                <span className="text-sm font-medium text-gray-500">
                                    {producto.unidad_stock}
                                    {(
                                        tipoAjuste === "aumentar"
                                            ? producto.stock_actual + cantidadNumerica
                                            : producto.stock_actual - cantidadNumerica
                                    ) !== 1
                                        ? "s"
                                        : ""}
                                </span>
                            </p>
                        </div>
                    )}
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={guardando}
                            className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={() => void guardarAjuste()}
                            disabled={guardando}
                            className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                            {guardando
                                ? "Guardando..."
                                : "Guardar ajuste"
                            }
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}