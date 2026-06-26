"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { movimientoSchema } from "@/lib/validations";
import { z } from "zod";

export async function getMovimientos(limit = 50) {
  try {
    const movimientos = await prisma.movimiento.findMany({
      take: limit,
      orderBy: { fecha: "desc" },
      include: {
        categoria: true,
        origen: true,
        destino: true,
      },
    });
    
    const plainMovimientos = movimientos.map(m => ({
      ...m,
      monto: toNumber(m.monto),
      categoria: m.categoria ? { ...m.categoria, presupuesto_mensual: toNumber(m.categoria.presupuesto_mensual) } : null,
      origen: m.origen ? { ...m.origen, saldo_actual: toNumber(m.origen.saldo_actual) } : null,
      destino: m.destino ? { ...m.destino, saldo_actual: toNumber(m.destino.saldo_actual) } : null,
    }));

    return { success: true, data: plainMovimientos };
  } catch (error) {
    console.error("Error fetching movimientos:", error);
    return { success: false, error: "Failed to fetch movements" };
  }
}

export async function createMovimiento(data: {
  tipo: "ingreso" | "egreso" | "transferencia";
  monto: number;
  descripcion?: string;
  categoria_id?: string;
  cuenta_origen?: string;
  cuenta_destino?: string;
  fecha?: Date;
  metodo_pago?: string;
  tarjeta_id?: string;
}) {
  try {
    const validData = movimientoSchema.parse(data);

    const result = await prisma.$transaction(async (tx) => {
      // Validacion de Saldo Disponible
      if (validData.tipo === "egreso" || validData.tipo === "transferencia") {
        if (validData.cuenta_origen) {
          const cuentaOrigen = await tx.cuenta.findUnique({ where: { id: validData.cuenta_origen } });
          if (!cuentaOrigen) throw new Error("Cuenta origen no encontrada");
          if (toNumber(cuentaOrigen.saldo_actual) < data.monto) {
            throw new Error(`Saldo insuficiente en la cuenta origen (${cuentaOrigen.nombre}). Disponible: $${toNumber(cuentaOrigen.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })}`);
          }
        } else if (data.metodo_pago !== "credito") {
          throw new Error("Cuenta origen es requerida");
        }
      }

      // 1. Registrar el movimiento
      const movimiento = await tx.movimiento.create({
        data: {
          tipo: validData.tipo,
          monto: validData.monto,
          descripcion: validData.descripcion,
          categoria_id: validData.categoria_id,
          cuenta_origen: validData.cuenta_origen,
          cuenta_destino: validData.cuenta_destino,
          fecha: validData.fecha || new Date(),
          metodo_pago: validData.metodo_pago,
          tarjeta_id: data.tarjeta_id,
        },
      });

      // 2. Actualizar saldos
      if (validData.tipo === "egreso" && validData.cuenta_origen) {
        await tx.cuenta.update({
          where: { id: validData.cuenta_origen },
          data: { saldo_actual: { decrement: validData.monto } },
        });
      } else if (validData.tipo === "ingreso" && validData.cuenta_destino) {
        await tx.cuenta.update({
          where: { id: validData.cuenta_destino },
          data: { saldo_actual: { increment: validData.monto } },
        });
      } else if (validData.tipo === "transferencia") {
        if (validData.cuenta_origen) {
          await tx.cuenta.update({
            where: { id: validData.cuenta_origen },
            data: { saldo_actual: { decrement: validData.monto } },
          });
        }
        if (validData.cuenta_destino) {
          await tx.cuenta.update({
            where: { id: validData.cuenta_destino },
            data: { saldo_actual: { increment: validData.monto } },
          });
        }
      }

      // Si fue pagado con tarjeta de credito, registrar deuda
      if (data.tarjeta_id && validData.tipo === "egreso") {
        await tx.deudaTarjeta.create({
          data: {
            tarjeta_id: data.tarjeta_id,
            monto: validData.monto,
          }
        });
      }

      return movimiento;
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");

    const plainResult = { ...result, monto: toNumber(result.monto) };
    return { success: true, data: plainResult };
  } catch (error: any) {
    console.error("Error creating movimiento:", error);
    if (error instanceof z.ZodError) {
      const issue = error.issues?.[0];
      return { success: false, error: issue ? issue.message : "Error de validación" };
    }
    return { success: false, error: error.message || "Error al procesar el movimiento" };
  }
}

export async function deleteMovimiento(id: string) {
  try {
    await prisma.$transaction(async (tx) => {
      const mov = await tx.movimiento.findUnique({ where: { id } });
      if (!mov) throw new Error("Movimiento no encontrado");

      // Revertir saldos
      if (mov.tipo === "egreso" && mov.cuenta_origen) {
        await tx.cuenta.update({
          where: { id: mov.cuenta_origen },
          data: { saldo_actual: { increment: mov.monto } },
        });
      } else if (mov.tipo === "ingreso" && mov.cuenta_destino) {
        await tx.cuenta.update({
          where: { id: mov.cuenta_destino },
          data: { saldo_actual: { decrement: mov.monto } },
        });
      } else if (mov.tipo === "transferencia") {
        if (mov.cuenta_origen) {
          await tx.cuenta.update({
            where: { id: mov.cuenta_origen },
            data: { saldo_actual: { increment: mov.monto } },
          });
        }
        if (mov.cuenta_destino) {
          await tx.cuenta.update({
            where: { id: mov.cuenta_destino },
            data: { saldo_actual: { decrement: mov.monto } },
          });
        }
      }

      if (mov.tarjeta_id && mov.tipo === "egreso") {
        // Al eliminar el movimiento, reducimos la deuda (creamos registro negativo)
        await tx.deudaTarjeta.create({
          data: {
            tarjeta_id: mov.tarjeta_id,
            monto: -mov.monto
          }
        });
      }

      await tx.movimiento.delete({ where: { id } });
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting movimiento:", error);
    return { success: false, error: error.message || "Error al eliminar el movimiento" };
  }
}

export async function updateMovimiento(id: string, data: {
  tipo: "ingreso" | "egreso" | "transferencia";
  monto: number;
  descripcion?: string;
  categoria_id?: string;
  cuenta_origen?: string;
  cuenta_destino?: string;
  metodo_pago?: string;
  tarjeta_id?: string;
}) {
  try {
    const validData = movimientoSchema.parse(data);

    const result = await prisma.$transaction(async (tx) => {
      const oldMov = await tx.movimiento.findUnique({ where: { id } });
      if (!oldMov) throw new Error("Movimiento no encontrado");

      // Revert old effect
      if (oldMov.tipo === "egreso" && oldMov.cuenta_origen) {
        await tx.cuenta.update({ where: { id: oldMov.cuenta_origen }, data: { saldo_actual: { increment: oldMov.monto } } });
      } else if (oldMov.tipo === "ingreso" && oldMov.cuenta_destino) {
        await tx.cuenta.update({ where: { id: oldMov.cuenta_destino }, data: { saldo_actual: { decrement: oldMov.monto } } });
      } else if (oldMov.tipo === "transferencia") {
        if (oldMov.cuenta_origen) await tx.cuenta.update({ where: { id: oldMov.cuenta_origen }, data: { saldo_actual: { increment: oldMov.monto } } });
        if (oldMov.cuenta_destino) await tx.cuenta.update({ where: { id: oldMov.cuenta_destino }, data: { saldo_actual: { decrement: oldMov.monto } } });
      }

      if (oldMov.tarjeta_id && oldMov.tipo === "egreso") {
        await tx.deudaTarjeta.create({ data: { tarjeta_id: oldMov.tarjeta_id, monto: -oldMov.monto } });
      }

      // Validacion de Saldo para el nuevo efecto
      if (validData.tipo === "egreso" || validData.tipo === "transferencia") {
        if (validData.cuenta_origen) {
          const cuentaOrigen = await tx.cuenta.findUnique({ where: { id: validData.cuenta_origen } });
          if (!cuentaOrigen) throw new Error("Cuenta origen no encontrada");
          if (toNumber(cuentaOrigen.saldo_actual) < validData.monto) {
            throw new Error(`Saldo insuficiente en la cuenta origen (${cuentaOrigen.nombre}). Disponible: $${toNumber(cuentaOrigen.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })}`);
          }
        } else if (data.metodo_pago !== "credito") {
          throw new Error("Cuenta origen es requerida");
        }
      }

      // Apply new effect
      if (validData.tipo === "egreso" && validData.cuenta_origen) {
        await tx.cuenta.update({ where: { id: validData.cuenta_origen }, data: { saldo_actual: { decrement: validData.monto } } });
      } else if (validData.tipo === "ingreso" && validData.cuenta_destino) {
        await tx.cuenta.update({ where: { id: validData.cuenta_destino }, data: { saldo_actual: { increment: validData.monto } } });
      } else if (validData.tipo === "transferencia") {
        if (validData.cuenta_origen) await tx.cuenta.update({ where: { id: validData.cuenta_origen }, data: { saldo_actual: { decrement: validData.monto } } });
        if (validData.cuenta_destino) await tx.cuenta.update({ where: { id: validData.cuenta_destino }, data: { saldo_actual: { increment: validData.monto } } });
      }

      if (data.tarjeta_id && validData.tipo === "egreso") {
        await tx.deudaTarjeta.create({ data: { tarjeta_id: data.tarjeta_id, monto: validData.monto } });
      }

      // Update record
      const mov = await tx.movimiento.update({
        where: { id },
        data: {
          tipo: validData.tipo,
          monto: validData.monto,
          descripcion: validData.descripcion || null,
          categoria_id: validData.categoria_id || null,
          cuenta_origen: validData.cuenta_origen || null,
          cuenta_destino: validData.cuenta_destino || null,
          metodo_pago: validData.metodo_pago || null,
          tarjeta_id: data.tarjeta_id || null,
        }
      });
      return mov;
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");

    const plainResult = { ...result, monto: toNumber(result.monto) };
    return { success: true, data: plainResult };
  } catch (error: any) {
    console.error("Error updating movimiento:", error);
    if (error instanceof z.ZodError) {
      const issue = error.issues?.[0];
      return { success: false, error: issue ? issue.message : "Error de validación" };
    }
    return { success: false, error: error.message || "Error al actualizar el movimiento" };
  }
}
