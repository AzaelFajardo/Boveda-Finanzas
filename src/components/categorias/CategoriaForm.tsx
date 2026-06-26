"use client";

import { useState } from "react";
import { createCategoria } from "@/actions/categorias";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tags, Home, Car, Coffee, ShoppingCart, Briefcase, Heart, Plane, Zap, BookOpen, Gamepad2, Dog, Gift, Dumbbell, Smartphone, Shirt, Music, Film, Camera } from "lucide-react";

export const ICON_OPTIONS = [
  { value: "Tags", icon: Tags, label: "Etiqueta" },
  { value: "Home", icon: Home, label: "Hogar" },
  { value: "Car", icon: Car, label: "Transporte" },
  { value: "Coffee", icon: Coffee, label: "Comida" },
  { value: "ShoppingCart", icon: ShoppingCart, label: "Compras" },
  { value: "Briefcase", icon: Briefcase, label: "Trabajo" },
  { value: "Heart", icon: Heart, label: "Salud" },
  { value: "Plane", icon: Plane, label: "Viajes" },
  { value: "Zap", icon: Zap, label: "Servicios" },
  { value: "BookOpen", icon: BookOpen, label: "Educación" },
  { value: "Gamepad2", icon: Gamepad2, label: "Entretenimiento" },
  { value: "Dog", icon: Dog, label: "Mascotas" },
  { value: "Gift", icon: Gift, label: "Regalos" },
  { value: "Dumbbell", icon: Dumbbell, label: "Deporte" },
  { value: "Smartphone", icon: Smartphone, label: "Tecnología" },
  { value: "Shirt", icon: Shirt, label: "Ropa" },
  { value: "Music", icon: Music, label: "Música" },
  { value: "Film", icon: Film, label: "Cine" },
  { value: "Camera", icon: Camera, label: "Fotografía" },
];

export function CategoriaForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [icono, setIcono] = useState("Tags");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const color = formData.get("color") as string;
    const icono = formData.get("icono") as string;

    if (!nombre) {
      setError("El nombre es obligatorio");
      setLoading(false);
      return;
    }

    const res = await createCategoria({ nombre, color, icono });
    
    if (res.success) {
      setSuccess(true);
      (e.target as HTMLFormElement).reset();
      setIcono("Tags");
    } else {
      setError((res as any).error || "Ocurrió un error");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 bg-card p-6 rounded-xl border border-border shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground">NUEVA CATEGORIA</h3>
      
      {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
      {success && <p className="text-sm text-emerald-500 bg-emerald-500/20 p-2 rounded">CATEGORIA CREADA EXITOSAMENTE</p>}

      <div className="space-y-2">
        <Label htmlFor="nombre">NOMBRE CATEGORIA</Label>
        <Input id="nombre" name="nombre" placeholder="EJ. SUPERMERCADO" disabled={loading} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="color">COLOR</Label>
          <div className="flex items-center space-x-2">
            <Input id="color" name="color" type="color" defaultValue="#3b82f6" className="w-12 h-10 p-1 cursor-pointer" disabled={loading} />
            <span className="text-sm text-muted-foreground">SELECCIONA COLOR</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="icono">ICONO</Label>
          <input type="hidden" name="icono" value={icono} />
          <Select value={icono} onValueChange={(val) => setIcono(val || "")} disabled={loading} items={ICON_OPTIONS.map(opt => ({ value: opt.value, label: opt.label }))}>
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

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "GUARDANDO..." : "CREAR CATEGORIA"}
      </Button>
    </form>
  );
}
