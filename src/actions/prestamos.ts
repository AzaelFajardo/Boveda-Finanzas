"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { prestamoSchema, abonoPrestamoSchema, updatePrestamoSchema } from "@/lib/validations";
import { z } from "zod";

export async function getPrestamos() {
  try {
    const prestamos = await prisma.prestamo.findMany({
      include: { abonos: true },
      orderBy: { createdAt: "desc" },
    });
    
    const plainPrestamos = prestamos.map(p => ({
      ...p,
      monto: toNumber(p.monto),
      abonos: p.abonos.map(a => ({ ...a, monto: toNumber(a.monto) }))
    }));

    return { success: true, data: plainPrestamos };
  } catch (error) {
    console.error("Error fetching prestamos:", error);
    return { success: false, error: "Failed to fetch prestamos" };
  }
}

export async function createPrestamo(data: { tipo?: string; persona: string; telefono?: string; monto: number; fecha_prestamo: Date; estado: string }, cuentaId?: string) {
  try {
    const validData = prestamoSchema.parse(data);
    const result = await prisma.$transaction(async (tx) => {
      const newPrestamo = await tx.prestamo.create({
        data: validData,
      });

      if (cuentaId) {
        const isYoDebo = validData.tipo === "yo_debo";
        const nombreCategoria = isYoDebo ? "Préstamo Recibido" : "Dinero Prestado";
        
        // Buscar o crear categoria
        let categoria = await tx.categoria.findFirst({
          where: { nombre: { equals: nombreCategoria, mode: "insensitive" } },
        });

        if (!categoria) {
          categoria = await tx.categoria.create({
            data: { 
              nombre: nombreCategoria, 
              color: isYoDebo ? "#3b82f6" : "#f59e0b", 
              icono: isYoDebo ? "HandCoins" : "HandCoins" 
            },
          });
        }

        // Registrar movimiento
        await tx.movimiento.create({
          data: {
            tipo: isYoDebo ? "ingreso" : "egreso",
            monto: validData.monto,
            descripcion: isYoDebo ? `Préstamo de ${validData.persona}` : `Préstamo a ${validData.persona}`,
            [isYoDebo ? "cuenta_destino" : "cuenta_origen"]: cuentaId,
            categoria_id: categoria.id,
            fecha: validData.fecha_prestamo,
          }
        });

        // Actualizar saldo
        if (isYoDebo) {
          await tx.cuenta.update({
            where: { id: cuentaId },
            data: { saldo_actual: { increment: validData.monto } }
          });
        } else {
          await tx.cuenta.update({
            where: { id: cuentaId },
            data: { saldo_actual: { decrement: validData.monto } }
          });
        }
      }

      return newPrestamo;
    });

    revalidatePath("/dashboard/prestamos");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");
    
    const plainResult = { ...result, monto: toNumber(result.monto) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error creating prestamo:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to create prestamo" };
  }
}

export async function addAbono(prestamoId: string, monto: number, cuentaId?: string) {
  try {
    const validData = abonoPrestamoSchema.parse({ prestamoId, monto, cuentaId });
    
    await prisma.$transaction(async (tx) => {
      // Primero obtener el prestamo con abonos existentes para validar
      const prestamo = await tx.prestamo.findUnique({
        where: { id: validData.prestamoId },
        include: { abonos: true },
      });

      if (!prestamo) throw new Error("Préstamo no encontrado");

      // Calcular deuda restante ANTES de registrar el nuevo abono
      const totalAbonadoPrevio = prestamo.abonos.reduce((sum, abono) => sum + toNumber(abono.monto), 0);
      const epsilon = 0.001;
      const deudaRestante = toNumber(prestamo.monto) - totalAbonadoPrevio;
      
      if (validData.monto - deudaRestante > epsilon) {
        throw new Error(`El abono excede la deuda restante. Deuda restante: $${deudaRestante.toFixed(2)}`);
      }

      // Registrar abono (despues de validar)
      await tx.prestamoAbono.create({
        data: {
          prestamo_id: validData.prestamoId,
          monto: validData.monto,
        },
      });

      // Calcular nuevo estado
      const isLiquidado = (deudaRestante - validData.monto) <= epsilon;
      const nuevoEstado = isLiquidado ? "liquidado" : "parcial";

      await tx.prestamo.update({
        where: { id: validData.prestamoId },
        data: { estado: nuevoEstado },
      });

      if (validData.cuentaId) {
        const isYoDebo = prestamo.tipo === "yo_debo";
        const nombreCategoria = isYoDebo ? "Pago de Deuda" : "Abono Recibido";
        
        // Buscar o crear categoria
        let categoria = await tx.categoria.findFirst({
          where: { nombre: { equals: nombreCategoria, mode: "insensitive" } },
        });

        if (!categoria) {
          categoria = await tx.categoria.create({
            data: { 
              nombre: nombreCategoria, 
              color: isYoDebo ? "#8a05be" : "#10b981", 
              icono: isYoDebo ? "ArrowUpFromLine" : "ArrowDownToLine" 
            },
          });
        }

        // Registrar movimiento
        await tx.movimiento.create({
          data: {
            tipo: isYoDebo ? "egreso" : "ingreso",
            monto: validData.monto,
            descripcion: isYoDebo ? `Pago de deuda a ${prestamo.persona}` : `Abono de préstamo de ${prestamo.persona}`,
            [isYoDebo ? "cuenta_origen" : "cuenta_destino"]: validData.cuentaId,
            categoria_id: categoria.id,
            fecha: new Date(),
          }
        });

        // Actualizar saldo
        if (isYoDebo) {
          await tx.cuenta.update({
            where: { id: validData.cuentaId },
            data: { saldo_actual: { decrement: validData.monto } }
          });
        } else {
          await tx.cuenta.update({
            where: { id: validData.cuentaId },
            data: { saldo_actual: { increment: validData.monto } }
          });
        }
      }
    });

    revalidatePath("/dashboard/prestamos");
    revalidatePath("/dashboard/cuentas");
    revalidatePath("/dashboard/movimientos");
    return { success: true };
  } catch (error: any) {
    console.error("Error agregando abono:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: error.message || "Failed to add abono" };
  }
}

export async function updatePrestamo(id: string, data: { persona?: string; telefono?: string; monto?: number; fecha_prestamo?: Date; estado?: string }) {
  try {
    const validData = updatePrestamoSchema.parse(data);
    const updated = await prisma.prestamo.update({
      where: { id },
      data: validData,
    });
    revalidatePath("/dashboard/prestamos");
    
    const plainResult = { ...updated, monto: toNumber(updated.monto) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error updating prestamo:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to update prestamo" };
  }
}

export async function deletePrestamo(id: string) {
  try {
    await prisma.$transaction(async (tx) => {
      // Eliminar abonos asociados
      await tx.prestamoAbono.deleteMany({
        where: { prestamo_id: id },
      });

      // Nota: Si el usuario desea eliminar los movimientos en cuentas generados por el prestamo original
      // o los abonos, seria un paso adicional (y complejo porque no tenemos un enlace directo entre
      // el ID del prestamo y el ID del movimiento). Por ahora solo eliminamos el prestamo y sus abonos.

      // Eliminar el prestamo
      await tx.prestamo.delete({
        where: { id },
      });
    });
    
    revalidatePath("/dashboard/prestamos");
    return { success: true };
  } catch (error) {
    console.error("Error deleting prestamo:", error);
    return { success: false, error: "Failed to delete prestamo" };
  }
}
