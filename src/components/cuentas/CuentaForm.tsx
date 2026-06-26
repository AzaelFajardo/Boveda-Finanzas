"use client";

import { useState } from "react";
import { createCuenta } from "@/actions/cuentas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CuentaForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const tipo = formData.get("tipo") as string;
    const color = formData.get("color") as string;
    const saldoInicial = parseFloat(formData.get("saldo") as string);

    if (!nombre || !tipo || isNaN(saldoInicial)) {
      setError("Todos los campos son obligatorios y el saldo debe ser numérico.");
      setLoading(false);
      return;
    }

    const res = await createCuenta({ nombre, tipo, saldo_actual: saldoInicial, color });
    
    if (res.success) {
      setSuccess(true);
      (e.target as HTMLFormElement).reset();
    } else {
      setError((res as any).error || "Ocurrió un error al crear la cuenta");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 bg-card p-6 rounded-xl border border-border shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground">NUEVA CUENTA</h3>
      
      {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
      {success && <p className="text-sm text-emerald-500 bg-emerald-500/20 p-2 rounded">CUENTA CREADA EXITOSAMENTE</p>}

      <div className="space-y-2">
        <Label htmlFor="nombre">NOMBRE DE CUENTA</Label>
        <Input id="nombre" name="nombre" placeholder="EJ. BBVA DEBITO" disabled={loading} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tipo">TIPO DE CUENTA</Label>
        <Select name="tipo" defaultValue="banco" disabled={loading} items={[{ value: "banco", label: "BANCO / DEBITO" }, { value: "ahorro", label: "AHORRO / INVERSION" }, { value: "efectivo", label: "EFECTIVO" }]}>
          <SelectTrigger>
            <SelectValue placeholder="SELECCIONA EL TIPO">
              {(value: string) => {
                const map: Record<string, string> = { banco: "BANCO / DEBITO", ahorro: "AHORRO / INVERSION", efectivo: "EFECTIVO" };
                return map[value] || "SELECCIONA EL TIPO";
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="banco" label="BANCO / DEBITO">BANCO / DEBITO</SelectItem>
            <SelectItem value="ahorro" label="AHORRO / INVERSION">AHORRO / INVERSION</SelectItem>
            <SelectItem value="efectivo" label="EFECTIVO">EFECTIVO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="color">COLOR DE CUENTA</Label>
        <div className="flex items-center space-x-2">
          <Input id="color" name="color" type="color" defaultValue="#10b981" className="w-12 h-10 p-1 cursor-pointer" disabled={loading} />
          <span className="text-sm text-muted-foreground">SELECCIONA UN COLOR</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="saldo">SALDO INICIAL ($)</Label>
        <Input id="saldo" name="saldo" type="number" step="0.01" placeholder="0.00" disabled={loading} />
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "GUARDANDO..." : "CREAR CUENTA"}
      </Button>
    </form>
  );
}
