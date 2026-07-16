import { Menu } from "lucide-react";

type Props = {
    onOpen: () => void; 
}

export default function TopBar({onOpen}: Props) {
    return (
        <header className="lg:hidden h-16 bg-white border-b flex items-center px-4 shadow-sm sticky top-0 z-30">
            <button
                onClick={onOpen}
                className="p-2 rounded-lg hover:bg-gray-100"
            >
                <Menu size={24}/>
            </button>
            <h1 className="ml-4 font-bold text-lg">
                Bodega
            </h1>
        </header>
    )
}