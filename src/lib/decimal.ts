import { Prisma } from "@prisma/client";

/**
 * Convierte un valor de Prisma.Decimal a numero para ser utilizado en el frontend
 * o en operaciones matematicas de JS, evitando errores de serializacion
 * entre Server Components y Client Components.
 */
export function toNumber(val: Prisma.Decimal | number | string | null | undefined): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  
  // Si es un objeto de Prisma.Decimal
  if (typeof val === "object" && "toNumber" in val) {
    return val.toNumber();
  }
  
  return 0;
}
