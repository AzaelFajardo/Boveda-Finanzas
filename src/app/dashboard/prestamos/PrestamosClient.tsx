"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Banknote } from "lucide-react";
import { createPrestamo, addAbono } from "@/actions/prestamos";
import { toast } from "sonner";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Cuenta } from "@prisma/client";

interface Props {
  prestamoId?: string;
  isAbono?: boolean;
  cuentas?: any[];
  tipo?: "me_deben" | "yo_debo";
  prestamoTipo?: "me_deben" | "yo_debo"; // Para saber el tipo al abonar
  defaultAccountId?: string | null;
  isLiquidar?: boolean;
  restante?: number;
}

export function PrestamosClient({ prestamoId, isAbono, isLiquidar, cuentas, tipo = "me_deben", prestamoTipo = "me_deben", defaultAccountId, restante }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const isDeuda = tipo === "yo_debo";
  const isAbonoDeuda = prestamoTipo === "yo_debo";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);

    const cuentaId = formData.get("cuenta_id") as string;
    let finalCuentaId = cuentaId;
    if (cuentas?.length === 1) finalCuentaId = cuentas[0].id;

    if ((isAbono || isLiquidar) && prestamoId) {
      const monto = isLiquidar && restante !== undefined ? restante : parseFloat(formData.get("monto") as string);
      const res = await addAbono(prestamoId, monto, finalCuentaId);
      if (res.success) {
        toast.success(isAbonoDeuda ? "Pago registrado exitosamente" : "Abono registrado exitosamente");
        setOpen(false);
      } else {
        toast.error((res as any).error || "Error al registrar");
      }
    } else {
      const persona = formData.get("persona") as string;
      const telefono = formData.get("telefono") as string;
      const monto = parseFloat(formData.get("monto") as string);
      
      const res = await createPrestamo({
        tipo,
        persona,
        telefono,
        monto,
        fecha_prestamo: new Date(),
        estado: "pendiente"
      }, finalCuentaId);
      if (res.success) {
        toast.success(isDeuda ? "Deuda registrada exitosamente" : "Préstamo registrado exitosamente");
        setOpen(false);
      } else {
        toast.error((res as any).error || "Error al registrar");
      }
    }

    setLoading(false);
  }

  if (isAbono) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" className={`w-full gap-2 border-${isAbonoDeuda ? 'purple' : 'emerald'}-500/30 hover:bg-${isAbonoDeuda ? 'purple' : 'emerald'}-50 text-${isAbonoDeuda ? 'purple' : 'emerald'}-700`} />}>
          <Banknote className="h-4 w-4" /> {isAbonoDeuda ? "REGISTRAR PAGO" : "REGISTRAR ABONO"}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isAbonoDeuda ? "REGISTRAR PAGO" : "REGISTRAR ABONO"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
               <Label>{isAbonoDeuda ? "MONTO A PAGAR" : "MONTO DE ABONO"}</Label>
              <Input type="number" name="monto" step="0.01" min="0.01" required placeholder="0.00" />
            </div>
            {cuentas && cuentas.length > 1 && (
              <div className="space-y-2">
                <Label>{isAbonoDeuda ? "EXTRAER DE CUENTA" : "INGRESAR A CUENTA"}</Label>
                <Select name="cuenta_id" required defaultValue={defaultAccountId || undefined}>
                  <SelectTrigger>
                    <SelectValue placeholder="SELECCIONAR...">
                      {(value: string) => {
                        if (!value) return "SELECCIONAR...";
                        const c = cuentas.find((c: any) => c.id === value);
                        return c ? c.nombre.toUpperCase() : "SELECCIONAR...";
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {cuentas.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre.toUpperCase()}>{c.nombre.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button type="submit" className={`w-full bg-${isAbonoDeuda ? 'purple' : 'emerald'}-600 hover:bg-${isAbonoDeuda ? 'purple' : 'emerald'}-700`} disabled={loading}>
              {loading ? "REGISTRANDO..." : (isAbonoDeuda ? "REGISTRAR PAGO" : "REGISTRAR ABONO")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  if (isLiquidar) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" className={`w-full gap-2 border-${isAbonoDeuda ? 'purple' : 'emerald'}-500/30 hover:bg-${isAbonoDeuda ? 'purple' : 'emerald'}-50 text-${isAbonoDeuda ? 'purple' : 'emerald'}-700`} />}>
          <Banknote className="h-4 w-4" /> LIQUIDAR
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isAbonoDeuda ? "LIQUIDAR DEUDA" : "LIQUIDAR PRESTAMO"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2 rounded-lg bg-muted p-4 text-center">
               <p className="text-sm text-muted-foreground mb-1">MONTO A LIQUIDAR</p>
               <p className="text-3xl font-bold text-destructive">${restante?.toLocaleString()}</p>
            </div>
            {cuentas && cuentas.length > 1 && (
              <div className="space-y-2">
                <Label>{isAbonoDeuda ? "EXTRAER DE CUENTA" : "INGRESAR A CUENTA"}</Label>
                <Select name="cuenta_id" required defaultValue={defaultAccountId || undefined}>
                  <SelectTrigger>
                    <SelectValue placeholder="SELECCIONAR...">
                      {(value: string) => {
                        if (!value) return "SELECCIONAR...";
                        const c = cuentas.find((c: any) => c.id === value);
                        return c ? c.nombre.toUpperCase() : "SELECCIONAR...";
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {cuentas.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre.toUpperCase()}>{c.nombre.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button type="submit" className={`w-full bg-${isAbonoDeuda ? 'purple' : 'emerald'}-600 hover:bg-${isAbonoDeuda ? 'purple' : 'emerald'}-700`} disabled={loading}>
              {loading ? "REGISTRANDO..." : "CONFIRMAR Y LIQUIDAR"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className={`gap-2 bg-${isDeuda ? 'purple' : 'emerald'}-600 hover:bg-${isDeuda ? 'purple' : 'emerald'}-700 text-white`} />}>
        <Plus className="h-4 w-4" /> {isDeuda ? "NUEVA DEUDA" : "NUEVO PRESTAMO"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isDeuda ? "NUEVA DEUDA" : "NUEVO PRESTAMO"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>{isDeuda ? "ACREEDOR" : "DEUDOR"}</Label>
            <Input name="persona" required placeholder="EJ: JUAN PEREZ" />
          </div>
          <div className="space-y-2">
            <Label>TELEFONO (OPCIONAL)</Label>
            <Input name="telefono" placeholder="EJ: 555-1234" />
          </div>
          <div className="space-y-2">
            <Label>{isDeuda ? "MONTO DE DEUDA" : "MONTO PRESTADO"}</Label>
            <Input type="number" name="monto" step="0.01" min="0.01" required placeholder="0.00" />
          </div>
          {cuentas && cuentas.length > 1 && (
            <div className="space-y-2">
               <Label>{isDeuda ? "INGRESAR A CUENTA" : "EXTRAER DE CUENTA"}</Label>
              <Select name="cuenta_id" required defaultValue={defaultAccountId || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONAR...">
                    {(value: string) => {
                      if (!value) return "SELECCIONAR...";
                      const c = cuentas.find((c: any) => c.id === value);
                      return c ? c.nombre.toUpperCase() : "SELECCIONAR...";
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {cuentas.map(c => <SelectItem key={c.id} value={c.id} label={c.nombre.toUpperCase()}>{c.nombre.toUpperCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button type="submit" className={`w-full bg-${isDeuda ? 'purple' : 'emerald'}-600 hover:bg-${isDeuda ? 'purple' : 'emerald'}-700 text-white`} disabled={loading}>
            {loading ? "REGISTRANDO..." : (isDeuda ? "CREAR DEUDA" : "CREAR PRESTAMO")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
