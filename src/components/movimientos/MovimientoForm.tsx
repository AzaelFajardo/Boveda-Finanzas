"use client";

import { useState, useEffect } from "react";
import { createMovimiento, updateMovimiento } from "@/actions/movimientos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Categoria, Cuenta, Movimiento } from "@prisma/client";

interface Props {
  categorias: any[];
  cuentas: any[];
  tarjetas?: any[];
  movimiento?: Movimiento; // Optional for edit mode
  defaultAccountId?: string | null;
  onSuccess?: () => void;
}

export function MovimientoForm({ categorias, cuentas, tarjetas = [], movimiento, defaultAccountId, onSuccess }: Props) {
  const [tipo, setTipo] = useState<"ingreso" | "egreso" | "transferencia">(
    (movimiento?.tipo as "ingreso" | "egreso" | "transferencia") || "egreso"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [metodoPago, setMetodoPago] = useState<string>(movimiento?.metodo_pago || "efectivo");

  // Default values for edit mode
  const defaultMonto = movimiento?.monto ? Number(movimiento.monto) : "";
  const defaultDescripcion = movimiento?.descripcion || "";
  const defaultCategoria = movimiento?.categoria_id || "none";
  const defaultMetodo = movimiento?.metodo_pago || "efectivo";
  const defaultCuentaOrigen = movimiento?.cuenta_origen || defaultAccountId || "";
  const defaultCuentaDestino = movimiento?.cuenta_destino || defaultAccountId || "";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const monto = parseFloat(formData.get("monto") as string);
    const descripcion = formData.get("descripcion") as string;
    const categoria_id = formData.get("categoria_id") as string;
    const cuenta_origen = formData.get("cuenta_origen") as string;
    const cuenta_destino = formData.get("cuenta_destino") as string;
    const metodo_pago = formData.get("metodo_pago") as string;
    const tarjeta_id = formData.get("tarjeta_id") as string;

    if (isNaN(monto) || monto <= 0) {
      setError("El monto debe ser un número mayor a 0.");
      setLoading(false);
      return;
    }

    const dataToSubmit: any = {
      tipo,
      monto,
      descripcion: descripcion || undefined,
      categoria_id: categoria_id && categoria_id !== "none" ? categoria_id : undefined,
      metodo_pago: metodo_pago && metodo_pago !== "none" ? metodo_pago : undefined,
      tarjeta_id: tarjeta_id && tarjeta_id !== "none" ? tarjeta_id : undefined,
    };

    let finalCuentaOrigen = cuenta_origen;
    let finalCuentaDestino = cuenta_destino;

    if (cuentas.length === 1) {
      if (tipo === "egreso") finalCuentaOrigen = cuentas[0].id;
      if (tipo === "ingreso") finalCuentaDestino = cuentas[0].id;
    }

    if (tipo === "egreso") {
      // If payment method is credito, cuenta_origen is optional.
      if (metodo_pago !== "credito" && (!finalCuentaOrigen || finalCuentaOrigen === "none")) {
        setError("Debes seleccionar una cuenta de origen.");
        setLoading(false); return;
      }
      dataToSubmit.cuenta_origen = finalCuentaOrigen !== "none" ? finalCuentaOrigen : undefined;
    } else if (tipo === "ingreso") {
      if (!finalCuentaDestino || finalCuentaDestino === "none") {
        setError("Debes seleccionar una cuenta destino.");
        setLoading(false); return;
      }
      dataToSubmit.cuenta_destino = finalCuentaDestino;
    }

    let res;
    if (movimiento) {
      res = await updateMovimiento(movimiento.id, dataToSubmit);
    } else {
      res = await createMovimiento(dataToSubmit);
    }
    
    if (res.success) {
      setSuccess(true);
      if (!movimiento) {
        (e.target as HTMLFormElement).reset();
      }
      if (onSuccess) onSuccess();
    } else {
      setError((res as any).error || "Error al registrar movimiento");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 bg-card p-6 rounded-xl border border-border shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground">
        {movimiento ? "EDITAR MOVIMIENTO" : "NUEVO MOVIMIENTO"}
      </h3>
      
      {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
      {success && <p className="text-sm text-emerald-500 bg-emerald-500/20 p-2 rounded">Movimiento {movimiento ? "actualizado" : "registrado"}</p>}

      <div className="flex bg-muted p-1 rounded-lg">
        {(["egreso", "ingreso"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTipo(t);
              setError("");
              setSuccess(false);
            }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${
              tipo === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="monto">MONTO ($)</Label>
        <Input id="monto" name="monto" type="number" step="0.01" defaultValue={defaultMonto} placeholder="0.00" disabled={loading} required autoFocus />
      </div>

      {tipo === "egreso" && cuentas.length > 1 && metodoPago !== "credito" && (
        <div className="space-y-2">
          <Label htmlFor="cuenta_origen">CUENTA ORIGEN</Label>
          <Select name="cuenta_origen" defaultValue={defaultCuentaOrigen} disabled={loading}>
          <SelectTrigger>
              <SelectValue placeholder="SELECCIONAR...">
                {(value: string) => {
                  if (!value || value === "none") return "SELECCIONAR...";
                  const c = cuentas.find((x) => x.id === value);
                  return c ? `${c.nombre.toUpperCase()} ($${Number(c.saldo_actual).toLocaleString()})` : "SELECCIONAR...";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {cuentas.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre}>{c.nombre} (${Number(c.saldo_actual).toLocaleString()})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {tipo === "ingreso" && cuentas.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor="cuenta_destino">CUENTA DESTINO</Label>
          <Select name="cuenta_destino" defaultValue={defaultCuentaDestino} disabled={loading}>
          <SelectTrigger>
              <SelectValue placeholder="SELECCIONAR...">
                {(value: string) => {
                  if (!value || value === "none") return "SELECCIONAR...";
                  const c = cuentas.find((x) => x.id === value);
                  return c ? `${c.nombre.toUpperCase()} ($${Number(c.saldo_actual).toLocaleString()})` : "SELECCIONAR...";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {cuentas.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre}>{c.nombre} (${Number(c.saldo_actual).toLocaleString()})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="categoria_id">CATEGORIA</Label>
        <Select name="categoria_id" defaultValue={defaultCategoria} disabled={loading}>
          <SelectTrigger>
            <SelectValue placeholder="SELECCIONAR CATEGORIA...">
              {(value: string) => {
                if (!value || value === "none") return "SIN CATEGORIA";
                const c = categorias.find((x) => x.id === value);
                return c?.nombre?.toUpperCase() || "SIN CATEGORIA";
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none" label="SIN CATEGORIA">SIN CATEGORIA</SelectItem>
            {categorias.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre?.toUpperCase()}>{c.nombre?.toUpperCase()}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="metodo_pago">METODO DE PAGO</Label>
        <Select name="metodo_pago" value={metodoPago} onValueChange={(v) => v && setMetodoPago(v)} disabled={loading}>
          <SelectTrigger>
            <SelectValue placeholder="SELECCIONAR METODO...">
              {(value: string) => {
                const methods: Record<string, string> = {
                  efectivo: "EFECTIVO",
                  debito: "TARJETA DEBITO",
                  credito: "TARJETA CREDITO",
                  transferencia: "TRANSFERENCIA"
                };
                return methods[value] || "SELECCIONAR METODO...";
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="efectivo" label="EFECTIVO">EFECTIVO</SelectItem>
            <SelectItem value="debito" label="TARJETA DEBITO">TARJETA DEBITO</SelectItem>
            <SelectItem value="credito" label="TARJETA CREDITO">TARJETA CREDITO</SelectItem>
            <SelectItem value="transferencia" label="TRANSFERENCIA">TRANSFERENCIA</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {metodoPago === "credito" && tipo === "egreso" && tarjetas && tarjetas.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="tarjeta_id">TARJETA CREDITO</Label>
          <Select name="tarjeta_id" defaultValue={movimiento?.tarjeta_id || ""} disabled={loading} required>
            <SelectTrigger>
              <SelectValue placeholder="SELECCIONAR TARJETA...">
                {(value: string) => {
                  if (!value) return "SELECCIONAR TARJETA...";
                  const t = tarjetas.find((x) => x.id === value);
                  return t?.banco?.toUpperCase() || "SELECCIONAR TARJETA...";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {tarjetas.map(t => <SelectItem key={t.id} value={t.id} label={t.banco?.toUpperCase()}>{t.banco?.toUpperCase()}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="descripcion">DESCRIPCION (OPCIONAL)</Label>
        <Input id="descripcion" name="descripcion" defaultValue={defaultDescripcion} placeholder="EJ. COMPRA DE SUPER" disabled={loading} />
      </div>

      <Button 
        type="submit" 
        className={`w-full ${tipo === 'egreso' ? 'bg-red-600 hover:bg-red-700' : tipo === 'ingreso' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`} 
        disabled={loading}
      >
        {loading ? "PROCESANDO..." : `${movimiento ? "ACTUALIZAR" : "REGISTRAR"} ${tipo.toUpperCase()}`}
      </Button>
    </form>
  );
}
