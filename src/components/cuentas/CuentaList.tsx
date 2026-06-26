import { prisma } from "@/lib/prisma";
import { CreditCard, Wallet, PiggyBank, Landmark } from "lucide-react";

import { CuentaActions } from "./CuentaActions";
import { serializePrisma } from "@/lib/utils";

const TYPE_ICONS: Record<string, React.ElementType> = {
  banco: Landmark,
  efectivo: Wallet,
  ahorro: PiggyBank,
  cajita: CreditCard,
};

const TYPE_COLORS: Record<string, string> = {
  banco: "text-blue-600 bg-blue-100",
  efectivo: "text-emerald-500 bg-emerald-100",
  ahorro: "text-purple-600 bg-purple-100",
  cajita: "text-orange-600 bg-orange-100",
};

export async function CuentaList() {
  const cuentasRaw = await prisma.cuenta.findMany({
    where: { activa: true },
    orderBy: { createdAt: "desc" },
  });
  const cuentas = serializePrisma(cuentasRaw);

  const totalSaldo = cuentas.reduce((acc, c) => acc + Number(c.saldo_actual), 0);

  if (cuentas.length === 0) {
    return (
      <div className="bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col items-center justify-center text-center h-48">
        <Landmark className="w-10 h-10 text-muted-foreground mb-3" />
        <p className="text-muted-foreground">SIN CUENTAS REGISTRADAS</p>
        <p className="text-sm text-muted-foreground">AGREGA UNA AHORA</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-card p-6 rounded-xl border border-border shadow-sm flex justify-between items-center">
        <div>
          <p className="text-sm text-muted-foreground font-medium">SALDO TOTAL</p>
          <p className="text-3xl font-bold text-foreground sensitive-data">
            ${Number(totalSaldo).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cuentas.map((cuenta) => {
          const Icon = TYPE_ICONS[cuenta.tipo] || Landmark;
          const colorClass = TYPE_COLORS[cuenta.tipo] || "text-muted-foreground bg-muted";

          return (
            <div 
              key={cuenta.id} 
              className="bg-card p-5 rounded-xl border border-border shadow-sm hover:border-slate-200 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div 
                  className={`p-3 rounded-lg ${!cuenta.color ? colorClass : 'text-white'}`}
                  style={cuenta.color ? { backgroundColor: cuenta.color } : {}}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-right flex items-center gap-3">
                  <p className="text-sm text-muted-foreground uppercase">{cuenta.tipo}</p>
                  <CuentaActions cuenta={cuenta} cuentas={cuentas} />
                </div>
              </div>
              
              <div>
                <h4 className="text-lg font-semibold text-card-foreground">{cuenta.nombre.toUpperCase()}</h4>
                <p className="text-2xl font-bold text-foreground mt-1 sensitive-data">
                  ${Number(cuenta.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
