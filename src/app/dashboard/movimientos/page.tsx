import { prisma } from "@/lib/prisma";
import { MovimientoForm } from "@/components/movimientos/MovimientoForm";
import { MovimientoList } from "@/components/movimientos/MovimientoList";
import { serializePrisma } from "@/lib/utils";
import { getDefaultAccount } from "@/actions/settings";

export const metadata = {
  title: "MOVIMIENTOS",
};

export default async function MovimientosPage() {
  const [categoriasRaw, cuentasRaw, tarjetasRaw, defaultAccountRes] = await Promise.all([
    prisma.categoria.findMany({ orderBy: { nombre: "asc" } }),
    prisma.cuenta.findMany({ orderBy: { nombre: "asc" } }),
    prisma.tarjetaCredito.findMany({ orderBy: { banco: "asc" } }),
    getDefaultAccount(),
  ]);

  const categorias = serializePrisma(categoriasRaw);
  const cuentas = serializePrisma(cuentasRaw);
  const tarjetas = serializePrisma(tarjetasRaw);
  const defaultAccountId = defaultAccountRes.success ? defaultAccountRes.cuentaDefaultId : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">MOVIMIENTOS</h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1">
          <MovimientoForm categorias={categorias} cuentas={cuentas} tarjetas={tarjetas} defaultAccountId={defaultAccountId} />
        </div>
        <div className="xl:col-span-2">
          <MovimientoList categorias={categorias} cuentas={cuentas} tarjetas={tarjetas} />
        </div>
      </div>
    </div>
  );
}
