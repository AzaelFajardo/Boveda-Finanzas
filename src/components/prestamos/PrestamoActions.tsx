"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2 } from "lucide-react";
import { updatePrestamo, deletePrestamo } from "@/actions/prestamos";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PrestamoActions({ prestamo, isDeuda }: { prestamo: any, isDeuda: boolean }) {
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
    const persona = formData.get("persona") as string;
    const telefono = formData.get("telefono") as string;
    const monto = parseFloat(formData.get("monto") as string);

    if (!persona || isNaN(monto)) {
      setError("La persona y el monto son obligatorios.");
      setLoading(false);
      return;
    }

    const res = await updatePrestamo(prestamo.id, { persona, telefono, monto });
    
    if (res.success) {
      setOpen(false);
    } else {
      setError((res as any).error || "Ocurrió un error al actualizar");
    }
    setLoading(false);
  }

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError("");
    const res = await deletePrestamo(prestamo.id);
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
          size="icon" 
          className="text-muted-foreground hover:text-primary h-8 w-8"
          title="EDITAR"
        />
      }>
        <Edit2 className="h-4 w-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isDeuda ? "EDITAR DEUDA" : "EDITAR PRESTAMO"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleEdit} className="space-y-4">
          {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="persona">{isDeuda ? "ACREEDOR" : "DEUDOR"}</Label>
            <Input name="persona" defaultValue={prestamo.persona} disabled={loading} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefono">TELEFONO</Label>
            <Input name="telefono" defaultValue={prestamo.telefono || ""} disabled={loading} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="monto">MONTO TOTAL ($)</Label>
            <Input name="monto" type="number" step="0.01" defaultValue={prestamo.monto} disabled={loading} required />
          </div>

          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={loading}>
            {loading ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger render={
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-destructive h-8 w-8"
            title="ELIMINAR"
          />
        }>
          <Trash2 className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isDeuda ? "ELIMINAR DEUDA" : "ELIMINAR PRESTAMO"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground uppercase">
              ESTAS SEGURO? SE ELIMINARA HISTORIAL.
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
