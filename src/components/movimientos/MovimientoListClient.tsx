"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowDownRight, ArrowUpRight, ArrowRightLeft, Banknote, CreditCard, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { deleteMovimiento } from "@/actions/movimientos";
import type { Categoria, Cuenta, Movimiento } from "@prisma/client";
import { toast } from "sonner";

// Import the form for editing
import { MovimientoForm } from "./MovimientoForm";

type MovimientoWithRelations = Movimiento & {
  categoria: Categoria | null;
  origen: Cuenta | null;
  destino: Cuenta | null;
};

interface Props {
  movimientos: MovimientoWithRelations[];
  categorias: any[];
  cuentas: any[];
  tarjetas?: any[];
}

export function MovimientoListClient({ movimientos, categorias, cuentas, tarjetas = [] }: Props) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editMovimiento, setEditMovimiento] = useState<MovimientoWithRelations | null>(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const filteredMovimientos = useMemo(() => {
    return movimientos.filter(mov => {
      const matchesSearch = (mov.descripcion || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "all" || mov.categoria_id === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [movimientos, searchTerm, categoryFilter]);

  async function handleDelete() {
    if (!deleteId) return;
    setIsDeleting(true);
    const res = await deleteMovimiento(deleteId);
    if (res.success) {
      toast.success("Movimiento eliminado correctamente");
      setDeleteId(null);
    } else {
      toast.error((res as any).error || "Error al eliminar");
    }
    setIsDeleting(false);
  }

  return (
    <div className="bg-card p-6 rounded-xl border border-border shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h3 className="text-lg font-semibold text-card-foreground">ULTIMOS MOVIMIENTOS</h3>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Input 
            placeholder="BUSCAR DESCRIPCION..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-[200px]"
          />
          <Select value={categoryFilter} onValueChange={(v) => v && setCategoryFilter(v)}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="CATEGORIA">
                {(value: string) => {
                  if (!value || value === "all") return "TODAS LAS CATEGORIAS";
                  const cat = categorias.find((c) => c.id === value);
                  return cat?.nombre?.toUpperCase() || "CATEGORIA";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">TODAS LAS CATEGORIAS</SelectItem>
              {categorias.map(cat => (
                <SelectItem key={cat.id} value={cat.id}>{cat.nombre?.toUpperCase()}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredMovimientos.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          No se encontraron movimientos.
        </div>
      ) : (
        <div className="overflow-x-auto overflow-y-auto max-h-[500px] relative">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10 shadow-sm">
              <TableRow>
                <TableHead className="whitespace-nowrap">FECHA</TableHead>
                <TableHead className="min-w-[150px]">DESCRIPCION</TableHead>
                <TableHead>CATEGORIA</TableHead>
                <TableHead>CUENTA</TableHead>
                <TableHead>METODO</TableHead>
                <TableHead className="text-right">MONTO</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMovimientos.map((mov) => {
                const isEgreso = mov.tipo === "egreso";
                const isIngreso = mov.tipo === "ingreso";
                const isTransferencia = mov.tipo === "transferencia";

                return (
                  <TableRow key={mov.id}>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {format(new Date(mov.fecha), "d MMM, yyyy", { locale: es })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {isEgreso && <ArrowDownRight className="w-4 h-4 text-destructive" />}
                        {isIngreso && <ArrowUpRight className="w-4 h-4 text-emerald-500" />}
                        {isTransferencia && <ArrowRightLeft className="w-4 h-4 text-blue-500" />}
                        <span className="font-medium text-foreground uppercase">
                          {mov.descripcion || (isTransferencia ? "TRANSFERENCIA" : isEgreso ? "EGRESO" : "INGRESO")}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {mov.categoria ? (
                        <Badge variant="outline" className="uppercase" style={{ borderColor: mov.categoria.color || "#e2e8f0", color: mov.categoria.color || "#64748b" }}>
                          {mov.categoria.nombre}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {isTransferencia 
                        ? `${mov.origen?.nombre} → ${mov.destino?.nombre}`
                        : isEgreso 
                          ? mov.origen?.nombre 
                          : mov.destino?.nombre}
                    </TableCell>
                    <TableCell>
                      {mov.metodo_pago === 'efectivo' && <Badge variant="outline" className="flex w-fit items-center gap-1 uppercase"><Banknote className="w-3 h-3" /> EFECTIVO</Badge>}
                      {(mov.metodo_pago === 'credito' || mov.metodo_pago === 'debito') && <Badge variant="outline" className="flex w-fit items-center gap-1 uppercase"><CreditCard className="w-3 h-3" /> TARJETA</Badge>}
                      {mov.metodo_pago === 'transferencia' && <Badge variant="outline" className="flex w-fit items-center gap-1 uppercase"><ArrowRightLeft className="w-3 h-3" /> TRANSFERENCIA</Badge>}
                      {!mov.metodo_pago && <span className="text-muted-foreground text-sm">-</span>}
                    </TableCell>
                    <TableCell className={`text-right font-semibold sensitive-data ${isEgreso ? "text-destructive" : isIngreso ? "text-emerald-500" : "text-blue-600"}`}>
                      {isEgreso ? "-" : isIngreso ? "+" : ""}${Number(mov.monto).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="h-8 w-8" />}>
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditMovimiento(mov)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            EDITAR
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setDeleteId(mov.id)} variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            ELIMINAR
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialog para Confirmar Eliminacion */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ELIMINAR MOVIMIENTO</DialogTitle>
            <DialogDescription>
              ¿Estás seguro que deseas eliminar este movimiento? Esta acción revertirá los saldos de las cuentas afectadas y no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} disabled={isDeleting}>CANCELAR</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "ELIMINANDO..." : "ELIMINAR"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit implementation left simple for now, using the same form logic but would need its own state mapping or full reusable form refactor. Instead, we can create a smaller edit form component inside the dialog */}
      <Dialog open={!!editMovimiento} onOpenChange={(open) => !open && setEditMovimiento(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>EDITAR MOVIMIENTO</DialogTitle>
          </DialogHeader>
          {editMovimiento && (
            <MovimientoForm
              categorias={categorias}
              cuentas={cuentas}
              tarjetas={tarjetas}
              movimiento={editMovimiento}
              onSuccess={() => setEditMovimiento(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
