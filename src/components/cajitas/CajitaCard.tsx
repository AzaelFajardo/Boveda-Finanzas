"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, PiggyBank, Pencil, Trash2, ArrowUpRight } from "lucide-react";
import { updateCajita, deleteCajita, transferFromCajitaToCuenta } from "@/actions/cajitas";
import { toast } from "sonner";

export function CajitaCard({ cajita, cuentas, defaultAccountId }: { cajita: any; cuentas: any[]; defaultAccountId?: string | null }) {
  const [openEdit, setOpenEdit] = useState(false);
  const [openRetirar, setOpenRetirar] = useState(false);
  const [loading, setLoading] = useState(false);

  const progreso = cajita.meta && cajita.meta > 0 ? (cajita.saldo / cajita.meta) * 100 : 0;
  const porcentaje = Math.min(progreso, 100).toFixed(1);

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const meta = formData.get("meta") ? parseFloat(formData.get("meta") as string) : undefined;

    const res = await updateCajita(cajita.id, { nombre, meta });
    if (res.success) {
      toast.success("Meta actualizada correctamente");
      setOpenEdit(false);
    } else {
      toast.error((res as any).error || "Error al actualizar");
    }
    setLoading(false);
  }

  async function handleDelete() {
    if (cajita.saldo > 0) {
      toast.error("No puedes eliminar una meta con fondos. Retíralos primero.");
      return;
    }
    if (!confirm(`¿Estás seguro de eliminar la meta "${cajita.nombre}"?`)) return;

    setLoading(true);
    const res = await deleteCajita(cajita.id);
    if (!res.success) {
      toast.error((res as any).error || "Error al eliminar");
    } else {
      toast.success("Meta eliminada correctamente");
    }
    setLoading(false);
  }

  async function handleRetirar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const cuentaId = formData.get("cuentaId") as string;
    const monto = parseFloat(formData.get("monto") as string);

    if (monto > cajita.saldo) {
      toast.error("No puedes retirar más de lo que tienes en la meta.");
      setLoading(false);
      return;
    }

    const res = await transferFromCajitaToCuenta(cajita.id, cuentaId, monto);
    if (res.success) {
      toast.success("Fondos retirados exitosamente");
      setOpenRetirar(false);
    } else {
      toast.error((res as any).error || "Error al retirar fondos");
    }
    setLoading(false);
  }

  return (
    <>
      <Card className="relative overflow-hidden hover:border-[#8a05be]/50 transition-colors group">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-[#8a05be]/10 rounded-lg">
                <PiggyBank className="h-5 w-5 text-[#8a05be]" />
              </div>
              <CardTitle className="text-xl">{cajita.nombre.toUpperCase()}</CardTitle>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setOpenEdit(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mt-4">
            <div className="flex justify-between items-end">
              <p className="text-3xl font-bold sensitive-data">${Number(cajita.saldo).toLocaleString("es-MX", { minimumFractionDigits: 2 })}</p>
              {cajita.saldo > 0 && (
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => setOpenRetirar(true)}>
                  <ArrowUpRight className="h-3 w-3" /> RETIRAR
                </Button>
              )}
            </div>
            
            {cajita.meta && cajita.meta > 0 ? (
              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1 sensitive-data">
                    <Target className="h-4 w-4" /> META: ${cajita.meta.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                  <span className="font-medium text-[#8a05be]">{porcentaje}%</span>
                </div>
                <Progress value={Math.min(progreso, 100)} className="h-2 bg-[#8a05be]/20" />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mt-2">SIN META DEFINIDA</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog para Editar Meta */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>EDITAR META</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-2">
              <Label>NOMBRE DE META</Label>
              <Input name="nombre" defaultValue={cajita.nombre} required />
            </div>
            <div className="space-y-2">
              <Label>META (OPCIONAL)</Label>
              <Input type="number" name="meta" step="0.01" defaultValue={cajita.meta || ""} />
            </div>
            <Button type="submit" className="w-full bg-[#8a05be] hover:bg-[#8a05be]/90" disabled={loading}>
              {loading ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog para Retirar Fondos */}
      <Dialog open={openRetirar} onOpenChange={setOpenRetirar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>RETIRAR FONDOS</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRetirar} className="space-y-4">
            <div className="space-y-2">
              <Label>MONTO A RETIRAR (MAX: ${Number(cajita.saldo).toLocaleString()})</Label>
              <Input type="number" name="monto" step="0.01" max={cajita.saldo} min="0.01" required placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label>TRANSFERIR A CUENTA</Label>
              <Select name="cuentaId" required defaultValue={defaultAccountId || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA CUENTA...">
                    {(value: string) => {
                      if (!value) return "SELECCIONA CUENTA...";
                      const cuenta = cuentas.find((c: any) => c.id === value);
                      return cuenta ? `${cuenta.nombre.toUpperCase()} ($${cuenta.saldo_actual})` : "SELECCIONA CUENTA...";
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {cuentas.map((c: any) => (
                    <SelectItem key={c.id} value={c.id} label={c.nombre?.toUpperCase()}>
                      {c.nombre?.toUpperCase()} (${c.saldo_actual})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "PROCESANDO..." : "RETIRAR"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
