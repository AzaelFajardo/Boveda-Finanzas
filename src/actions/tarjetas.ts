"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { tarjetaSchema, updateTarjetaSchema } from "@/lib/validations";
import { z } from "zod";

export async function getTarjetas() {
  try {
    const tarjetas = await prisma.tarjetaCredito.findMany({
      include: { deudas: true },
      orderBy: { createdAt: "desc" },
    });
    
    // Cross check with credit movements to calculate accumulated debt?
    // Wait, the requirement says "cruzarla con los movimientos catalogados como credito"
    // Let's fetch the movements with "metodo_pago" = "credito" ?
    // Or we just fetch them and the UI calculates? 
    // It's better if we just return them here or let the UI fetch it.
    
    const plainTarjetas = tarjetas.map(t => ({
      ...t,
      limite_credito: toNumber(t.limite_credito),
      deudas: t.deudas.map(d => ({ ...d, monto: toNumber(d.monto) }))
    }));

    return { success: true, data: plainTarjetas };
  } catch (error) {
    console.error("Error fetching tarjetas:", error);
    return { success: false, error: "Failed to fetch credit cards" };
  }
}

export async function createTarjeta(data: { banco: string; limite_credito: number; fecha_corte: number; fecha_pago: number; deuda_inicial?: number }) {
  try {
    const validData = tarjetaSchema.parse(data);
    const newTarjeta = await prisma.tarjetaCredito.create({
      data: {
        banco: validData.banco,
        limite_credito: validData.limite_credito,
        fecha_corte: validData.fecha_corte,
        fecha_pago: validData.fecha_pago,
        deudas: validData.deuda_inicial ? {
          create: {
            monto: validData.deuda_inicial,
          }
        } : undefined
      },
    });
    revalidatePath("/dashboard/tarjetas");
    
    const plainResult = { ...newTarjeta, limite_credito: toNumber(newTarjeta.limite_credito) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error creating tarjeta:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to create credit card" };
  }
}

export async function updateTarjeta(id: string, data: { banco?: string; limite_credito?: number; fecha_corte?: number; fecha_pago?: number }) {
  try {
    const validData = updateTarjetaSchema.parse(data);
    const updated = await prisma.tarjetaCredito.update({
      where: { id },
      data: validData,
    });
    revalidatePath("/dashboard/tarjetas");
    
    const plainResult = { ...updated, limite_credito: toNumber(updated.limite_credito) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error updating tarjeta:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to update credit card" };
  }
}

export async function deleteTarjeta(id: string) {
  try {
    await prisma.$transaction(async (tx) => {
      // 1. Desvincular movimientos (para mantener el historial sin romper FKs)
      await tx.movimiento.updateMany({
        where: { tarjeta_id: id },
        data: { tarjeta_id: null },
      });

      // 2. Eliminar los registros de deuda asociados
      await tx.deudaTarjeta.deleteMany({
        where: { tarjeta_id: id },
      });

      // 3. Eliminar la tarjeta
      await tx.tarjetaCredito.delete({
        where: { id },
      });
    });
    
    revalidatePath("/dashboard/tarjetas");
    return { success: true };
  } catch (error) {
    console.error("Error deleting tarjeta:", error);
    return { success: false, error: "Failed to delete credit card" };
  }
}

export async function pagarTarjeta(tarjetaId: string, cuentaId: string, monto: number) {
  if (monto <= 0) return { success: false, error: "El monto debe ser mayor a 0" };

  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Verificar cuenta y saldo
      const cuenta = await tx.cuenta.findUnique({ where: { id: cuentaId } });
      if (!cuenta) throw new Error("Cuenta no encontrada");
      if (Number(cuenta.saldo_actual) < monto) throw new Error("Saldo insuficiente en la cuenta");

      // 2. Verificar tarjeta y deuda
      const tarjeta = await tx.tarjetaCredito.findUnique({
        where: { id: tarjetaId },
        include: { deudas: true }
      });
      if (!tarjeta) throw new Error("Tarjeta no encontrada");
      
      const deudaTotal = tarjeta.deudas.reduce((sum, d) => sum + Number(d.monto), 0);
      if (monto > deudaTotal) throw new Error("El monto de pago excede la deuda actual");

      // 3. Obtener o crear categoria "Pago de Tarjeta"
      let categoria = await tx.categoria.findFirst({
        where: { nombre: "Pago de Tarjeta" }
      });
      if (!categoria) {
        categoria = await tx.categoria.create({
          data: { nombre: "Pago de Tarjeta", color: "#8a05be", icono: "CreditCard" }
        });
      }

      // 4. Actualizar saldo cuenta
      await tx.cuenta.update({
        where: { id: cuentaId },
        data: { saldo_actual: { decrement: monto } }
      });

      // 5. Registrar movimiento de egreso
      await tx.movimiento.create({
        data: {
          tipo: "egreso",
          monto,
          descripcion: `Pago de Tarjeta ${tarjeta.banco}`,
          cuenta_origen: cuentaId,
          categoria_id: categoria.id,
          metodo_pago: "transferencia"
        }
      });

      // 6. Reducir deuda de la tarjeta (crear registro de deuda negativo)
      await tx.deudaTarjeta.create({
        data: {
          tarjeta_id: tarjetaId,
          monto: -monto // Negativo para que reste a la suma total
        }
      });

      return { success: true };
    });
  } catch (error: any) {
    console.error("Error paying tarjeta:", error);
    return { success: false, error: error.message || "Error al procesar el pago" };
  } finally {
    revalidatePath("/dashboard/tarjetas");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");
  }
}
