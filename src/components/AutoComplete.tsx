import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props<T> = {
    items: T[];
    value: T | null;
    onChange: (item: T | null) => void;
    getLabel: (item: T) => string;
    placeholder?: string;
}

export default function Autocomplete<T>({ items, value, onChange, getLabel, placeholder = "Buscar..." }: Props<T>) {
    const [texto, setTexto] = useState("");
    const [abierto, setAbierto] = useState(false);

    const contenedorRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (value) {
            setTexto(getLabel(value));
        } else {
            setTexto("");
        }
    }, [value, getLabel])

    useEffect (() => {
        const clickFuera = (e: MouseEvent) => {
            if (
                contenedorRef.current &&
                !contenedorRef.current.contains(e.target as Node)
            ) {
                setAbierto(false);
            }
        };
        document.addEventListener("mousedown", clickFuera);
        return () =>
            document.removeEventListener(
                "mousedown",
                clickFuera
            );
    }, []);
    
    const textoBusqueda = texto
        .toLowerCase()
        .trim();

    const palabras = textoBusqueda
        .split(/\s+/)
        .filter(Boolean);

    const filtrados = items.filter((item) => {
        const nombre = getLabel(item).toLowerCase();
        return palabras.every((p) =>
            nombre.includes(p)
        );
    });

    return (
        <div className="relative" ref={contenedorRef}>
            <input
                value={texto}
                placeholder={placeholder}
                className="mt-1 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                onChange={(e) => {
                    setTexto(e.target.value);
                    setAbierto(true);
                    if (value) {
                        onChange(null);
                    }
                }}
                onFocus={() => setAbierto(true)}
            />
            {
                value &&
                <button
                    type="button"
                    className="absolute right-3 top-3.5 text-gray-400 hover:text-red-500 cursor-pointer"
                    onClick={() => {
                        onChange(null);
                        setTexto("");
                    }}
                >
                    <X className="font-bold"/>
                </button>
            }
            {
                abierto &&
                filtrados.length > 0 &&
                (
                    <div className="absolute z-50 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {
                            filtrados.map((item, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    className="w-full text-left px-3 py-2 hover:bg-blue-100 cursor-pointer"
                                    onClick={() => {
                                        onChange(item);
                                        setTexto(getLabel(item));
                                        setAbierto(false);
                                    }}  
                                >
                                    {getLabel(item)}
                                </button>
                            ))
                        }
                    </div>
                )
            }
        </div>
    );
        
}