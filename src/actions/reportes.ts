"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";

export async function generarReporteAnual(anio: number, eliminarMovimientos: boolean = false) {
  try {
    const fechaInicio = new Date(anio, 0, 1);
    const fechaFin = new Date(anio, 11, 31, 23, 59, 59, 999);

    // Verificar si ya existe el reporte
    const reporteExistente = await prisma.reporteAnual.findUnique({
      where: { anio },
    });

    if (reporteExistente) {
      return { success: false, error: "El reporte para este año ya existe." };
    }

    // Obtener movimientos del ano
    const movimientos = await prisma.movimiento.findMany({
      where: {
        fecha: {
          gte: fechaInicio,
          lte: fechaFin,
        },
      },
      include: {
        categoria: true,
      },
    });

    if (movimientos.length === 0) {
      return { success: false, error: "No hay movimientos para este año." };
    }

    let totalIngresosAnual = 0;
    let totalEgresosAnual = 0;
    const categoriasAnual: Record<string, number> = {};
    
    // Inicializar meses
    const meses: Record<number, { ingresos: number; egresos: number; categorias: Record<string, number> }> = {};
    for (let i = 1; i <= 12; i++) {
      meses[i] = { ingresos: 0, egresos: 0, categorias: {} };
    }

    // Procesar movimientos
    for (const mov of movimientos) {
      const mes = mov.fecha.getMonth() + 1; // 1-12
      const nombreCategoria = mov.categoria?.nombre || "Sin Categoría";

      if (mov.tipo === "ingreso") {
        totalIngresosAnual += toNumber(mov.monto);
        meses[mes].ingresos += toNumber(mov.monto);
      } else if (mov.tipo === "egreso") {
        totalEgresosAnual += toNumber(mov.monto);
        meses[mes].egresos += toNumber(mov.monto);
        
        // Sumar a categorias del mes
        meses[mes].categorias[nombreCategoria] = (meses[mes].categorias[nombreCategoria] || 0) + toNumber(mov.monto);
        
        // Sumar a categorias anuales
        categoriasAnual[nombreCategoria] = (categoriasAnual[nombreCategoria] || 0) + toNumber(mov.monto);
      }
    }

    // Calcular porcentajes anuales
    const porcentajesAnualesCategoria: Record<string, { monto: number; porcentaje: number }> = {};
    for (const [cat, monto] of Object.entries(categoriasAnual)) {
      porcentajesAnualesCategoria[cat] = {
        monto,
        porcentaje: totalEgresosAnual > 0 ? Number(((monto / totalEgresosAnual) * 100).toFixed(2)) : 0
      };
    }

    // Calcular porcentajes mensuales y formatear resultado
    const mesesFormateados: Record<number, any> = {};
    for (let i = 1; i <= 12; i++) {
      const mesData = meses[i];
      const categoriasMes: Record<string, { monto: number; porcentaje: number }> = {};
      
      for (const [cat, monto] of Object.entries(mesData.categorias)) {
        categoriasMes[cat] = {
          monto,
          porcentaje: mesData.egresos > 0 ? Number(((monto / mesData.egresos) * 100).toFixed(2)) : 0
        };
      }

      mesesFormateados[i] = {
        ingresos: mesData.ingresos,
        egresos: mesData.egresos,
        categorias: categoriasMes
      };
    }

    const datosReporte = {
      totalIngresosAnual,
      totalEgresosAnual,
      porcentajesAnualesCategoria,
      meses: mesesFormateados
    };

    await prisma.$transaction(async (tx) => {
      // Crear el reporte
      await tx.reporteAnual.create({
        data: {
          anio,
          datos: datosReporte,
        }
      });

      // Eliminar movimientos si se solicito
      if (eliminarMovimientos) {
        await tx.movimiento.deleteMany({
          where: {
            fecha: {
              gte: fechaInicio,
              lte: fechaFin,
            }
          }
        });
      }
    });

    revalidatePath("/dashboard/reportes");
    if (eliminarMovimientos) {
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/movimientos");
      revalidatePath("/dashboard/cuentas");
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error al generar reporte:", error);
    return { success: false, error: "Error interno al generar el reporte" };
  }
}

export async function getReportesAnuales() {
  try {
    const reportes = await prisma.reporteAnual.findMany({
      orderBy: { anio: "desc" },
    });
    return { success: true, data: reportes };
  } catch (error: any) {
    console.error("Error al obtener reportes:", error);
    return { success: false, error: "Error al obtener los reportes" };
  }
}

export async function eliminarReporte(id: string) {
  try {
    await prisma.reporteAnual.delete({
      where: { id },
    });
    revalidatePath("/dashboard/reportes");
    return { success: true };
  } catch (error: any) {
    console.error("Error al eliminar reporte:", error);
    return { success: false, error: "Error al eliminar el reporte" };
  }
}
