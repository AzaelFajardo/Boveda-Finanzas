"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toNumber } from "@/lib/decimal";
import { categoriaSchema, updateCategoriaSchema } from "@/lib/validations";
import { z } from "zod";

export async function getCategorias() {
  try {
    const categorias = await prisma.categoria.findMany({
      orderBy: { createdAt: "desc" },
    });
    
    const plainCategorias = categorias.map(c => ({
      ...c,
      presupuesto_mensual: toNumber(c.presupuesto_mensual)
    }));
    
    return { success: true, data: plainCategorias };
  } catch (error) {
    console.error("Error fetching categorias:", error);
    return { success: false, error: "Failed to fetch categories" };
  }
}

export async function createCategoria(data: { nombre: string; color?: string; icono?: string; presupuesto_mensual?: number }) {
  try {
    const validData = categoriaSchema.parse(data);
    const newCategoria = await prisma.categoria.create({
      data: validData,
    });
    revalidatePath("/dashboard/categorias");
    
    const plainResult = { ...newCategoria, presupuesto_mensual: toNumber(newCategoria.presupuesto_mensual) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error creating categoria:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to create category" };
  }
}

export async function updateCategoria(id: string, data: { nombre?: string; color?: string; icono?: string; presupuesto_mensual?: number }) {
  try {
    const validData = updateCategoriaSchema.parse(data);
    const updated = await prisma.categoria.update({
      where: { id },
      data: validData,
    });
    revalidatePath("/dashboard/categorias");
    
    const plainResult = { ...updated, presupuesto_mensual: toNumber(updated.presupuesto_mensual) };
    return { success: true, data: plainResult };
  } catch (error) {
    console.error("Error updating categoria:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0].message };
    }
    return { success: false, error: "Failed to update category" };
  }
}

export async function deleteCategoria(id: string) {
  try {
    const categoria = await prisma.categoria.findUnique({ where: { id } });
    if (!categoria) {
      return { success: false, error: "Categoría no encontrada" };
    }

    if (categoria.nombre.toLowerCase() === "otro") {
      return { success: false, error: "No se puede eliminar la categoría predeterminada 'Otro'" };
    }

    // Check if in use
    const movimientosCount = await prisma.movimiento.count({
      where: { categoria_id: id },
    });

    if (movimientosCount > 0) {
      // Find or create "Otro" category
      let otroCategoria = await prisma.categoria.findFirst({
        where: { nombre: { equals: "Otro", mode: "insensitive" } },
      });

      if (!otroCategoria) {
        otroCategoria = await prisma.categoria.create({
          data: {
            nombre: "Otro",
            color: "#64748b",
            icono: "Tags",
          },
        });
      }

      // Reassign movements
      await prisma.movimiento.updateMany({
        where: { categoria_id: id },
        data: { categoria_id: otroCategoria.id },
      });
    }

    await prisma.categoria.delete({
      where: { id },
    });
    revalidatePath("/dashboard/categorias");
    return { success: true };
  } catch (error) {
    console.error("Error deleting categoria:", error);
    return { success: false, error: "Failed to delete category" };
  }
}
