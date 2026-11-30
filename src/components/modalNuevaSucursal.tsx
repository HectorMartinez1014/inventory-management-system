
import { type FormEvent, type Dispatch, type SetStateAction, useEffect } from "react";
import { Building2, LoaderCircle, X } from "lucide-react";
import type { FormularioSucursal } from "../types";

type Props = {
    open: boolean;
    formulario: FormularioSucursal;
    setFormulario: Dispatch<SetStateAction<FormularioSucursal>>;
    guardando: boolean;
    onClose: () => void;
    onSubmit: (e: FormEvent<HTMLFormElement>) => void;
};

export default function ModalNuevaSucursal({
    open,
    formulario,
    setFormulario,
    guardando,
    onClose,
    onSubmit,
}: Props) {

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

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-80 flex items-center justify-center bg-gray-950/50 p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !guardando) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-nueva-sucursal"
                className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            >
                <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                            <Building2 size={22} />
                        </div>
                        <div>
                            <h2
                                id="titulo-nueva-sucursal"
                                className="text-lg font-bold tracking-tight text-gray-900"
                            >
                                Nueva sucursal
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Registra un nuevo establecimiento.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={guardando}
                        onClick={onClose}
                        aria-label="Cerrar modal"
                        className="cursor-pointer rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={onSubmit}>
                    <div className="space-y-5 p-6">
                        <div>
                            <label
                                htmlFor="nueva-sucursal-nombre"
                                className="mb-2 block text-sm font-semibold text-gray-700"
                            >
                                Nombre de la sucursal
                                <span className="text-red-500"> *</span>
                            </label>
                            <input
                                id="nueva-sucursal-nombre"
                                type="text"
                                required
                                autoFocus
                                maxLength={120}
                                value={formulario.nombre}
                                onChange={(e) =>
                                    setFormulario((actual) => ({
                                        ...actual,
                                        nombre: e.target.value,
                                    }))
                                }
                                placeholder="Ej. Sucursal Centro"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="nueva-sucursal-direccion"
                                className="mb-2 block text-sm font-semibold text-gray-700"
                            >
                                Dirección
                            </label>
                            <textarea
                                id="nueva-sucursal-direccion"
                                rows={3}
                                maxLength={500}
                                value={formulario.direccion}
                                onChange={(e) =>
                                    setFormulario((actual) => ({
                                        ...actual,
                                        direccion: e.target.value,
                                    }))
                                }
                                placeholder="Calle, número, colonia..."
                                className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="nueva-sucursal-clave"
                                className="mb-2 block text-sm font-semibold text-gray-700"
                            >
                                Clave de lista
                                <span className="ml-2 font-normal text-gray-400">
                                    (Opcional)
                                </span>
                            </label>
                            <input
                                id="nueva-sucursal-clave"
                                type="text"
                                maxLength={100}
                                value={formulario.clave_lista}
                                onChange={(e) =>
                                    setFormulario((actual) => ({
                                        ...actual,
                                        clave_lista: e.target.value,
                                    }))
                                }
                                placeholder="Ej. SUC-002"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            disabled={guardando}
                            onClick={onClose}
                            className="cursor-pointer rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={guardando}
                            className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {guardando ? (
                                <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <Building2 size={17} />
                            )}
                            {guardando ? "Creando..." : "Crear sucursal"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
