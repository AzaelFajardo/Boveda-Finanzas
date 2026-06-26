"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2 } from "lucide-react";
import { updateTarjeta, deleteTarjeta } from "@/actions/tarjetas";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function TarjetaActions({ tarjeta }: { tarjeta: any }) {
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const banco = formData.get("banco") as string;
    const limite_credito = parseFloat(formData.get("limite_credito") as string);
    const fecha_corte = parseInt(formData.get("fecha_corte") as string);
    const fecha_pago = parseInt(formData.get("fecha_pago") as string);

    if (!banco || isNaN(limite_credito) || isNaN(fecha_corte) || isNaN(fecha_pago)) {
      setError("Todos los campos son obligatorios y deben ser válidos.");
      setLoading(false);
      return;
    }

    const res = await updateTarjeta(tarjeta.id, { banco, limite_credito, fecha_corte, fecha_pago });
    
    if (res.success) {
      setOpen(false);
    } else {
      setError((res as any).error || "Ocurrió un error al actualizar la tarjeta");
    }
    setLoading(false);
  }

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError("");
    const res = await deleteTarjeta(tarjeta.id);
    if (res.success) {
      setDeleteOpen(false);
    } else {
      setDeleteError((res as any).error || "Ocurrió un error al eliminar");
    }
    setIsDeleting(false);
  }

  return (
    <div className="flex items-center space-x-1">
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button 
          variant="ghost" 
          size="icon-sm" 
          className="text-muted-foreground hover:text-primary h-8 w-8"
          title="EDITAR TARJETA"
        />
      }>
        <Edit2 className="h-4 w-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>EDITAR TARJETA</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleEdit} className="space-y-4">
          {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="banco">NOMBRE / BANCO</Label>
            <Input name="banco" defaultValue={tarjeta.banco} disabled={loading} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="limite_credito">LIMITE DE CREDITO ($)</Label>
            <Input name="limite_credito" type="number" step="0.01" defaultValue={tarjeta.limite_credito} disabled={loading} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fecha_corte">DIA DE CORTE</Label>
              <Input name="fecha_corte" type="number" min="1" max="31" defaultValue={tarjeta.fecha_corte} disabled={loading} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fecha_pago">DIA DE PAGO</Label>
              <Input name="fecha_pago" type="number" min="1" max="31" defaultValue={tarjeta.fecha_pago} disabled={loading} required />
            </div>
          </div>

          <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={loading}>
            {loading ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger render={
          <Button 
            variant="ghost" 
            size="icon-sm" 
            className="text-muted-foreground hover:text-destructive h-8 w-8"
            title="ELIMINAR TARJETA"
          />
        }>
          <Trash2 className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ELIMINAR TARJETA</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground uppercase">
              ESTAS SEGURO? NO DISPONIBLE NUEVOS REGISTROS.
            </p>
            {deleteError && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{deleteError}</p>}
            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={isDeleting}>CANCELAR</Button>
              <Button type="button" variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "ELIMINANDO..." : "ELIMINAR"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
