import { useContext } from "react";
import { NavigationGuardContext } from "./NavigationGuardContext";

export function useNavigationGuard() {
    const context = useContext(NavigationGuardContext);

    if (!context) {
        throw new Error(
            "useNavigationGuard debe utilizarse dentro de NavigationGuardProvider"
        );
    }

    return context;
}