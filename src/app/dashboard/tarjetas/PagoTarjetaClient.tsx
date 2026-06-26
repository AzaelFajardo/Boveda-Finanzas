"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Banknote } from "lucide-react";
import { pagarTarjeta } from "@/actions/tarjetas";
import { toast } from "sonner";
import type { Cuenta } from "@prisma/client";

interface Props {
  tarjetaId: string;
  deudaActual: number;
  cuentas: any[];
}

export function PagoTarjetaClient({ tarjetaId, deudaActual, cuentas }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const cuentaId = formData.get("cuentaId") as string;
    const monto = parseFloat(formData.get("monto") as string);

    if (monto > deudaActual) {
      toast.error("No puedes pagar más de la deuda actual");
      setLoading(false);
      return;
    }

    const res = await pagarTarjeta(tarjetaId, cuentaId, monto);
    
    if (res.success) {
      toast.success("Pago registrado exitosamente");
      setOpen(false);
    } else {
      toast.error((res as any).error || "Error al procesar el pago");
    }
    
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="mt-4 w-full gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-50" />
      }>
        <Banknote className="h-4 w-4" /> PAGAR TARJETA
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>PAGAR TARJETA</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>MONTO A PAGAR (MAX: ${deudaActual.toLocaleString("es-MX")})</Label>
            <Input type="number" name="monto" step="0.01" min="0.01" max={deudaActual} required placeholder="0.00" />
          </div>
          <div className="space-y-2">
            <Label>PAGAR DESDE CUENTA</Label>
            <Select name="cuentaId" required>
              <SelectTrigger>
                <SelectValue placeholder="SELECCIONA CUENTA...">
                  {(value: string) => {
                    if (!value) return "SELECCIONA CUENTA...";
                    const c = cuentas.find((c: any) => c.id === value);
                    return c ? `${c.nombre.toUpperCase()} (SALDO: $${Number(c.saldo_actual).toLocaleString("es-MX")})` : "SELECCIONA CUENTA...";
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {cuentas.map(c => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nombre.toUpperCase()} (SALDO: ${Number(c.saldo_actual).toLocaleString("es-MX")})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
            {loading ? "PROCESANDO..." : "CONFIRMAR PAGO"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
