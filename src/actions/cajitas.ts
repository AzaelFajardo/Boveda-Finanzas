"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { cajitaSchema } from "@/lib/validations";
import { z } from "zod";

export async function getCajitas() {
  try {
    const cajitas = await prisma.cajita.findMany({
      orderBy: { createdAt: "desc" },
    });
    
    const plainCajitas = cajitas.map(c => ({
      ...c,
      saldo: toNumber(c.saldo),
      meta: toNumber(c.meta)
    }));

    return { success: true, data: plainCajitas };
  } catch (error) {
    console.error("Error fetching cajitas:", error);
    return { success: false, error: "Failed to fetch cajitas" };
  }
}

export async function createCajita(data: { nombre: string; meta?: number }) {
  try {
    const validData = cajitaSchema.parse(data);
    const newCajita = await prisma.cajita.create({
      data: validData,
    });
    revalidatePath("/dashboard/cajitas");
    
    const plainResult = { ...newCajita, saldo: toNumber(newCajita.saldo), meta: toNumber(newCajita.meta) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error creating cajita:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to create cajita" };
  }
}

export async function transferToCajita(cajitaId: string, cuentaOrigenId: string, monto: number) {
  try {
    if (monto <= 0) throw new Error("Monto debe ser mayor a 0");

    await prisma.$transaction(async (tx) => {
      const cuentaOrigen = await tx.cuenta.findUnique({ where: { id: cuentaOrigenId } });
      if (!cuentaOrigen) throw new Error("Cuenta origen no encontrada");
      
      if (toNumber(cuentaOrigen.saldo_actual) < monto) {
        throw new Error(`Saldo insuficiente en la cuenta. Disponible: $${toNumber(cuentaOrigen.saldo_actual).toFixed(2)}`);
      }

      // Restar de la cuenta principal
      await tx.cuenta.update({
        where: { id: cuentaOrigenId },
        data: { saldo_actual: { decrement: monto } },
      });

      // Sumar a la cajita
      await tx.cajita.update({
        where: { id: cajitaId },
        data: { saldo: { increment: monto } },
      });
      
      // Registrar movimiento? No hay modelo para CajitaMovimiento, pero podemos dejarlo como un egreso o transferencia?
      // Cajitas no son cuentas per se, pero veamos el requerimiento. 
      // "Logica de transferencias de la cuenta banco principal a las Cajitas."
    });

    revalidatePath("/dashboard/cajitas");
    revalidatePath("/dashboard/cuentas");
    return { success: true };
  } catch (error: any) {
    console.error("Error en transferencia a cajita:", error);
    return { success: false, error: error.message || "Failed to transfer" };
  }
}

export async function transferFromCajitaToCuenta(cajitaId: string, cuentaDestinoId: string, monto: number) {
  try {
    if (monto <= 0) throw new Error("Monto debe ser mayor a 0");

    await prisma.$transaction(async (tx) => {
      const cajita = await tx.cajita.findUnique({ where: { id: cajitaId } });
      if (!cajita || toNumber(cajita.saldo) < monto) {
        throw new Error("Saldo insuficiente en la meta de ahorro");
      }

      // Restar de la cajita
      await tx.cajita.update({
        where: { id: cajitaId },
        data: { saldo: { decrement: monto } },
      });

      // Sumar a la cuenta destino
      await tx.cuenta.update({
        where: { id: cuentaDestinoId },
        data: { saldo_actual: { increment: monto } },
      });
    });

    revalidatePath("/dashboard/cajitas");
    revalidatePath("/dashboard/cuentas");
    return { success: true };
  } catch (error: any) {
    console.error("Error en transferencia desde cajita:", error);
    return { success: false, error: error.message || "Failed to transfer" };
  }
}

export async function updateCajita(id: string, data: { nombre: string; meta?: number }) {
  try {
    const validData = cajitaSchema.parse(data);
    const updated = await prisma.cajita.update({
      where: { id },
      data: validData,
    });
    revalidatePath("/dashboard/cajitas");
    
    const plainResult = { ...updated, saldo: toNumber(updated.saldo), meta: toNumber(updated.meta) };
    return { success: true, data: plainResult };
  } catch (error: any) {
    console.error("Error updating cajita:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to update cajita" };
  }
}

export async function deleteCajita(id: string) {
  try {
    const cajita = await prisma.cajita.findUnique({ where: { id } });
    if (cajita && toNumber(cajita.saldo) > 0) {
      return { success: false, error: "No puedes eliminar una meta con fondos. Transfiérelos primero." };
    }

    await prisma.cajita.delete({
      where: { id },
    });
    revalidatePath("/dashboard/cajitas");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting cajita:", error);
    return { success: false, error: "Failed to delete cajita" };
  }
}
