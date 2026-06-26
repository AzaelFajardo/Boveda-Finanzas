"use server";

import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, subMonths, format } from "date-fns";
import { es } from "date-fns/locale";
import { toNumber } from "@/lib/decimal";

// Helper para obtener la fecha actual en la zona horaria del usuario (Mexico)
// Esto evita el problema de que el servidor en UTC cambie de mes antes de tiempo.
function getLocalDate() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  });
  
  const parts = formatter.formatToParts(now);
  const p: Record<string, string> = {};
  parts.forEach(({ type, value }) => { p[type] = value; });
  
  // Tratar la hora local como si fuera UTC para que date-fns funcione correctamente
  // con los limites del mes sin que importe la zona horaria del servidor (Node).
  return new Date(`${p.year}-${p.month}-${p.day}T${p.hour === '24' ? '00' : p.hour}:${p.minute}:${p.second}Z`);
}

export async function getDashboardStats() {
  const now = getLocalDate();
  const primerDiaMes = startOfMonth(now);
  const ultimoDiaMes = endOfMonth(now);

  const [cuentas, tarjetas, deudas, prestamos, movimientosMes, cajitas] = await Promise.all([
    prisma.cuenta.findMany(),
    prisma.tarjetaCredito.findMany({ include: { deudas: true } }),
    prisma.deudaTarjeta.findMany(),
    prisma.prestamo.findMany(),
    prisma.movimiento.findMany({
      where: {
        fecha: {
          gte: primerDiaMes,
          lte: ultimoDiaMes,
        },
      },
    }),
    prisma.cajita.findMany(),
  ]);

  // Patrimonio = Cuentas + Cajitas - Deudas + Prestamos
  const totalCuentas = cuentas.reduce((acc, c) => c.activa ? acc + toNumber(c.saldo_actual) : acc, 0);
  const totalCajitas = cajitas.reduce((acc, c) => acc + toNumber(c.saldo), 0);
  const totalDeudaTarjetas = deudas.reduce((acc, d) => acc + toNumber(d.monto), 0);

  const prestamosPendientes = prestamos.filter(p => p.estado !== "liquidado");
  let totalPrestamosMeDeben = 0;
  let totalPrestamosYoDebo = 0;
  
  const abonos = await prisma.prestamoAbono.findMany({
    where: { prestamo_id: { in: prestamosPendientes.map(p => p.id) } }
  });
  
  prestamosPendientes.forEach(p => {
    const abonosDelPrestamo = abonos.filter(a => a.prestamo_id === p.id);
    const sumaAbonos = abonosDelPrestamo.reduce((acc, a) => acc + toNumber(a.monto), 0);
    const restante = (toNumber(p.monto) - sumaAbonos);
    
    if (p.tipo === "yo_debo") {
      totalPrestamosYoDebo += restante;
    } else {
      totalPrestamosMeDeben += restante;
    }
  });

  const deudaTotal = totalDeudaTarjetas + totalPrestamosYoDebo;
  const patrimonio = totalCuentas + totalCajitas - deudaTotal + totalPrestamosMeDeben;

  // Disponible (Solo banco y efectivo)
  const disponible = cuentas
    .filter(c => c.activa && (c.tipo === "banco" || c.tipo === "efectivo"))
    .reduce((acc, c) => acc + toNumber(c.saldo_actual), 0);

  // Ahorrado (Ahorro, Cajita y totalCajitas)
  const ahorrado = cuentas
    .filter(c => c.activa && (c.tipo === "ahorro" || c.tipo === "cajita"))
    .reduce((acc, c) => acc + toNumber(c.saldo_actual), 0) + totalCajitas;

  // Balance del Mes (Ingresos - Egresos)
  let ingresosMes = 0;
  let egresosMes = 0;
  movimientosMes.forEach(m => {
    if (m.tipo === "ingreso") ingresosMes += toNumber(m.monto);
    if (m.tipo === "egreso") egresosMes += toNumber(m.monto);
  });

  return {
    patrimonio,
    disponible,
    ahorrado,
    deuda: deudaTotal,
    prestado: totalPrestamosMeDeben,
    balanceMes: ingresosMes - egresosMes,
  };
}

