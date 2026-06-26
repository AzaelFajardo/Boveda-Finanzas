import { CategoriaForm } from "@/components/categorias/CategoriaForm";
import { CategoriaList } from "@/components/categorias/CategoriaList";

export const metadata = {
  title: "CATEGORIAS",
};

export default function CategoriasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">CATEGORIAS</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <CategoriaForm />
        </div>
        <div className="lg:col-span-2">
          <CategoriaList />
        </div>
      </div>
    </div>
  );
}
