
import { Menu, Package } from "lucide-react";

type Props = {
    onOpen: () => void;
};

export default function TopBar({ onOpen }: Props) {
    return (
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden">
            <div className="flex h-full items-center justify-between px-4 md:px-6">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onOpen}
                        className="cursor-pointer rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
                        aria-label="Abrir menú"
                    >
                        <Menu size={22} />
                    </button>

                    <div className="flex items-center gap-3">
                        <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white sm:flex">
                            <Package size={19} />
                        </div>

                        <div>
                            <h1 className="text-base font-semibold text-slate-800">
                                Bodega
                            </h1>
                            <p className="hidden text-xs text-slate-500 sm:block">
                                Sistema de inventario
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
