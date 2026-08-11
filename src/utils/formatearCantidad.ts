export function formatearCantidad(
    cantidad: number,
    unidadStock: string,
    unidadCompra?: string | null,
    factorCompra?: number | null,
    mostrarBase = false
) {
    const factor = factorCompra ?? 1;

    // Si no tiene presentación especial
    if (
        !unidadCompra ||
        factor <= 1 ||
        unidadCompra === unidadStock
    ) {
        return `${cantidad} ${unidadStock}${cantidad === 1 ? "" : "s"}`;
    }

    const unidadesCompra = Math.floor(cantidad / factor);
    const sobrantes = cantidad % factor;

    // Ejemplo: 8 piezas = 1 bulto
    if (cantidad === factor) {
        return mostrarBase
            ? `1 ${unidadCompra} (${cantidad} ${unidadStock}s)`
            : `1 ${unidadCompra}`;
    }

    // Ejemplo: 25 piezas = 1 caja + 5 piezas
    if (unidadesCompra > 0 && sobrantes > 0) {
        return mostrarBase
            ? `${unidadesCompra} ${unidadCompra}${unidadesCompra > 1 ? "s" : ""} + ${sobrantes} ${unidadStock}${sobrantes > 1 ? "s" : ""}`
            : `${unidadesCompra} ${unidadCompra}${unidadesCompra > 1 ? "s" : ""} + ${sobrantes} ${unidadStock}${sobrantes > 1 ? "s" : ""}`;
    }

    // Ejemplo: 40 piezas = 2 cajas
    if (unidadesCompra > 0) {
        return mostrarBase
            ? `${unidadesCompra} ${unidadCompra}${unidadesCompra > 1 ? "s" : ""} (${cantidad} ${unidadStock}s)`
            : `${unidadesCompra} ${unidadCompra}${unidadesCompra > 1 ? "s" : ""}`;
    }

    // Menor al factor
    return `${cantidad} ${unidadStock}${cantidad > 1 ? "s" : ""}`;
}