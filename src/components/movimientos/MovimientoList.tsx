import { prisma } from "@/lib/prisma";
import type { Categoria, Cuenta } from "@prisma/client";
import { MovimientoListClient } from "./MovimientoListClient";
import { serializePrisma } from "@/lib/utils";

interface Props {
  categorias?: any[];
  cuentas?: any[];
  tarjetas?: any[];
}

export async function MovimientoList({ categorias = [], cuentas = [], tarjetas = [] }: Props) {
  const movimientosRaw = await prisma.movimiento.findMany({
    take: 50,
    orderBy: { fecha: "desc" },
    include: {
      categoria: true,
      origen: true,
      destino: true,
    },
  });
  const movimientos = serializePrisma(movimientosRaw);

  return (
    <MovimientoListClient movimientos={movimientos} categorias={categorias} cuentas={cuentas} tarjetas={tarjetas} />
  );
}
