import { getDashboardStats, getGastosPorCategoria, getEvolucionMensual } from "@/actions/dashboard";
import { GastosChart } from "@/components/dashboard/GastosChart";
import { EvolucionChart } from "@/components/dashboard/EvolucionChart";

export const metadata = {
  title: "BOVEDA $",
};


export default async function DashboardPage() {
  const [stats, gastosCategoria, evolucion] = await Promise.all([
    getDashboardStats(),
    getGastosPorCategoria(),
    getEvolucionMensual(),
  ]);



  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground">DASHBOARD</h1>
      </div>
      
      {/* Indicadores */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">PATRIMONIO</p>
          <p className="text-2xl font-bold text-foreground sensitive-data">
            ${stats.patrimonio.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">DISPONIBLE</p>
          <p className="text-2xl font-bold text-emerald-500 sensitive-data">
            ${stats.disponible.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">AHORRO</p>
          <p className="text-2xl font-bold text-purple-500 sensitive-data">
            ${stats.ahorrado.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">DEUDAS</p>
          <p className="text-2xl font-bold text-destructive sensitive-data">
            ${stats.deuda.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">PRESTAMOS</p>
          <p className="text-2xl font-bold text-blue-500 sensitive-data">
            ${stats.prestado.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
          <p className="text-sm text-muted-foreground font-medium">BALANCE</p>
          <p className={`text-2xl font-bold sensitive-data ${stats.balanceMes >= 0 ? "text-emerald-500" : "text-destructive"}`}>
            {stats.balanceMes >= 0 ? "+" : ""}${stats.balanceMes.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Seccion de Graficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border h-96 lg:col-span-1 flex flex-col">
          <h3 className="text-lg font-semibold text-card-foreground mb-4">GASTOS DEL MES</h3>
          <div className="flex-1 min-h-0">
            <GastosChart data={gastosCategoria} />
          </div>
        </div>
        <div className="bg-card p-6 rounded-xl shadow-sm border border-border h-96 lg:col-span-2 flex flex-col">
          <h3 className="text-lg font-semibold text-card-foreground mb-4">EVOLUCION</h3>
          <div className="flex-1 min-h-0">
            <EvolucionChart data={evolucion} />
          </div>
        </div>
      </div>
    </div>
  );
}
