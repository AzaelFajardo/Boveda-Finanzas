import { z } from "zod";

// Validaciones basicas compartidas
const uuidSchema = z.string().uuid("ID inválido");
const idSchema = uuidSchema;
const montoSchema = z.number().positive("El monto debe ser mayor a 0").max(99_999_999.99, "Monto máximo excedido");
const colorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color inválido").optional().nullable();

// Movimiento
export const movimientoSchema = z.object({
  tipo: z.enum(["ingreso", "egreso", "transferencia"]),
  monto: montoSchema,
  descripcion: z.string().max(500, "Máximo 500 caracteres").optional().nullable(),
  categoria_id: uuidSchema.optional().nullable(),
  cuenta_origen: uuidSchema.optional().nullable(),
  cuenta_destino: uuidSchema.optional().nullable(),
  fecha: z.date().optional(),
  metodo_pago: z.enum(["efectivo", "debito", "credito", "transferencia", "spei", "otro"]).optional().nullable(),
}).refine(data => {
  if (data.tipo === "egreso" && data.metodo_pago !== "credito" && !data.cuenta_origen) return false;
  if (data.tipo === "ingreso" && !data.cuenta_destino) return false;
  if (data.tipo === "transferencia" && (!data.cuenta_origen || !data.cuenta_destino)) return false;
  if (data.tipo === "transferencia" && data.cuenta_origen === data.cuenta_destino) return false;
  return true;
}, { message: "Combinación de cuentas origen/destino inválida para este tipo de movimiento" });

// Cuenta
export const cuentaSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio").max(100),
  tipo: z.enum(["banco", "efectivo", "ahorro", "cajita"]),
  color: colorSchema,
  saldo_actual: z.number().min(-99_999_999.99).max(99_999_999.99).optional(),
});

export const updateCuentaSchema = cuentaSchema.omit({ saldo_actual: true }).partial();

// Categoria
export const categoriaSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio").max(100),
  color: colorSchema,
  icono: z.string().max(50).optional().nullable(),
  presupuesto_mensual: z.number().min(0).max(99_999_999.99).optional().nullable(),
});

export const updateCategoriaSchema = categoriaSchema.partial();

// Tarjeta de Credito
export const tarjetaSchema = z.object({
  banco: z.string().min(1, "El banco es obligatorio").max(100),
  limite_credito: montoSchema,
  fecha_corte: z.number().int().min(1).max(31),
  fecha_pago: z.number().int().min(1).max(31),
  deuda_inicial: z.number().min(0).max(99_999_999.99).optional(),
});

export const updateTarjetaSchema = tarjetaSchema.omit({ deuda_inicial: true }).partial();

// Prestamo
export const prestamoSchema = z.object({
  tipo: z.enum(["me_deben", "yo_debo"]).optional().default("me_deben"),
  persona: z.string().min(1, "El nombre de la persona es obligatorio").max(200),
  telefono: z.string().max(20).optional().nullable(),
  monto: montoSchema,
  fecha_prestamo: z.date(),
  estado: z.enum(["pendiente", "parcial", "liquidado"]),
});

export const updatePrestamoSchema = prestamoSchema.partial();

export const abonoPrestamoSchema = z.object({
  prestamoId: idSchema,
  monto: montoSchema,
  cuentaId: uuidSchema.optional().nullable(),
});

// Cajita
export const cajitaSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio").max(100),
  meta: z.number().min(0).max(99_999_999.99).optional().nullable(),
});

// Transferencia a/desde Cajita
export const transferenciaCajitaSchema = z.object({
  cajitaId: idSchema,
  cuentaId: idSchema,
  monto: montoSchema,
});
