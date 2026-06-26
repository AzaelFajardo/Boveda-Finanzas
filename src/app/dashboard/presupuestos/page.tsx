import { getCategorias } from "@/actions/categorias";
import { getMovimientos } from "@/actions/movimientos";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PieChart, AlertCircle, Target } from "lucide-react";
import { PresupuestosClient } from "./PresupuestosClient";

export const metadata = {
  title: "PRESUPUESTOS",
};

export default async function PresupuestosPage() {
  const [catRes, movRes] = await Promise.all([
    getCategorias(),
    getMovimientos(1000)
  ]);

  const categorias = catRes.success ? catRes.data : [];
  const movimientos = movRes.success ? movRes.data : [];

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // Filtrar solo egresos de este mes
  const egresosMes = (movimientos || []).filter((m: any) => {
    if (m.tipo !== "egreso") return false;
    const mDate = new Date(m.fecha);
    return mDate.getMonth() === currentMonth && mDate.getFullYear() === currentYear;
  });

  // Agrupar egresos por categoria
  const gastosPorCategoria = egresosMes.reduce((acc: any, curr: any) => {
    if (curr.categoria_id) {
      acc[curr.categoria_id] = (acc[curr.categoria_id] || 0) + curr.monto;
    }
    return acc;
  }, {});

  // Solo mostrar categorias que tengan presupuesto configurado o tengan gastos
  const categoriasMostradas = (categorias || []).filter((c: any) => c.presupuesto_mensual > 0 || gastosPorCategoria[c.id] > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">PRESUPUESTOS</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(categorias || []).map((categoria: any) => {
          const gastado = gastosPorCategoria[categoria.id] || 0;
          const presupuesto = categoria.presupuesto_mensual || 0;
          
          let progreso = 0;
          if (presupuesto > 0) {
            progreso = (gastado / presupuesto) * 100;
          } else if (gastado > 0) {
            progreso = 100; // si no hay presupuesto pero hay gasto, esta excedido visualmente
          }

          let colorProgress = "hsl(var(--primary))";
          let alertMsg = null;
          
          if (presupuesto > 0) {
            if (gastado > presupuesto) {
              colorProgress = "#ef4444"; // red-500
              alertMsg = "Presupuesto excedido";
            } else if (gastado === presupuesto) {
              colorProgress = "#f97316"; // orange-500
              alertMsg = "Presupuesto alcanzado";
            } else if (progreso >= 80) {
              colorProgress = "#f97316"; // orange-500
              alertMsg = "Cerca del límite";
            } else {
              colorProgress = "#10b981"; // emerald-500
            }
          } else {
             colorProgress = "#71717a"; // zinc-500
             alertMsg = "Sin presupuesto límite";
          }

          const porcentaje = Math.min(progreso, 100).toFixed(1);

          return (
            <Card key={categoria.id} className={`relative overflow-hidden ${progreso >= 100 && presupuesto > 0 ? 'border-red-500/50 shadow-sm shadow-red-500/20' : ''}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-muted rounded-lg" style={{ color: categoria.color || 'currentColor' }}>
                      <PieChart className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-lg">{categoria.nombre}</CardTitle>
                  </div>
                  <PresupuestosClient categoriaId={categoria.id} currentPresupuesto={presupuesto} categoriaNombre={categoria.nombre} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="mt-4 space-y-4">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-sm text-muted-foreground">GASTADO</p>
                      <p className={`text-2xl font-bold ${gastado > presupuesto && presupuesto > 0 ? 'text-destructive' : ''}`}>
                        ${gastado.toLocaleString()}
                      </p>
                    </div>
                    {presupuesto > 0 && (
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">LIMITE</p>
                        <p className="font-medium">${presupuesto.toLocaleString()}</p>
                      </div>
                    )}
                  </div>

                  {presupuesto > 0 ? (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-muted-foreground font-medium">
                        <span>{porcentaje}%</span>
                        {alertMsg && (
                          <span className={gastado > presupuesto ? "text-destructive flex items-center gap-1" : "text-orange-500 flex items-center gap-1"}>
                            <AlertCircle className="h-3 w-3" /> {alertMsg}
                          </span>
                        )}
                      </div>
                      {/* Forzamos el color del progress bar sobreescribiendo */}
                      <Progress value={Math.min(progreso, 100)} className="h-2" style={{ "--progress-color": colorProgress } as React.CSSProperties} />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted p-2 rounded-md">
                      <Target className="h-4 w-4" /> Configura un presupuesto para ver el progreso.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {!(categorias || []).length && (
          <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
            No tienes categorías registradas aún.
          </div>
        )}
      </div>
    </div>
  );
}
