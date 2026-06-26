import { CuentaForm } from "@/components/cuentas/CuentaForm";
import { CuentaList } from "@/components/cuentas/CuentaList";

export const metadata = {
  title: "CUENTAS",
};

export default function CuentasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">CUENTAS</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <CuentaForm />
        </div>
        <div className="lg:col-span-2">
          <CuentaList />
        </div>
      </div>
    </div>
  );
}
