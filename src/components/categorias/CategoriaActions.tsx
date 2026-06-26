"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2 } from "lucide-react";
import { updateCategoria, deleteCategoria } from "@/actions/categorias";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ICON_OPTIONS } from "./CategoriaForm";

export function CategoriaActions({ categoria }: { categoria: any }) {
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [icono, setIcono] = useState(categoria.icono || "Tags");

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const color = formData.get("color") as string;
    const icono = formData.get("icono") as string;

    if (!nombre) {
      setError("El nombre es obligatorio");
      setLoading(false);
      return;
    }

    const res = await updateCategoria(categoria.id, { nombre, color, icono });
    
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
    const res = await deleteCategoria(categoria.id);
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
          title="EDITAR CATEGORIA"
        />
      }>
        <Edit2 className="h-4 w-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>EDITAR CATEGORIA</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleEdit} className="space-y-4">
          {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="nombre">NOMBRE CATEGORIA</Label>
            <Input name="nombre" defaultValue={categoria.nombre} disabled={loading} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="color">COLOR</Label>
              <div className="flex items-center space-x-2">
                <Input name="color" type="color" defaultValue={categoria.color || "#3b82f6"} className="w-12 h-10 p-1 cursor-pointer" disabled={loading} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="icono">ICONO</Label>
              <input type="hidden" name="icono" value={icono} />
              <Select value={icono} onValueChange={(v) => v && setIcono(v)} disabled={loading} items={ICON_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA ICONO">
                    {(value: string) => {
                      const opt = ICON_OPTIONS.find(o => o.value === value);
                      if (!opt) return "SELECCIONA ICONO";
                      return (
                        <div className="flex items-center space-x-2">
                          <opt.icon className="w-4 h-4" />
                          <span>{opt.label}</span>
                        </div>
                      );
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ICON_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} label={opt.label}>
                      <div className="flex items-center space-x-2">
                        <opt.icon className="w-4 h-4" />
                        <span>{opt.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            title="ELIMINAR CATEGORIA"
          />
        }>
          <Trash2 className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ELIMINAR CATEGORIA</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground uppercase">
              ESTAS SEGURO? MOVIMIENTOS PASARAN A OTRO
            </p>
            {deleteError && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{deleteError}</p>}
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={isDeleting}>CANCELAR</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "ELIMINANDO..." : "ELIMINAR"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
