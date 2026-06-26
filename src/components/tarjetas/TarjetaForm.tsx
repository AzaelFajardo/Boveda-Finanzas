"use client";

import { useState } from "react";
import { createTarjeta } from "@/actions/tarjetas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function TarjetaForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const banco = formData.get("banco") as string;
    const limite_credito = parseFloat(formData.get("limite_credito") as string);
    const fecha_corte = parseInt(formData.get("fecha_corte") as string);
    const fecha_pago = parseInt(formData.get("fecha_pago") as string);
    const deuda_inicial = parseFloat(formData.get("deuda_inicial") as string) || 0;

    if (!banco || isNaN(limite_credito) || isNaN(fecha_corte) || isNaN(fecha_pago)) {
      setError("Todos los campos excepto la deuda inicial son obligatorios y deben ser válidos.");
      setLoading(false);
      return;
    }

    const res = await createTarjeta({ banco, limite_credito, fecha_corte, fecha_pago, deuda_inicial });
    
    if (res.success) {
      setSuccess(true);
      (e.target as HTMLFormElement).reset();
    } else {
      setError((res as any).error || "Ocurrió un error al registrar la tarjeta");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 bg-card p-6 rounded-xl border border-border shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground">NUEVA TARJETA</h3>
      
      {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
      {success && <p className="text-sm text-emerald-500 bg-emerald-500/20 p-2 rounded">TARJETA REGISTRADA EXITOSAMENTE</p>}

      <div className="space-y-2">
        <Label htmlFor="banco">NOMBRE / BANCO</Label>
        <Input id="banco" name="banco" placeholder="EJ. NU, BBVA ORO" disabled={loading} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="limite_credito">LIMITE DE CREDITO ($)</Label>
        <Input id="limite_credito" name="limite_credito" type="number" step="0.01" placeholder="0.00" disabled={loading} required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="fecha_corte">DIA DE CORTE</Label>
          <Input id="fecha_corte" name="fecha_corte" type="number" min="1" max="31" placeholder="EJ. 15" disabled={loading} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fecha_pago">DIA DE PAGO</Label>
          <Input id="fecha_pago" name="fecha_pago" type="number" min="1" max="31" placeholder="EJ. 5" disabled={loading} required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="deuda_inicial">DEUDA ACTUAL ($)</Label>
        <Input id="deuda_inicial" name="deuda_inicial" type="number" step="0.01" placeholder="0.00" defaultValue="0" disabled={loading} />
      </div>

      <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={loading}>
        {loading ? "GUARDANDO..." : "REGISTRAR TARJETA"}
      </Button>
    </form>
  );
}
