import { Minus, Plus } from "lucide-react";
import { useRef } from "react";

type controlCantidad = {
    titulo: string;
    valor: number;
    setValor: React.Dispatch<React.SetStateAction<number>>;
    min: number;
    max?: number;
}

export function ControlCantidad({titulo, valor, setValor, min, max}: controlCantidad) {

    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">{titulo}</label>
            <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden shadow-sm">
                <button
                    type="button"
                    onClick={() => {
                        if (valor > min) {
                            setValor(valor -1)
                        }
                    }}
                    className="w-14 h-12 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 transition text-2xl font-bold text-gray-700 cursor-pointer flex items-center justify-center"
                >
                    <Minus className="shrink-0"/>
                </button>
                <input
                    type="number"
                    ref={inputRef}
                    onFocus={(e) => e.target.select()}
                    value={valor}
                    min={min}
                    max={max}
                    onChange={(e) => {
                        let nuevo = Number(e.target.value);
                        if (isNaN(nuevo)) nuevo = min;
                        if (nuevo < min) nuevo = min;
                        if (max !== undefined && nuevo > max)
                            nuevo = max;
                        setValor(nuevo); 
                    }}      
                    className="flex-1 min-w-0 h-12 text-center outline-none text-lg font-semibold"
                />
                <button
                    type="button"
                    onClick={() => {
                        if(max === undefined || valor < max) {
                            setValor(valor + 1);
                        }
                    }}
                    className="w-14 h-12 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 transition font-bold text-gray-700 cursor-pointer flex items-center justify-center"
                >
                    <Plus className="shrink-0"/>
                </button>
            </div>
        </div>
    )
}