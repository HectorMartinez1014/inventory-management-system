
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Store, Plus, Search, Pencil, MapPin, Power, LoaderCircle, Building2, CheckCircle2, CircleSlash } from "lucide-react";
import ModalConfirmar from "./modalConfirmacion";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import type { SucursalF, FormularioSucursal } from "../types";
import ModalNuevaSucursal from "./modalNuevaSucursal";
import ModalEditarSucursal from "./modalEditarSucursal";

const FORMULARIO_VACIO: FormularioSucursal = {
    nombre: "",
    direccion: "",
    clave_lista: "",
};

export default function GestionSucursales() {
    const [sucursales, setSucursales] = useState<SucursalF[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [cambiandoEstado, setCambiandoEstado] = useState<number | null>(null);
    const [sucursalPendiente, setSucursalPendiente] = useState<SucursalF | null>(null);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [sucursalEditando, setSucursalEditando] =
        useState<SucursalF | null>(null);
    const [formulario, setFormulario] =
        useState<FormularioSucursal>(FORMULARIO_VACIO);

    const obtenerSucursales = async () => {
        setLoading(true);

        const { data, error } = await supabase
            .from("sucursales")
            .select("id, nombre, direccion, clave_lista, created_at, activo")
            .neq("id", 1)
            .order("nombre");

        if (error) {
            console.error("Error al obtener sucursales:", error);
            toast.error("No se pudieron cargar las sucursales");
            setLoading(false);
            return;
        }

        setSucursales((data ?? []) as SucursalF[]);
        setLoading(false);
    };

    useEffect(() => {
        void obtenerSucursales();
    }, []);

    const sucursalesFiltradas = sucursales.filter((sucursal) => {
        const termino = busqueda.trim().toLowerCase();

        return (
            sucursal.nombre.toLowerCase().includes(termino) ||
            (sucursal.direccion ?? "").toLowerCase().includes(termino) ||
            (sucursal.clave_lista ?? "").toLowerCase().includes(termino)
        );
    });

    const abrirNuevaSucursal = () => {
        setSucursalEditando(null);
        setFormulario(FORMULARIO_VACIO);
        setModalAbierto(true);
    };

    const abrirEdicion = (sucursal: SucursalF) => {
        if (sucursal.id === 1) {
            toast.error("La bodega principal no se puede editar aquí");
            return;
        }

        setSucursalEditando(sucursal);
        setFormulario({
            nombre: sucursal.nombre,
            direccion: sucursal.direccion ?? "",
            clave_lista: sucursal.clave_lista ?? "",
        });
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        if (guardando) return;

        setModalAbierto(false);
        setSucursalEditando(null);
        setFormulario(FORMULARIO_VACIO);
    };

    const guardarSucursal = async (
        e:  FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        const nombre = formulario.nombre.trim();

        if (!nombre) {
            toast.error("El nombre de la sucursal es obligatorio");
            return;
        }

        if (sucursalEditando?.id === 1) {
            toast.error("La bodega principal no se puede modificar");
            return;
        }

        setGuardando(true);

        const datos = {
            nombre,
            direccion: formulario.direccion.trim() || null,
            clave_lista: formulario.clave_lista.trim() || null,
        };

        try {
            if (sucursalEditando) {
                const { data, error } = await supabase
                    .from("sucursales")
                    .update(datos)
                    .eq("id", sucursalEditando.id)
                    .neq("id", 1)
                    .select("id");

                if (error) throw error;

                if (!data?.length) {
                    throw new Error(
                        "No se pudo actualizar la sucursal. Verifica los permisos."
                    );
                }

                toast.success("Sucursal actualizada");
            } else {
                const { error } = await supabase
                    .from("sucursales")
                    .insert({
                        ...datos,
                        activo: true,
                    });

                if (error) throw error;

                toast.success("Sucursal creada correctamente");
            }

            setModalAbierto(false);
            setSucursalEditando(null);
            setFormulario(FORMULARIO_VACIO);
            await obtenerSucursales();
        } catch (error) {
            console.error("Error al guardar sucursal:", error);
            toast.error(
                error instanceof Error
                    ? error.message
                    : "No se pudo guardar la sucursal"
            );
        } finally {
            setGuardando(false);
        }
    };

    const cambiarEstado = (sucursal: SucursalF) => {
        if (sucursal.id === 1) {
            toast.error("La bodega principal no se puede modificar aquí");
            return;
        }
        setSucursalPendiente(sucursal);
    }

    const confirmarCambioEstado = async () => {
        if (!sucursalPendiente) return;

        const sucursal = sucursalPendiente;
        const nuevoEstado = !sucursal.activo;

        setCambiandoEstado(sucursal.id);

        try {
            const { data, error } = await supabase
                .from("sucursales")
                .update({ activo: nuevoEstado })
                .eq("id", sucursal.id)
                .neq("id", 1)
                .select("id");

            if (error) throw error;

            if (!data?.length) {
                throw new Error("No se pudo cambiar el estado. Verifica los permisos.");
            }
            toast.success(nuevoEstado ? "Sucursal activada correctamente" : "Sucursal desactivada correctamente");
            setSucursalPendiente(null);
            await obtenerSucursales();
        } catch (error) {
            console.error("Error al cambiar el estado:", error);
            toast.error(error instanceof Error ? error.message : "No se pudo cambiar el estado");
        } finally {
            setCambiandoEstado(null);
        }
    };

    const activas = sucursales.filter((s) => s.activo).length;
    const inactivas = sucursales.length - activas;

    return (
        <section className="space-y-6"> 
            <div className="space-y-6">
                <div className="flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                            <Building2 size={27} strokeWidth={1.8} />
                        </div>

                        <div>
                            <h2 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                                Sucursales
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Administra los establecimientos y su estado operativo.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={abrirNuevaSucursal}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
                    >
                        <Plus size={19} />
                        Nueva sucursal
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">
                                Total de sucursales
                            </p>
                            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                                <Building2 size={19} />
                            </div>
                        </div>
                        <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                            {sucursales.length}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Establecimientos registrados
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">Activas</p>
                            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                                <CheckCircle2 size={19} />
                            </div>
                        </div>
                        <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                            {activas}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Sucursales operativas
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">Inactivas</p>
                            <div className="rounded-xl bg-gray-100 p-2.5 text-gray-600">
                                <CircleSlash size={19} />
                            </div>
                        </div>
                        <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                            {inactivas}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Sucursales deshabilitadas
                        </p>
                    </div>
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
                <div className="border-b border-gray-100 bg-white p-4 sm:p-5">
                    <div className="relative max-w-md">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar sucursal..."
                            className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 p-10 text-gray-500">
                        <LoaderCircle size={20} className="animate-spin" />
                        Cargando sucursales...
                    </div>
                ) : sucursalesFiltradas.length === 0 ? (
                    <div className="p-10 text-center">
                        <Store
                            size={36}
                            className="mx-auto mb-3 text-gray-300"
                        />
                        <p className="font-medium text-gray-700">
                            No hay sucursales para mostrar
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                            Prueba otra búsqueda o registra una nueva sucursal.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full">
                                <thead className="bg-gray-50/80">
                                    <tr className="text-left text-sm text-gray-600">
                                        <th className="px-5 py-4 font-semibold">
                                            Sucursal
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Clave de lista
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Estado
                                        </th>
                                        <th className="px-5 py-4 text-right font-semibold">
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sucursalesFiltradas.map((sucursal) => (
                                        <tr
                                            key={sucursal.id}
                                            className="border-t border-gray-100 transition-colors hover:bg-blue-50/30"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-start gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <Store size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-800">
                                                            {sucursal.nombre}
                                                        </p>
                                                        <p className="mt-1 flex items-start gap-1 text-sm text-gray-500">
                                                            <MapPin
                                                                size={14}
                                                                className="mt-0.5 shrink-0"
                                                            />
                                                            {sucursal.direccion ||
                                                                "Sin dirección"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-sm text-gray-600">
                                                {sucursal.clave_lista || "—"}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                                                        sucursal.activo
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {sucursal.activo
                                                        ? "Activa"
                                                        : "Inactiva"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            abrirEdicion(sucursal)
                                                        }
                                                        title="Editar sucursal"
                                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl  hover:bg-blue-50 text-blue-700 cursor-pointer"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            cambiandoEstado ===
                                                            sucursal.id
                                                        }
                                                        onClick={() =>
                                                            void cambiarEstado(
                                                                sucursal
                                                            )
                                                        }
                                                        title={
                                                            sucursal.activo
                                                                ? "Desactivar sucursal"
                                                                : "Activar sucursal"
                                                        }
                                                        className={`flex h-11 w-11 items-center justify-center rounded-lg transition disabled:opacity-50 cursor-pointer ${
                                                            sucursal.activo
                                                                ? "text-red-600 hover:bg-red-50"
                                                                : "text-green-600 hover:bg-green-50"
                                                        }`}
                                                    >
                                                        {cambiandoEstado ===
                                                        sucursal.id ? (
                                                            <LoaderCircle
                                                                size={17}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <Power size={17} />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="space-y-3 p-4 md:hidden">
                            {sucursalesFiltradas.map((sucursal) => (
                                <div
                                    key={sucursal.id}
                                    className="rounded-xl border border-gray-200 p-4"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                            <Store size={21} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-gray-800">
                                                {sucursal.nombre}
                                            </p>
                                            <p className="mt-1 text-sm text-gray-500">
                                                {sucursal.direccion ||
                                                    "Sin dirección"}
                                            </p>
                                            <p className="mt-1 text-sm text-gray-500">
                                                Clave: {sucursal.clave_lista || "—"}
                                            </p>
                                            <span
                                                className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                                                    sucursal.activo
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                            >
                                                {sucursal.activo
                                                    ? "Activa"
                                                    : "Inactiva"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                abrirEdicion(sucursal)
                                            }
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            <Pencil size={16} />
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={
                                                cambiandoEstado === sucursal.id
                                            }
                                            onClick={() =>
                                                void cambiarEstado(sucursal)
                                            }
                                            className={`flex flex-1 items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium disabled:opacity-50 ${
                                                sucursal.activo
                                                    ? "border-red-200 text-red-600 hover:bg-red-50"
                                                    : "border-green-200 text-green-600 hover:bg-green-50"
                                            }`}
                                        >
                                            <Power size={16} />
                                            {sucursal.activo
                                                ? "Desactivar"
                                                : "Activar"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            <ModalNuevaSucursal
                open={modalAbierto && sucursalEditando === null}
                formulario={formulario}
                setFormulario={setFormulario}
                guardando={guardando}
                onClose={cerrarModal}
                onSubmit={guardarSucursal}
            />

            <ModalEditarSucursal
                open={modalAbierto && sucursalEditando !== null}
                nombreSucursal={sucursalEditando?.nombre ?? ""}
                formulario={formulario}
                setFormulario={setFormulario}
                guardando={guardando}
                onClose={cerrarModal}
                onSubmit={guardarSucursal}
            />

            <ModalConfirmar
                open={sucursalPendiente !== null}
                titulo={
                    sucursalPendiente?.activo
                        ? "¿Desactivar sucursal?"
                        : "¿Activar sucursal?"
                }
                mensaje={
                    sucursalPendiente?.activo
                        ? `La sucursal "${sucursalPendiente.nombre}" quedará deshabilitada. Su información histórica se conservará.`
                        : `La sucursal "${sucursalPendiente?.nombre}" volverá a estar activa.`
                }
                textoConfirmar={
                    sucursalPendiente?.activo
                        ? "Sí, desactivar"
                        : "Sí, activar"
                }
                cargando={
                    sucursalPendiente !== null &&
                    cambiandoEstado === sucursalPendiente.id
                }
                onClose={() => {
                    if (cambiandoEstado === null) {
                        setSucursalPendiente(null);
                    }
                }}
                onConfirm={() => void confirmarCambioEstado()}
            />

            <ModalConfirmar
                open={sucursalPendiente !== null}
                titulo={
                    sucursalPendiente?.activo
                        ? "¿Desactivar sucursal?"
                        : "¿Activar sucursal?"
                }
                mensaje={
                    sucursalPendiente?.activo
                        ? `La sucursal "${sucursalPendiente.nombre}" quedará deshabilitada. Su información histórica se conservará.`
                        : `La sucursal "${sucursalPendiente?.nombre}" volverá a estar activa.`
                }
                textoConfirmar={
                    sucursalPendiente?.activo
                        ? "Sí, desactivar"
                        : "Sí, activar"
                }
                tipo={sucursalPendiente?.activo ? "peligro" : "positivo"}
                cargando={
                    sucursalPendiente !== null &&
                    cambiandoEstado === sucursalPendiente.id
                }
                onClose={() => {
                    if (cambiandoEstado === null) {
                        setSucursalPendiente(null);
                    }
                }}
                onConfirm={() => void confirmarCambioEstado()}
            />
        </section>
    );
}
