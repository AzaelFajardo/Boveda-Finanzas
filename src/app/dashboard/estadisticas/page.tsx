import { getMovimientos } from "@/actions/movimientos";
import { getCategorias } from "@/actions/categorias";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { ExploradorMensual } from "@/components/estadisticas/ExploradorMensual";
import { MetricasPeriodicas } from "@/components/estadisticas/MetricasPeriodicas";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { serializePrisma } from "@/lib/utils";

export const metadata = {
  title: "ESTADISTICAS",
};

export default async function EstadisticasPage() {
  const [movRes, catRes] = await Promise.all([
    getMovimientos(5000), // Get a large sample for reports
    getCategorias()
  ]);

  const movimientosRaw = movRes.success ? movRes.data : [];
  const categoriasRaw = catRes.success ? catRes.data : [];

  const movimientos = serializePrisma(movimientosRaw);
  const categorias = serializePrisma(categoriasRaw);

  // Agrupar por mes
  const mesesStats = (movimientos || []).reduce((acc: any, mov: any) => {
    if (mov.tipo === "transferencia") return acc; // ignorar transferencias para balance real
    
    const mes = format(new Date(mov.fecha), "MMMM yyyy", { locale: es });
    if (!acc[mes]) {
      acc[mes] = { ingresos: 0, egresos: 0, balance: 0, mesLabel: mes };
    }
    
    if (mov.tipo === "ingreso") {
      acc[mes].ingresos += mov.monto;
      acc[mes].balance += mov.monto;
    } else if (mov.tipo === "egreso") {
      acc[mes].egresos += mov.monto;
      acc[mes].balance -= mov.monto;
    }
    
    return acc;
  }, {});

  const dataMeses = Object.values(mesesStats);

  // Agrupar gastos por categoria en el periodo completo
  const gastosPorCategoria = (movimientos || []).reduce((acc: any, mov: any) => {
    if (mov.tipo !== "egreso" || !mov.categoria_id) return acc;
    acc[mov.categoria_id] = (acc[mov.categoria_id] || 0) + mov.monto;
    return acc;
  }, {});

  const categoriasData = (categorias || [])
    .map((c: any) => ({
      nombre: c.nombre,
      color: c.color,
      total: gastosPorCategoria[c.id] || 0
    }))
    .filter(c => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const totalHistoricoEgresos = categoriasData.reduce((sum, c) => sum + c.total, 0);

  // TODO: Add yearly summary as requested
  const yearlyStats = (movimientos || []).reduce((acc: any, mov: any) => {
     if (mov.tipo === "transferencia") return acc; // ignorar transferencias para balance real
    
    const año = format(new Date(mov.fecha), "yyyy", { locale: es });
    if (!acc[año]) {
      acc[año] = { ingresos: 0, egresos: 0, balance: 0, yearLabel: año };
    }
    
    if (mov.tipo === "ingreso") {
      acc[año].ingresos += mov.monto;
      acc[año].balance += mov.monto;
    } else if (mov.tipo === "egreso") {
      acc[año].egresos += mov.monto;
      acc[año].balance -= mov.monto;
    }
    
    return acc;
  }, {});
  
  const dataAnios = Object.values(yearlyStats).sort((a: any, b: any) => parseInt(b.yearLabel) - parseInt(a.yearLabel));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <BarChart3 className="h-8 w-8 text-blue-500" />
          ESTADISTICAS
        </h1>
      </div>

      <Tabs defaultValue="diario" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="diario">SEMANAL</TabsTrigger>
          <TabsTrigger value="historico">HISTORICO</TabsTrigger>
        </TabsList>

        <TabsContent value="diario">
          <MetricasPeriodicas movimientos={movimientos || []} />
        </TabsContent>

        <TabsContent value="historico" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>MENSUAL</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>MES</TableHead>
                  <TableHead className="text-right text-emerald-500">INGRESOS</TableHead>
                  <TableHead className="text-right text-destructive">EGRESOS</TableHead>
                  <TableHead className="text-right">BALANCE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataMeses.map((m: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="uppercase font-medium">{m.mesLabel}</TableCell>
                    <TableCell className="text-right text-emerald-500/90">${m.ingresos.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-destructive/90">${m.egresos.toLocaleString()}</TableCell>
                    <TableCell className={`text-right font-bold ${m.balance >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>
                      ${m.balance.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
                {dataMeses.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground uppercase text-xs tracking-wider">
                      NO HAY DATOS SUFICIENTES
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>DISTRIBUCION</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoriasData.map((c: any, i: number) => {
                const porcentaje = ((c.total / totalHistoricoEgresos) * 100).toFixed(1);
                return (
                  <div key={i} className="flex items-center justify-between border-b border-zinc-800 pb-2 last:border-0 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color || '#555' }} />
                      <span className="uppercase">{c.nombre}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${c.total.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{porcentaje}%</p>
                    </div>
                  </div>
                )
              })}
              {categoriasData.length === 0 && (
                <div className="py-6 text-center text-muted-foreground uppercase text-xs tracking-wider">
                  NO HAY GASTOS REGISTRADOS.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>ANUAL</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>AÑO</TableHead>
                  <TableHead className="text-right text-emerald-500">INGRESOS</TableHead>
                  <TableHead className="text-right text-destructive">EGRESOS</TableHead>
                  <TableHead className="text-right">BALANCE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataAnios.map((a: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="uppercase font-medium">{a.yearLabel}</TableCell>
                    <TableCell className="text-right text-emerald-500/90">${a.ingresos.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-destructive/90">${a.egresos.toLocaleString()}</TableCell>
                    <TableCell className={`text-right font-bold ${a.balance >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>
                      ${a.balance.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
                {dataAnios.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground uppercase text-xs tracking-wider">
                      NO HAY DATOS SUFICIENTES
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

          <ExploradorMensual />
        </TabsContent>
      </Tabs>
    </div>
  );
}
