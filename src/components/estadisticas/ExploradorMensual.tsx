"use client";

import { useState, useEffect } from "react";
import { getStatsForMonth } from "@/actions/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GastosChart } from "@/components/dashboard/GastosChart";
import { TrendingUp, TrendingDown, CalendarSearch } from "lucide-react";

const MESES = [
  "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
  "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"
];

// Generar ultimos 5 anos para el selector
const currentYear = new Date().getFullYear();
const AÑOS = Array.from({ length: 5 }, (_, i) => currentYear - i);

export function ExploradorMensual() {
  const [mes, setMes] = useState<string>(new Date().getMonth().toString());
  const [año, setAño] = useState<string>(currentYear.toString());
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ ingresos: number; egresos: number; gastosCategoria: any[]; movimientos?: any[] } | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const result = await getStatsForMonth(parseInt(mes), parseInt(año));
        setData(result);
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [mes, año]);

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarSearch className="h-5 w-5 text-primary" />
              EXPLORADOR
            </CardTitle>
          </div>
          <div className="flex gap-2 w-full sm:w-auto uppercase text-xs">
            <Select value={mes} onValueChange={(v) => v && setMes(v)}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="MES">
                  {(value: string) => value ? MESES[parseInt(value)] : "MES"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="uppercase text-xs">
                {MESES.map((m, i) => (
                  <SelectItem key={i} value={i.toString()}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={año} onValueChange={(v) => v && setAño(v)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue placeholder="AÑO">
                  {(value: string) => value || "AÑO"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="uppercase text-xs">
                {AÑOS.map((a) => (
                  <SelectItem key={a} value={a.toString()}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-20 text-center text-muted-foreground animate-pulse uppercase text-xs tracking-wider">
            CARGANDO INFORMACION...
          </div>
        ) : data ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 flex flex-col gap-4">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">INGRESOS</p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    ${data.ingresos.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-emerald-500/50" />
              </div>
              <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-destructive">EGRESOS</p>
                  <p className="text-2xl font-bold text-destructive">
                    ${data.egresos.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <TrendingDown className="h-8 w-8 text-destructive/50" />
              </div>
              <div className="bg-primary/5 border border-primary/10 p-4 rounded-xl mt-auto">
                <p className="text-sm font-medium text-muted-foreground">BALANCE</p>
                <p className={`text-2xl font-bold ${data.ingresos - data.egresos >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>
                  ${(data.ingresos - data.egresos).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
            
            <div className="lg:col-span-2 h-72 lg:h-full min-h-[300px] border border-border rounded-xl p-4 flex flex-col relative">
               <h4 className="text-sm font-medium text-muted-foreground mb-4">GASTOS</h4>
               <div className="flex-1 w-full min-h-0 relative">
                  <GastosChart data={data.gastosCategoria} />
               </div>
            </div>
          </div>
        ) : (
          <div className="py-20 text-center text-muted-foreground uppercase text-xs tracking-wider">
            NO HAY INFORMACION DISPONIBLE.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
