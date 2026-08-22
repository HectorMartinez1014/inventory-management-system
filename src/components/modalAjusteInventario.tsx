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
        toast.success("Ajuste guardando correctamente");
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
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Ajustar inventario
                        </h2>
                        <p className="mt-0.5 text-sm text-gray-500">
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
                <div className="space-y-5 p-5">
                    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
                            <Package size={20} className="text-gray-500"/>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">
                                Stock actual
                            </p>
                            <p className="text-xl font-bold text-gray-900">
                                {producto.stock_actual}{" "}
                                <span className="text-sm font-medium text-gray-500">
                                    {producto.unidad_stock}{producto.stock_actual !== 0 ? "s" : ""}
                                </span>
                            </p>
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
                                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition cursor-pointer ${
                                    tipoAjuste === "aumentar"
                                        ? "border-gray-900 bg-gray-900 text-white"
                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                            >
                                <Plus size={18} />
                                Aumentar
                            </button>
                            <button
                                type="button"
                                onClick={() => setTipoAjuste("disminuir")}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition cursor-pointer ${
                                    tipoAjuste === "disminuir"
                                        ? "bg-gray-900 border-gray-900 text-white"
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
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Motivo / observaciones</label>
                        <textarea 
                            value={observaciones}
                            onChange={(e) => setObservaciones(e.target.value)}
                            placeholder="Ej. Diferencia encontrada en conteo físico..."
                            rows={3}
                            className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    {cantidadNumerica > 0 && (
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <p className="text-xs text-gray-500">
                                Nuevo stock estimado
                            </p>
                            <p className="mt-1 text-xl font-bold text-gray-900">
                                {tipoAjuste === "aumentar"
                                    ? producto.stock_actual + cantidadNumerica
                                    : producto.stock_actual - cantidadNumerica}{" "}
                                <span className="text-sm font-medium text-gray-500">
                                    {producto.unidad_stock}{producto.stock_actual !== 1 ? "s" : ""}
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