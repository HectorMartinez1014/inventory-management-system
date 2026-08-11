import toast from "react-hot-toast";
import { X, Truck } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Proveedor } from "../types";
import { useState, useEffect } from "react";

type Props = {
    abierto: boolean;
    onClose: () => void;
    onSave: () => void;
    proveedor?: Proveedor | null;
}

export default function ModalProveedor({abierto, onClose, onSave, proveedor}:Props) {

    const [nombre, setNombre] = useState("");
    const [telefono, setTelefono] = useState("");
    const [email, setEmail] = useState("");
    const [guardando, setGuardando] = useState(false);

    const editando = !!proveedor;

    useEffect(() => {
        if(!abierto) return;
        setNombre(proveedor?.nombre ?? "");
        setTelefono(proveedor?.telefono ?? "");
        setEmail(proveedor?.email ?? "");
    }, [abierto, proveedor]);

    

    return(
        <div>
            <p>
                Hola
            </p>
        </div>
    )
}