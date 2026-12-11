import toast from "react-hot-toast";
import type { Sucursal } from "../types";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { ClipboardPlus, X } from "lucide-react";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    abierto: boolean;
    onClose: () => void;
    onCreada: () => void;
};

export default function ModalNuevaLista({ abierto, onClose, onCreada }: Props) {
    const [sucursales, setSucursales] = useState<Sucursal[]>([]);
    const [sucursalSeleccionada, setSucursalSeleccionada] = useState<number>();
    const [creando, setCreando] = useState(false);
    const cerrarSiEsPosible = () => {
        if (!creando) {
            onClose();
        }
    };
    useEffect(() => {
        if (!abierto) return;
        const cargarSucursales = async () => {
            const { data } = await supabase
                .from("sucursales")
                .select("id, nombre")
                .neq("id", 1)
                .eq("activo", true)
                .order("nombre");
            setSucursales(data ?? []);
        };
        void cargarSucursales();
    }, [abierto]);

    const crearLista = async () => {
        if (creando) return;

        if (!sucursalSeleccionada) {
            toast.error("Selecciona una sucursal");
            return;
        }
        setCreando(true);
        try {
            // Aquí conserva tu llamada RPC y las validaciones actuales.
            const { data, error } = await supabase.rpc(
                "procesar_lista_dia",
                {
                    p_sucursal_id: sucursalSeleccionada,
                    p_creada_automaticamente: false,
                }
            );
            if (error) {
                console.error(error);
                toast.error("No fue posible crear la lista");
                return;
            }
            if (!data?.[0]?.creada) {
                toast.error("Ya existe una lista creada para esa sucursal");
                return;
            }
            toast.success("Lista creada");
            onCreada();
            onClose();
        } catch (error) {
            console.error(error);
            toast.error("Ocurrió un error inesperado al crear la lista");
        } finally {
            setCreando(false);
        }
    };

    useModalEscape(abierto, cerrarSiEsPosible, creando)
    useModalScroll(abierto);

    if (!abierto) return null;

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center"
        >
            <div className="bg-white rounded-3xl p-6 w-full max-w-md">
                <div className="flex justify-between pb-5">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-800 text-white p-2 rounded-xl flex items-center justify-center">
                            <ClipboardPlus size={30} />
                        </div>
                        <h2 className="text-xl font-bold">
                            Nueva Lista
                        </h2>
                    </div>
                    <button
                        onClick={cerrarSiEsPosible}
                        disabled={creando}
                        className="hover:bg-gray-200 hover:text-gray-800 cursor-pointer rounded-xl p-2 flex items-center justify-center"
                    >
                        <X
                            size={30} />
                    </button>
                </div>
                <p className="text-sm text-gray-500 mb-5">
                    Selecciona la sucursal para generar una nueva lista de surtido.
                </p>
                <select
                    value={sucursalSeleccionada}
                    onChange={(e) =>
                        setSucursalSeleccionada(Number(e.target.value))
                    }
                    className="cursor-pointer w-full border border-gray-300 bg-gray-50 rounded-2xl px-4 py-3 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">
                        Selecciona una sucursal
                    </option>
                    {sucursales.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.nombre}
                        </option>
                    ))}
                </select>
                <div className="flex justify-end gap-3 mt-6">
                    <button
                        onClick={cerrarSiEsPosible}
                        disabled={creando}
                        className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 transition font-medium cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={crearLista}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 transition font-semibold shadow-md cursor-pointer"
                    >
                        Crear lista
                    </button>
                </div>
            </div>
        </div>
    )
}