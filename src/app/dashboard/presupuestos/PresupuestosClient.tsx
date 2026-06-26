"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit2 } from "lucide-react";
import { updateCategoria } from "@/actions/categorias";
import { toast } from "sonner";

interface Props {
  categoriaId: string;
  currentPresupuesto: number;
  categoriaNombre: string;
}

export function PresupuestosClient({ categoriaId, currentPresupuesto, categoriaNombre }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const monto = parseFloat(formData.get("presupuesto") as string) || 0;

    const res = await updateCategoria(categoriaId, { presupuesto_mensual: monto });

    if (res.success) {
      toast.success("Presupuesto guardado correctamente");
      setOpen(false);
    } else {
      toast.error((res as any).error || "Error al guardar el presupuesto");
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" />}>
        <Edit2 className="h-4 w-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>EDITAR PRESUPUESTO</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Presupuesto Mensual Límite</Label>
            <Input 
              type="number" 
              name="presupuesto" 
              step="0.01" 
              min="0" 
              defaultValue={currentPresupuesto || ""}
              placeholder="Ej: 5000" 
            />
            <p className="text-xs text-muted-foreground">
              Déjalo en 0 si no deseas tener un límite para esta categoría.
            </p>
          </div>
          <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
            {loading ? "Guardando..." : "Guardar Presupuesto"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
