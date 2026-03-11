import TablaStock from "../components/tablaStock";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-100 p-8">
      
      <div className="max-w-5xl mx-auto">

        <h1 className="text-5xl font-bold text-blue-400">
            Gestión de Bodega
        </h1>

        <div className="bg-white shadow rounded-lg p-6">
          <TablaStock />
        </div>

      </div>

    </div>
  );
}