import { createContext } from "react";

type NavigationGuardContextType = {
    hayCambiosSinGuardar: boolean;

    setHayCambiosSinGuardar: (valor: boolean) => void;

    setGuardarCambios: (
        fn: (() => Promise<boolean>) | null
    ) => void;

    ejecutarGuardarCambios: () => Promise<boolean>;
};

export const NavigationGuardContext =
    createContext<NavigationGuardContextType | undefined>(undefined);