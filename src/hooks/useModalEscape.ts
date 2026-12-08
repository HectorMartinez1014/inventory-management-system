
import { useEffect } from "react";

export function useModalEscape(
    open: boolean,
    onClose: () => void,
    disabled: boolean = false
) {
    useEffect(() => {
        if (!open || disabled) return;

        const manejarTecla = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose();
            }
        };

        document.addEventListener("keydown", manejarTecla);

        return () => {
            document.removeEventListener("keydown", manejarTecla);
        };
    }, [open, onClose, disabled]);
}
