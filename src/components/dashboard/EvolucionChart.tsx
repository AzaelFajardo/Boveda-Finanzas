"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface Props {
  data: { mes: string; ingresos: number; egresos: number }[];
}

export function EvolucionChart({ data }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground uppercase text-xs tracking-wider">
        NO HAY DATOS PARA MOSTRAR.
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)' }} />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: 'var(--muted-foreground)' }}
            tickFormatter={(value) => `$${value}`}
          />
          <Tooltip 
            formatter={(value: any) => {
              if (typeof value === 'number') {
                return `$${value.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;
              }
              return value;
            }}
            contentStyle={{ 
              backgroundColor: 'var(--card)', 
              color: 'var(--foreground)',
              borderRadius: '8px', 
              border: '1px solid var(--border)', 
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
            }}
            itemStyle={{ color: 'var(--foreground)' }}
            cursor={{ fill: 'var(--muted)' }}
          />
          <Legend verticalAlign="top" height={36} iconType="circle" />
          <Bar dataKey="ingresos" name="INGRESOS" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="egresos" name="EGRESOS" fill="#ef4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
