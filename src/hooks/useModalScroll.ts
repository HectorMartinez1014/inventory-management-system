
import { useEffect } from "react";

let bloqueosActivos = 0;
let overflowOriginal = "";

function bloquearScroll() {
    if (bloqueosActivos === 0) {
        overflowOriginal = document.body.style.overflow;
        document.body.style.overflow = "hidden";
    }

    bloqueosActivos++;
}

function desbloquearScroll() {
    bloqueosActivos = Math.max(0, bloqueosActivos - 1);

    if (bloqueosActivos === 0) {
        document.body.style.overflow = overflowOriginal;
    }
}

export function useModalScroll(open: boolean) {
    useEffect(() => {
        if (!open) return;

        bloquearScroll();

        return () => {
            desbloquearScroll();
        };
    }, [open]);
}
