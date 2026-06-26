import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Convierte objetos que contienen Prisma.Decimal y Date (retornados por Prisma)
 * a un objeto serializable estandar para pasarlo de Server Components a Client Components.
 * Decimales y Dates se convierten a strings.
 */
export function serializePrisma<T>(obj: T): T {
  if (obj === undefined) return obj;
  return JSON.parse(JSON.stringify(obj));
}
