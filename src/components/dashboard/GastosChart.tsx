"use client";

import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { CategoriaDetalle } from "./CategoriaDetalle";

interface DataItem {
  name: string;
  value: number;
  fill: string;
}

interface Props {
  data: DataItem[];
}

export function GastosChart({ data }: Props) {
  const [selected, setSelected] = useState<DataItem | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground uppercase text-xs tracking-wider">
        NO HAY DATOS DE EGRESOS ESTE MES.
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="90%"
            paddingAngle={5}
            dataKey="value"
            onClick={(_: any, index: number) => {
              setSelected(data[index]);
            }}
            style={{ cursor: "pointer" }}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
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
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            content={({ payload }) => (
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-4 px-2 pb-2">
                {payload?.map((entry, index) => (
                  <div
                    key={`legend-${index}`}
                    className="flex items-center gap-1.5 text-xs cursor-pointer hover:opacity-70 transition-opacity"
                    onClick={() => {
                      const item = data.find(d => d.name === entry.value);
                      if (item) setSelected(item);
                    }}
                  >
                    <span
                      className="inline-block w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span
                      className="text-foreground truncate max-w-[120px] sm:max-w-[150px] uppercase font-medium"
                      title={entry.value as string}
                    >
                      {String(entry.value).toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Drawer de detalle por categoria */}
      {selected && (
        <CategoriaDetalle
          categoriaNombre={selected.name}
          categoriaColor={selected.fill}
          totalGastado={selected.value}
          open={!!selected}
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
        />
      )}
    </div>
  );
}
