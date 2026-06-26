import { prisma } from "@/lib/prisma";
import { Tags, Home, Car, Coffee, ShoppingCart, Briefcase, Heart, Plane, Zap, BookOpen, Gamepad2, Dog, Gift, Dumbbell, Smartphone, Shirt, Music, Film, Camera } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CategoriaActions } from "./CategoriaActions";
import { serializePrisma } from "@/lib/utils";

const ICON_MAP: Record<string, React.ElementType> = {
  Tags, Home, Car, Coffee, ShoppingCart, Briefcase, Heart, Plane, Zap, BookOpen, Gamepad2, Dog, Gift, Dumbbell, Smartphone, Shirt, Music, Film, Camera
};

export async function CategoriaList() {
  const categoriasRaw = await prisma.categoria.findMany({
    orderBy: { createdAt: "desc" },
  });
  const categorias = serializePrisma(categoriasRaw);

  if (categorias.length === 0) {
    return (
      <div className="bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col items-center justify-center text-center h-48">
        <Tags className="w-10 h-10 text-muted-foreground mb-3" />
        <p className="text-muted-foreground">SIN CATEGORIAS REGISTRADAS</p>
        <p className="text-sm text-muted-foreground">CREA UNA AHORA</p>
      </div>
    );
  }

  return (
    <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground mb-4">CATEGORIAS</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {categorias.map((cat) => {
          const Icon = cat.icono && ICON_MAP[cat.icono] ? ICON_MAP[cat.icono] : Tags;
          
          return (
            <div 
              key={cat.id} 
              className="flex items-center p-3 rounded-lg border border-border hover:border-slate-200 transition-colors shadow-sm"
            >
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center mr-3 text-white shadow-sm"
                style={{ backgroundColor: cat.color || "#3b82f6" }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="font-medium text-card-foreground truncate uppercase">{cat.nombre}</p>
              </div>
              <div className="ml-2">
                <CategoriaActions categoria={cat} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
