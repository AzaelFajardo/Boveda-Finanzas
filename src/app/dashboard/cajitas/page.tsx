import { getCajitas } from "@/actions/cajitas";
import { getCuentas } from "@/actions/cuentas";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Target, PiggyBank, ArrowRightLeft } from "lucide-react";
import { CajitasClient } from "./CajitasClient";
import { serializePrisma } from "@/lib/utils";
import { CajitaCard } from "@/components/cajitas/CajitaCard";
import { getDefaultAccount } from "@/actions/settings";

export const metadata = {
  title: "AHORROS",
};

export default async function CajitasPage() {
  const [cajitasRes, cuentasRes, defaultAccountRes] = await Promise.all([
    getCajitas(),
    getCuentas(),
    getDefaultAccount(),
  ]);

  const cajitasRaw = cajitasRes.success ? cajitasRes.data : [];
  const cuentasRaw = cuentasRes.success ? cuentasRes.data : [];
  const defaultAccountId = defaultAccountRes.success ? defaultAccountRes.cuentaDefaultId : null;

  const cajitas = serializePrisma(cajitasRaw);
  const cuentas = serializePrisma(cuentasRaw);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AHORROS</h1>
        </div>
        <CajitasClient cuentas={cuentas || []} cajitas={cajitas || []} defaultAccountId={defaultAccountId} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cajitas?.map((cajita: any) => (
          <CajitaCard key={cajita.id} cajita={cajita} cuentas={cuentas || []} defaultAccountId={defaultAccountId} />
        ))}
        
        {(!cajitas || cajitas.length === 0) && (
          <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
            SIN METAS REGISTRADAS
          </div>
        )}
      </div>
    </div>
  );
}
