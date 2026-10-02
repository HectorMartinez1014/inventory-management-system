import { AlertTriangle, X } from "lucide-react";

type Props = {
    open: boolean;
    titulo: string;
    stockActual: number;
    unidadAnterior: string;
    stockConvertido: number;
    unidadNueva: string;
    sobrante: number;
    factorInput: string;
    requiereFactor: boolean;
    onFactorChange: (value: string) => void;
    onClose: () => void;
    onConfirm: () => void;
    cargando?: boolean;
};

export default function ModalConversion({
    open,
    titulo,
    stockActual,
    unidadAnterior,
    stockConvertido,
    unidadNueva,
    sobrante,
    factorInput,
    requiereFactor,
    onFactorChange,
    onClose,
    onConfirm,
    cargando = false,
}: Props) {
    if (!open) return null;

    const factor = Number(factorInput);

    const esConversionAUnidadMenor =
        unidadNueva === "pieza" ||
        unidadNueva === "kg" ||
        unidadNueva === "rollo";

    const esConversionDesdeUnidadMenor =
        unidadAnterior === "pieza" ||
        unidadAnterior === "kg" ||
        unidadAnterior === "rollo";

    const conversionValida =
        !requiereFactor ||
        (factorInput !== "" &&
            Number.isFinite(factor) &&
            factor > 0);

    const pluralizarUnidad = (unidad: string) => {
        switch (unidad) {
            case "pieza":
                return "piezas";

            case "rollo":
                return "rollos";

            case "caja":
                return "cajas";

            case "bulto":
                return "bultos";

            case "kg":
                return "kg";

            default:
                return unidad;
        }
    };

    const unidadAnteriorPlural =
        pluralizarUnidad(unidadAnterior);

    const unidadNuevaPlural =
        pluralizarUnidad(unidadNueva);

    const esConversionAMenor =
        unidadNueva === "pieza" ||
        unidadNueva === "rollo" ||
        unidadNueva === "kg";

    const esConversionDesdeMayor =
        unidadAnterior === "caja" ||
        unidadAnterior === "bulto";

    const multiplicaStock =
        esConversionAMenor && esConversionDesdeMayor;

    let resultado = stockConvertido;
    let sobranteCalculado = sobrante;

    if (requiereFactor && conversionValida) {
        if (
            esConversionAUnidadMenor &&
            !esConversionDesdeUnidadMenor
        ) {

            resultado = stockActual * factor;
            sobranteCalculado = 0;
        } else {

            resultado = Math.floor(stockActual / factor);
            sobranteCalculado = stockActual - resultado * factor;
        }
    }



    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !cargando
                ) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">

                {/* Encabezado */}
                <div className="flex items-start gap-4">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                        <AlertTriangle size={20} />
                    </div>

                    <div className="min-w-0">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {titulo}
                        </h2>

                        <p className="mt-1 text-sm leading-5 text-gray-500">
                            Se modificará la unidad con la que se controla
                            actualmente el inventario.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={cargando}
                        className="ml-auto shrink-0 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Stock actual */}
                <div className="mt-5 rounded-xl bg-gray-50 p-4">

                    <p className="text-sm text-gray-500">
                        Stock actual
                    </p>

                    <p className="mt-1 text-lg font-semibold text-gray-900">
                        {stockActual} {unidadAnteriorPlural}
                    </p>

                </div>

                {/* Factor */}
                {requiereFactor && (
                    <div className="mt-5">

                        <label className="block text-sm font-medium text-gray-700">
                            {multiplicaStock ? (
                                <>
                                    ¿Cuántas {unidadNuevaPlural} equivalen a 1{" "}
                                    {unidadAnterior}?
                                </>
                            ) : (
                                <>
                                    ¿Cuántas {unidadAnteriorPlural} equivalen a 1{" "}
                                    {unidadNueva}?
                                </>
                            )}
                        </label>

                        <input
                            type="number"
                            min="0.000001"
                            step="any"
                            value={factorInput}
                            onChange={(e) =>
                                onFactorChange(e.target.value)
                            }
                            disabled={cargando}
                            placeholder="Ej. 24"
                            className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:bg-gray-100"
                            autoFocus
                        />

                        <p className="mt-2 text-xs text-gray-500">
                            {multiplicaStock ? (
                                <>
                                    Ejemplo: si 1 {unidadAnterior} contiene 24{" "}
                                    {unidadNuevaPlural}, escribe 24.
                                </>
                            ) : (
                                <>
                                    Ejemplo: si 1 {unidadNueva} equivale a 24{" "}
                                    {unidadAnteriorPlural}, escribe 24.
                                </>
                            )}
                        </p>

                    </div>
                )}

                {/* Resultado */}
                <div className="mt-5 rounded-xl border border-gray-200 p-4">

                    <p className="text-sm text-gray-500">
                        Resultado de la conversión
                    </p>

                    <p className="mt-1 text-xl font-semibold text-gray-900">
                        {resultado} {unidadNuevaPlural}
                    </p>

                    {/* Sobrante */}
                    {sobranteCalculado > 0 && (
                        <div className="mt-3 rounded-lg bg-amber-50 p-3">

                            <p className="text-sm font-medium text-amber-800">
                                ⚠️ Sobrante
                            </p>

                            <p className="mt-1 text-xs text-amber-700">
                                Quedarán {sobranteCalculado}{" "}
                                {unidadAnteriorPlural} sin convertir.
                            </p>

                            <p className="mt-1 text-xs text-amber-700">
                                El stock se redondeará hacia abajo.
                            </p>

                        </div>
                    )}

                    {requiereFactor && conversionValida && (
                        <p className="mt-3 text-xs text-gray-500">
                            {multiplicaStock ? (
                                <>
                                    {stockActual} {unidadAnteriorPlural} × {factor}{" "}
                                    {unidadNuevaPlural}/{unidadAnterior} ={" "}
                                    {resultado} {unidadNuevaPlural}
                                </>
                            ) : (
                                <>
                                    {stockActual} {unidadAnteriorPlural} ÷ {factor}{" "}
                                    {unidadAnteriorPlural}/{unidadNueva} ={" "}
                                    {resultado} {unidadNuevaPlural}
                                </>
                            )}
                        </p>
                    )}

                    {!requiereFactor && sobrante > 0 && (
                        <p className="mt-2 text-xs text-gray-500">
                            El sobrante se conservará en las observaciones
                            del movimiento.
                        </p>
                    )}

                </div>

                {/* Botones */}
                <div className="mt-6 flex justify-end gap-3">

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={cargando}
                        className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={!conversionValida || cargando}
                        className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        {cargando
                            ? "Procesando..."
                            : "Convertir inventario"}
                    </button>

                </div>

            </div>
        </div>
    );
}