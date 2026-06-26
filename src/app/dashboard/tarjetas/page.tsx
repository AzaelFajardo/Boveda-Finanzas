import { getTarjetas } from "@/actions/tarjetas";
import { getMovimientos } from "@/actions/movimientos";
import { getCuentas } from "@/actions/cuentas";
import { TarjetaForm } from "@/components/tarjetas/TarjetaForm";
import { PagoTarjetaClient } from "./PagoTarjetaClient";
import { TarjetaActions } from "@/components/tarjetas/TarjetaActions";
import { serializePrisma } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, CalendarDays, AlertTriangle } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { es } from "date-fns/locale";

export const metadata = {
  title: "TARJETAS",
};

export default async function TarjetasPage() {
  const tarjetasReq = await getTarjetas();
  const tarjetasRaw = tarjetasReq.success ? tarjetasReq.data : [];

  const movimientosReq = await getMovimientos(1000);
  const movimientosRaw = movimientosReq.success ? movimientosReq.data : [];

  const cuentasReq = await getCuentas();
  const cuentasRaw = cuentasReq.success ? cuentasReq.data : [];

  const tarjetas = serializePrisma(tarjetasRaw);
  const movimientos = serializePrisma(movimientosRaw);
  const cuentas = serializePrisma(cuentasRaw);

  // Filter credit movements to calculate "deuda acumulada" based on requirements
  const movimientosCredito = movimientos?.filter(m => m.metodo_pago === "credito" && m.tipo === "egreso") || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">TARJETAS</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <TarjetaForm />
        </div>
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            {tarjetas?.map((tarjeta: any) => {
              // Determine next cut date
              const today = new Date();
              let nextCorte = new Date(today.getFullYear(), today.getMonth(), tarjeta.fecha_corte);
              if (nextCorte < today) {
                nextCorte.setMonth(nextCorte.getMonth() + 1);
              }
              
              let nextPago = new Date(today.getFullYear(), today.getMonth(), tarjeta.fecha_pago);
              if (nextPago < today) {
                nextPago.setMonth(nextPago.getMonth() + 1);
              }

              const daysToCorte = differenceInDays(nextCorte, today);
              const daysToPago = differenceInDays(nextPago, today);

              const totalDeudaManual = tarjeta.deudas?.reduce((sum: number, d: any) => sum + d.monto, 0) || 0;
              const disponible = tarjeta.limite_credito - totalDeudaManual;
              const porcentajeUso = (totalDeudaManual / tarjeta.limite_credito) * 100;

              return (
                <Card key={tarjeta.id} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-6 w-6 text-purple-600" />
                        <CardTitle className="text-xl">{tarjeta.banco.toUpperCase()}</CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={porcentajeUso > 80 ? "destructive" : "secondary"}>
                          {porcentajeUso.toFixed(1)}% USO
                        </Badge>
                        <div className="relative z-10">
                          <TarjetaActions tarjeta={tarjeta} />
                        </div>
                      </div>
                    </div>
                    <CardDescription className="sensitive-data">LIMITE: ${tarjeta.limite_credito.toLocaleString()}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="mt-4 space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground">DEUDA ACUMULADA</p>
                        <p className="text-3xl font-bold text-destructive/90 sensitive-data">${totalDeudaManual.toLocaleString()}</p>
                        <p className="text-sm text-green-600 sensitive-data">DISPONIBLE: ${disponible.toLocaleString()}</p>
                        
                        {totalDeudaManual > 0 && (
                          <PagoTarjetaClient tarjetaId={tarjeta.id} deudaActual={totalDeudaManual} cuentas={cuentas || []} />
                        )}
                      </div>

                      <div className="space-y-2 border-t pt-4">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <CalendarDays className="h-4 w-4" />
                            <span>CORTE ({tarjeta.fecha_corte})</span>
                          </div>
                          <span className={daysToCorte <= 3 ? "text-orange-500 font-medium flex items-center gap-1" : "font-medium"}>
                            {daysToCorte <= 3 && <AlertTriangle className="h-3 w-3" />}
                            {format(nextCorte, "dd MMM", { locale: es })}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <CalendarDays className="h-4 w-4" />
                            <span>PAGO ({tarjeta.fecha_pago})</span>
                          </div>
                          <span className={daysToPago <= 5 ? "text-destructive font-medium flex items-center gap-1" : "font-medium"}>
                            {daysToPago <= 5 && <AlertTriangle className="h-3 w-3" />}
                            {format(nextPago, "dd MMM", { locale: es })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {(!tarjetas || tarjetas.length === 0) && (
              <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
                SIN TARJETAS REGISTRADAS
              </div>
            )}
          </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">MOVIMIENTOS</h2>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">FECHA</TableHead>
                  <TableHead className="min-w-[150px]">DESCRIPCION</TableHead>
                  <TableHead className="text-right whitespace-nowrap">MONTO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movimientosCredito.map((m: any) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-nowrap">{format(new Date(m.fecha), "dd MMM yyyy", { locale: es })}</TableCell>
                    <TableCell>{m.descripcion ? m.descripcion.toUpperCase() : "SIN DESCRIPCION"}</TableCell>
                    <TableCell className="text-right text-destructive font-medium whitespace-nowrap sensitive-data">${Number(m.monto).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {movimientosCredito.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                      SIN MOVIMIENTOS REGISTRADOS
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </div>
  );
}
