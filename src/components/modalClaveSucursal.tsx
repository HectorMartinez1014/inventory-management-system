
import { useState } from "react";
import { KeyRound, LoaderCircle, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    abierto: boolean;
    sucursalId: number;
    nombreSucursal: string;
    onClose: () => void;
    onValidada: () => void;
};

export default function ModalClaveSucursal({
    abierto,
    sucursalId,
    nombreSucursal,
    onClose,
    onValidada,
}: Props) {
    const [clave, setClave] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorMensaje, setErrorMensaje] = useState("");

    const cerrar = () => {
        if (loading) return;

        setClave("");
        setErrorMensaje("");
        onClose();
    };

    const validarClave = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!clave.trim()) {
            setErrorMensaje("Introduce la clave de esta sucursal.");
            return;
        }

        setLoading(true);
        setErrorMensaje("");

        try {
            const { data, error } = await supabase.rpc(
                "validar_clave_lista_sucursal",
                {
                    p_sucursal_id: sucursalId,
                    p_clave: clave.trim(),
                }
            );

            if (error) {
                console.error("Error al validar clave:", error);
                setErrorMensaje("No fue posible validar la clave. Intenta nuevamente.");
                return;
            }

            if (!data) {
                setErrorMensaje("La clave no es correcta. Verifícala e intenta nuevamente.");
                return;
            }

            onValidada();
            setClave("");
        } finally {
            setLoading(false);
        }
    };

    useModalEscape(abierto, onClose, loading);
    useModalScroll(abierto);

    if (!abierto) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <KeyRound size={20} />
                        </div>

                        <div>
                            <h2 className="font-bold text-slate-900">
                                Confirmar sucursal
                            </h2>
                            <p className="text-xs text-slate-500">
                                Verifica que estés en la lista correcta.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={cerrar}
                        disabled={loading}
                        className="cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={validarClave} className="space-y-5 p-5">
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                            Sucursal seleccionada
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                            {nombreSucursal}
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="clave-sucursal"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Clave de la sucursal
                        </label>

                        <input
                            id="clave-sucursal"
                            type="password"
                            autoComplete="off"
                            autoFocus
                            value={clave}
                            onChange={(e) => {
                                setClave(e.target.value);
                                setErrorMensaje("");
                            }}
                            placeholder="Introduce la clave"
                            disabled={loading}
                            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-50"
                        />

                        {errorMensaje && (
                            <p className="mt-2 text-sm font-medium text-red-600">
                                {errorMensaje}
                            </p>
                        )}
                    </div>

                    <div className="flex gap-3 pt-1">
                        <button
                            type="button"
                            onClick={cerrar}
                            disabled={loading}
                            className="cursor-pointer flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            disabled={loading || !clave.trim()}
                            className="cursor-pointer flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? (
                                <>
                                    <LoaderCircle size={17} className="animate-spin" />
                                    Validando...
                                </>
                            ) : (
                                "Continuar"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