export async function getGastosPorCategoria() {
  const now = getLocalDate();
  const primerDiaMes = startOfMonth(now);
  const ultimoDiaMes = endOfMonth(now);

  const egresos = await prisma.movimiento.findMany({
    where: {
      tipo: "egreso",
      fecha: {
        gte: primerDiaMes,
        lte: ultimoDiaMes,
      },
    },
    include: {
      categoria: true,
    },
  });

  const agrupados: Record<string, { name: string; value: number; fill: string }> = {};

  egresos.forEach(e => {
    const catName = e.categoria?.nombre || "Sin Categoría";
    const catColor = e.categoria?.color || "#94a3b8";

    if (!agrupados[catName]) {
      agrupados[catName] = { name: catName, value: 0, fill: catColor };
    }
    agrupados[catName].value += toNumber(e.monto);
  });

  return Object.values(agrupados).sort((a, b) => b.value - a.value);
}

export async function getEvolucionMensual() {
  const now = getLocalDate();
  
  // Obtener fecha de hace 6 meses (inicio de mes)
  const fechaInicio = startOfMonth(subMonths(now, 5));
  const fechaFin = endOfMonth(now);

  const movimientos = await prisma.movimiento.findMany({
    where: {
      fecha: { gte: fechaInicio, lte: fechaFin },
      tipo: { in: ["ingreso", "egreso"] },
    },
  });

  // Inicializar meses
  const datosPorMes: Record<string, { mes: string; ingresos: number; egresos: number; date: Date }> = {};
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i);
    const m = format(d, "MMM", { locale: es });
    const key = format(d, "yyyy-MM");
    datosPorMes[key] = { mes: m, ingresos: 0, egresos: 0, date: d };
  }

  // Agrupar
  movimientos.forEach(m => {
    const key = format(m.fecha, "yyyy-MM");
    if (datosPorMes[key]) {
      if (m.tipo === "ingreso") datosPorMes[key].ingresos += toNumber(m.monto);
      if (m.tipo === "egreso") datosPorMes[key].egresos += toNumber(m.monto);
    }
  });

  // Ordenar
  return Object.values(datosPorMes).sort((a, b) => a.date.getTime() - b.date.getTime()).map(d => ({
    mes: d.mes,
    ingresos: d.ingresos,
    egresos: d.egresos,
  }));
}

export async function getMovimientosPorCategoria(categoriaNombre: string) {
  const now = getLocalDate();
  const primerDiaMes = startOfMonth(now);
  const ultimoDiaMes = endOfMonth(now);

  const movimientos = await prisma.movimiento.findMany({
    where: {
      tipo: "egreso",
      fecha: {
        gte: primerDiaMes,
        lte: ultimoDiaMes,
      },
      categoria: categoriaNombre === "Sin Categoría"
        ? { is: null }
        : { nombre: { equals: categoriaNombre, mode: "insensitive" } },
    },
    include: {
      categoria: true,
      origen: true,
    },
    orderBy: { fecha: "desc" },
  });

  return movimientos.map(m => ({
    id: m.id,
    fecha: m.fecha.toISOString(),
    monto: toNumber(m.monto),
    descripcion: m.descripcion || "Sin descripción",
    metodo_pago: m.metodo_pago,
    cuenta: m.origen?.nombre || null,
  }));
}

export async function getStatsForMonth(month: number, year: number) {
  const targetDate = new Date(year, month, 1);
  const primerDia = startOfMonth(targetDate);
  const ultimoDia = endOfMonth(targetDate);

  const movimientos = await prisma.movimiento.findMany({
    where: {
      fecha: { gte: primerDia, lte: ultimoDia },
    },
    include: {
      categoria: true,
    },
  });

  let ingresos = 0;
  let egresos = 0;
  const agrupados: Record<string, { name: string; value: number; fill: string }> = {};

  movimientos.forEach(m => {
    if (m.tipo === "ingreso") ingresos += toNumber(m.monto);
    if (m.tipo === "egreso") {
      egresos += toNumber(m.monto);
      
      const catName = m.categoria?.nombre || "Sin Categoría";
      const catColor = m.categoria?.color || "#94a3b8";

      if (!agrupados[catName]) {
        agrupados[catName] = { name: catName, value: 0, fill: catColor };
      }
      agrupados[catName].value += toNumber(m.monto);
    }
  });

  const gastosCategoria = Object.values(agrupados).sort((a, b) => b.value - a.value);

  return {
    ingresos,
    egresos,
    gastosCategoria,
  };
}
