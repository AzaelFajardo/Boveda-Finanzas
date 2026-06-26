"use client";

import { useMemo, useState } from "react";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, subWeeks } from "date-fns";
import { es } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, LineChart, Line } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Movimiento, Categoria } from "@prisma/client";

interface Props {
  movimientos: any[];
}

export function MetricasPeriodicas({ movimientos }: Props) {
  const [weeksAgo, setWeeksAgo] = useState("0");

  const { dailyData, weeklyData, uniqueCategories } = useMemo(() => {
    const today = new Date();
    const referenceDate = subWeeks(today, parseInt(weeksAgo));
    
    // Rango Semanal
    const startOfCurrentWeek = startOfWeek(referenceDate, { weekStartsOn: 1 });
    const endOfCurrentWeek = endOfWeek(referenceDate, { weekStartsOn: 1 });
    const daysInWeek = eachDayOfInterval({ start: startOfCurrentWeek, end: endOfCurrentWeek });

    // Filtrar Egresos (No transferencias, no ingresos por defecto para analisis de gastos)
    const egresos = movimientos.filter(m => m.tipo === "egreso");

    // Identificar categorias unicas en el rango para colores de la grafica
    const catsMap = new Map();
    egresos.forEach(e => {
      if (e.categoria) {
        catsMap.set(e.categoria.nombre, e.categoria.color || "#8884d8");
      }
    });
    
    // Categoria "Otras" para los que no tienen
    if (!catsMap.has("Sin Categoría")) catsMap.set("Sin Categoría", "#cbd5e1");

    // 1. Datos Diarios (BarChart Stacked)
    const dailyData = daysInWeek.map(day => {
      const dayStr = format(day, "EEEE dd", { locale: es }).toUpperCase();
      const dayEgresos = egresos.filter(m => isSameDay(new Date(m.fecha), day));
      
      const dayResult: any = { 
        name: dayStr, 
        total: 0 
      };

      dayEgresos.forEach(mov => {
        const catName = mov.categoria ? mov.categoria.nombre : "Sin Categoría";
        dayResult[catName] = (dayResult[catName] || 0) + mov.monto;
        dayResult.total += mov.monto;
      });

      return dayResult;
    });

    // 2. Datos Semanales Historicos (Line Chart de las ultimas 8 semanas)
    const weeklyData = [];
    for(let i=7; i>=0; i--) {
      const ref = subWeeks(today, i);
      const start = startOfWeek(ref, { weekStartsOn: 1 });
      const end = endOfWeek(ref, { weekStartsOn: 1 });
      
      const weekEgresos = egresos.filter(m => {
        const d = new Date(m.fecha);
        return d >= start && d <= end;
      });
      
      const totalSemana = weekEgresos.reduce((acc, mov) => acc + mov.monto, 0);
      weeklyData.push({
        name: `SEM -${i}`,
        monto: totalSemana,
        label: `${format(start, "d MMM", { locale: es })} - ${format(end, "d MMM", { locale: es })}`.toUpperCase()
      });
    }

    return { 
      dailyData, 
      weeklyData, 
      uniqueCategories: Array.from(catsMap.entries()) 
    };
  }, [movimientos, weeksAgo]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border p-3 rounded-lg shadow-xl">
          <p className="font-semibold mb-2 uppercase">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between gap-4 text-sm mb-1 uppercase">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span>{String(entry.name).toUpperCase()}</span>
              </div>
              <span className="font-medium">${entry.value.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
            </div>
          ))}
          {payload.length > 1 && (
            <div className="border-t mt-2 pt-2 flex justify-between font-bold uppercase">
              <span>TOTAL:</span>
              <span>${payload.reduce((sum: number, entry: any) => sum + entry.value, 0).toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Grafica Diaria */}
        <Card className="xl:col-span-1 border-primary/10">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>DIARIOS</CardTitle>
              </div>
              <Select value={weeksAgo} onValueChange={(v) => v && setWeeksAgo(v)}>
                <SelectTrigger className="w-[180px] uppercase text-xs">
                  <SelectValue placeholder="SELECCIONAR SEMANA">
                    {(value: string) => {
                      if (!value) return "SELECCIONAR SEMANA";
                      if (value === "0") return "SEMANA ACTUAL";
                      return `HACE ${value} SEMANA${value === "1" ? "" : "S"}`;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="uppercase text-xs">
                  <SelectItem value="0">SEMANA ACTUAL</SelectItem>
                  <SelectItem value="1">HACE 1 SEMANA</SelectItem>
                  <SelectItem value="2">HACE 2 SEMANAS</SelectItem>
                  <SelectItem value="3">HACE 3 SEMANAS</SelectItem>
                  <SelectItem value="4">HACE 4 SEMANAS</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={dailyData} margin={{ top: 20, right: 0, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                  <XAxis dataKey="name" fontSize={12} tickMargin={10} axisLine={false} tickLine={false} tickFormatter={(val) => val.split(" ")[0]} />
                  <YAxis fontSize={12} tickFormatter={(value) => `$${value}`} axisLine={false} tickLine={false} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{fill: '#ffffff10'}} />
                  <Legend wrapperStyle={{ paddingTop: "20px" }} />
                  {uniqueCategories.map(([catName, color]) => (
                    <Bar key={catName} dataKey={catName} stackId="a" fill={color} radius={[0, 0, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Grafica Semanal Historica */}
        <Card className="xl:col-span-1 border-primary/10">
          <CardHeader>
            <CardTitle>TENDENCIA</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={weeklyData} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                  <XAxis dataKey="name" fontSize={12} tickMargin={10} axisLine={false} tickLine={false} />
                  <YAxis fontSize={12} tickFormatter={(value) => `$${value}`} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.label}
                    formatter={(value: any) => [`$${value.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`, "EGRESOS"]}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="monto" 
                    stroke="#8a05be" 
                    strokeWidth={3}
                    dot={{ fill: '#8a05be', r: 4 }}
                    activeDot={{ r: 6, fill: '#fff', stroke: '#8a05be', strokeWidth: 2 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
