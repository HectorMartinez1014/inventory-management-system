import type { Producto } from "./producto";

export type ItemLista = {
    id: number;
    cantidad: number;
    producto: Producto;
}