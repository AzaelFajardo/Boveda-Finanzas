"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { cuentaSchema, updateCuentaSchema } from "@/lib/validations";
import { z } from "zod";

export async function getCuentas() {
  try {
    const cuentas = await prisma.cuenta.findMany({
      where: { activa: true },
      orderBy: { createdAt: "desc" },
    });
    
    const plainCuentas = cuentas.map(c => ({
      ...c,
      saldo_actual: toNumber(c.saldo_actual)
    }));

    return { success: true, data: plainCuentas };
  } catch (error) {
    console.error("Error fetching cuentas:", error);
    return { success: false, error: "Failed to fetch accounts" };
  }
}

export async function createCuenta(data: { nombre: string; tipo: string; saldo_actual: number; color?: string }) {
  try {
    const validData = cuentaSchema.parse(data);
    const newCuenta = await prisma.cuenta.create({
      data: validData,
    });
    revalidatePath("/dashboard/cuentas");
    
    const plainResult = { ...newCuenta, saldo_actual: toNumber(newCuenta.saldo_actual) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error creating cuenta:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to create account" };
  }
}

export async function updateCuenta(id: string, data: { nombre?: string; tipo?: string; color?: string; saldo_actual?: number }) {
  try {
    const validData = updateCuentaSchema.parse(data);
    const updated = await prisma.cuenta.update({
      where: { id },
      data: { ...validData, saldo_actual: data.saldo_actual !== undefined ? data.saldo_actual : undefined },
    });
    revalidatePath("/dashboard/cuentas");
    
    const plainResult = { ...updated, saldo_actual: toNumber(updated.saldo_actual) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error updating cuenta:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to update account" };
  }
}

export async function deleteCuenta(id: string) {
  try {
    await prisma.cuenta.update({
      where: { id },
      data: { activa: false },
    });
    revalidatePath("/dashboard/cuentas");
    return { success: true };
  } catch (error) {
    console.error("Error deleting cuenta:", error);
    return { success: false, error: "Failed to delete account (it might be in use by movements)" };
  }
}
