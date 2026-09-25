import { useCallback, useRef, useState, type ReactNode } from "react";
import { NavigationGuardContext } from "./NavigationGuardContext";

type Props = {
    children: ReactNode;
};

export function NavigationGuardProvider({ children }: Props) {
    const [hayCambiosSinGuardar, setHayCambiosSinGuardar] =
        useState(false);

    const guardarCambiosRef = useRef<(() => Promise<boolean>) | null>(null);

    const setGuardarCambios = useCallback(
        (fn: (() => Promise<boolean>) | null) => {
            guardarCambiosRef.current = fn;
        },
        []
    );

    const ejecutarGuardarCambios = useCallback(async () => {
        if (!guardarCambiosRef.current) {
            return false;
        }

        return await guardarCambiosRef.current();
    }, []);

    return (
        <NavigationGuardContext.Provider
            value={{
                hayCambiosSinGuardar,
                setHayCambiosSinGuardar,
                setGuardarCambios,
                ejecutarGuardarCambios,
            }}
        >
            {children}
        </NavigationGuardContext.Provider>
    );
}