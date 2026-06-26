"use client";

import { useState, useTransition } from "react";
import { getMovimientosPorCategoria } from "@/actions/dashboard";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Loader2, Receipt, CreditCard, Wallet } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerTitle,
} from "@/components/ui/drawer";

interface Movimiento {
  id: string;
  fecha: string;
  monto: number;
  descripcion: string;
  metodo_pago: string | null;
  cuenta: string | null;
}

interface Props {
  categoriaNombre: string;
  categoriaColor: string;
  totalGastado: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const METODO_ICONS: Record<string, React.ReactNode> = {
  efectivo: <Wallet className="h-3.5 w-3.5" />,
  debito: <CreditCard className="h-3.5 w-3.5" />,
  credito: <CreditCard className="h-3.5 w-3.5" />,
  transferencia: <Receipt className="h-3.5 w-3.5" />,
  spei: <Receipt className="h-3.5 w-3.5" />,
};

export function CategoriaDetalle({ categoriaNombre, categoriaColor, totalGastado, open, onOpenChange }: Props) {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [isPending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState(false);

  function handleOpenChange(newOpen: boolean) {
    if (newOpen && !loaded) {
      startTransition(async () => {
        const data = await getMovimientosPorCategoria(categoriaNombre);
        setMovimientos(data);
        setLoaded(true);
      });
    }
    if (!newOpen) {
      setLoaded(false);
    }
    onOpenChange(newOpen);
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <div className="flex items-center gap-3">
            <span
              className="inline-block w-4 h-4 rounded-full shrink-0"
              style={{ backgroundColor: categoriaColor }}
            />
            <DrawerTitle>{categoriaNombre.toUpperCase()}</DrawerTitle>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-destructive sensitive-data">
              -${totalGastado.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-muted-foreground uppercase">
              este mes
            </span>
          </div>
        </DrawerHeader>

        <DrawerBody>
          {isPending ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">
                Cargando movimientos...
              </span>
            </div>
          ) : movimientos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Receipt className="h-8 w-8 mb-2 opacity-40" />
              <span className="text-xs uppercase tracking-wider">Sin movimientos</span>
            </div>
          ) : (
            <div className="space-y-1">
              {movimientos.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-center gap-3 py-3 border-b border-border/50 last:border-0"
                >
                  {/* Icon */}
                  <div
                    className="flex items-center justify-center w-9 h-9 rounded-lg shrink-0"
                    style={{ backgroundColor: `${categoriaColor}18` }}
                  >
                    <span style={{ color: categoriaColor }}>
                      {METODO_ICONS[mov.metodo_pago || ""] || <Receipt className="h-3.5 w-3.5" />}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {mov.descripcion.toUpperCase()}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                      <span>{format(new Date(mov.fecha), "dd MMM", { locale: es }).toUpperCase()}</span>
                      {mov.cuenta && (
                        <>
                          <span className="text-border">·</span>
                          <span className="truncate">{mov.cuenta.toUpperCase()}</span>
                        </>
                      )}
                      {mov.metodo_pago && (
                        <>
                          <span className="text-border">·</span>
                          <span>{mov.metodo_pago.toUpperCase()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Amount */}
                  <span className="text-sm font-semibold text-destructive whitespace-nowrap sensitive-data">
                    -${mov.monto.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}

              {/* Total footer */}
              <div className="pt-3 mt-2 border-t border-border flex items-center justify-between">
                <span className="text-xs text-muted-foreground uppercase font-medium">
                  {movimientos.length} {movimientos.length === 1 ? "movimiento" : "movimientos"}
                </span>
                <span className="text-sm font-bold text-destructive sensitive-data">
                  -${totalGastado.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
