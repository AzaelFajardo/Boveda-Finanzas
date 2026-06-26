import { getPrestamos } from "@/actions/prestamos";
import { getCuentas } from "@/actions/cuentas";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Phone, Calendar, Banknote } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { PrestamosClient } from "./PrestamosClient";
import { PrestamoActions } from "@/components/prestamos/PrestamoActions";
import { serializePrisma } from "@/lib/utils";
import { getDefaultAccount } from "@/actions/settings";

export const metadata = {
  title: "PRESTAMOS",
};

export default async function PrestamosPage() {
  const [req, cuentasReq, defaultAccountRes] = await Promise.all([
    getPrestamos(),
    getCuentas(),
    getDefaultAccount(),
  ]);

  const prestamosRaw = req.success ? req.data : [];
  const cuentasRaw = cuentasReq.success ? cuentasReq.data : [];
  const defaultAccountId = defaultAccountRes.success ? defaultAccountRes.cuentaDefaultId : null;

  const prestamos = serializePrisma(prestamosRaw) || [];
  const cuentas = serializePrisma(cuentasRaw) || [];

  const misPrestamos = prestamos.filter((p: any) => p.tipo === "me_deben");
  const misDeudas = prestamos.filter((p: any) => p.tipo === "yo_debo");

  const renderList = (items: any[], tipo: "me_deben" | "yo_debo") => {
    const isDeuda = tipo === "yo_debo";

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {items.filter((item: any) => item.estado !== "liquidado").map((item: any) => {
            const totalAbonado = item.abonos?.reduce((sum: number, a: any) => sum + a.monto, 0) || 0;
            const restante = item.monto - totalAbonado;
            
            let estadoColor = "secondary";
            if (item.estado === "pendiente") estadoColor = "destructive";
            if (item.estado === "parcial") estadoColor = "default";
            if (item.estado === "liquidado") estadoColor = "secondary";

            return (
              <Card key={item.id} className="relative overflow-hidden hover:shadow-lg transition-all duration-300">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      {isDeuda ? <Banknote className="h-5 w-5 text-purple-500" /> : <Users className="h-5 w-5 text-emerald-500" />}
                      <CardTitle className="text-xl">{item.persona}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={estadoColor as any} className={item.estado === "liquidado" ? "bg-emerald-500 text-white" : ""}>
                        {item.estado.toUpperCase()}
                      </Badge>
                      <PrestamoActions prestamo={item} isDeuda={isDeuda} />
                    </div>
                  </div>
                  {item.telefono && (
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <Phone className="h-3 w-3" /> {item.telefono}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="mt-4 space-y-4">
                    <div className="flex justify-between items-end border-b pb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">{isDeuda ? "DEUDA TOTAL" : "PRESTAMO TOTAL"}</p>
                        <p className="text-lg font-medium text-muted-foreground sensitive-data">${Number(item.monto).toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">RESTANTE</p>
                        <p className="text-3xl font-bold text-destructive sensitive-data">${restante.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>FECHA</span>
                        </div>
                        <span className="font-medium">
                          {format(new Date(item.fecha_prestamo), "dd MMM yyyy", { locale: es })}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex gap-2">
                      <div className="flex-1">
                        <PrestamosClient prestamoId={item.id} isAbono cuentas={cuentas as any} prestamoTipo={tipo} defaultAccountId={defaultAccountId} />
                      </div>
                      <div className="flex-1">
                        <PrestamosClient prestamoId={item.id} isLiquidar restante={restante} cuentas={cuentas as any} prestamoTipo={tipo} defaultAccountId={defaultAccountId} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {items.filter((item: any) => item.estado !== "liquidado").length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
              {isDeuda ? "SIN DEUDAS PENDIENTES" : "SIN PRESTAMOS PENDIENTES"}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">{isDeuda ? "PAGOS" : "ABONOS"}</h2>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">{isDeuda ? "ACREEDOR" : "DEUDOR"}</TableHead>
                    <TableHead className="whitespace-nowrap">FECHA</TableHead>
                    <TableHead className="text-right whitespace-nowrap">MONTO</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.flatMap((p: any) => 
                    p.abonos?.map((a: any) => ({ ...a, persona: p.persona }))
                  ).sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                   .map((abono: any) => (
                    <TableRow key={abono.id}>
                      <TableCell className="font-medium whitespace-nowrap">{abono.persona}</TableCell>
                      <TableCell className="whitespace-nowrap">{format(new Date(abono.fecha), "dd MMM yyyy", { locale: es })}</TableCell>
                      <TableCell className={`text-right font-medium whitespace-nowrap ${isDeuda ? 'text-purple-500' : 'text-emerald-500'}`}>
                        <span className="sensitive-data">{isDeuda ? '-' : '+'}${Number(abono.monto).toLocaleString()}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {items.flatMap((p: any) => p.abonos).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                        SIN HISTORIAL REGISTRADO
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
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">PRESTAMOS</h1>
        </div>
      </div>

      <Tabs defaultValue="prestamos" className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList>
            <TabsTrigger value="prestamos">PRESTAMOS</TabsTrigger>
            <TabsTrigger value="deudas">DEUDAS</TabsTrigger>
          </TabsList>
          
          <div className="hidden sm:block">
            <TabsContent value="prestamos" className="m-0">
              <PrestamosClient cuentas={cuentas as any} tipo="me_deben" defaultAccountId={defaultAccountId} />
            </TabsContent>
            <TabsContent value="deudas" className="m-0">
              <PrestamosClient cuentas={cuentas as any} tipo="yo_debo" defaultAccountId={defaultAccountId} />
            </TabsContent>
          </div>
        </div>

        <div className="sm:hidden mb-6">
           <TabsContent value="prestamos" className="m-0">
              <PrestamosClient cuentas={cuentas as any} tipo="me_deben" defaultAccountId={defaultAccountId} />
            </TabsContent>
            <TabsContent value="deudas" className="m-0">
              <PrestamosClient cuentas={cuentas as any} tipo="yo_debo" defaultAccountId={defaultAccountId} />
            </TabsContent>
        </div>

        <TabsContent value="prestamos" className="space-y-6 mt-0">
          {renderList(misPrestamos, "me_deben")}
        </TabsContent>

        <TabsContent value="deudas" className="space-y-6 mt-0">
          {renderList(misDeudas, "yo_debo")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
