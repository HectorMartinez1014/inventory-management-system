import type { GananciaMensual } from "./gananciaMensual";
import type { Sucursal } from "./sucursal"

export type RegistroSucursal = {
    sucursal: Sucursal;
    registro: GananciaMensual | null;
};