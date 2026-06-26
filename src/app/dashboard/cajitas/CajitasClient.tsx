"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ArrowRightLeft } from "lucide-react";
import { createCajita, transferToCajita } from "@/actions/cajitas";
import { toast } from "sonner";

export function CajitasClient({ cuentas, cajitas, defaultAccountId }: { cuentas: any[]; cajitas: any[]; defaultAccountId?: string | null }) {
  const [openCrear, setOpenCrear] = useState(false);
  const [openTransferir, setOpenTransferir] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleCrearCajita(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const meta = formData.get("meta") ? parseFloat(formData.get("meta") as string) : undefined;

    const res = await createCajita({ nombre, meta });
    if (res.success) {
      toast.success("Meta creada exitosamente");
      setOpenCrear(false);
    } else {
      toast.error((res as any).error || "Error al crear meta");
    }
    setLoading(false);
  }

  async function handleTransferir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const cajitaId = formData.get("cajitaId") as string;
    const cuentaId = formData.get("cuentaId") as string;
    const monto = parseFloat(formData.get("monto") as string);

    const res = await transferToCajita(cajitaId, cuentaId, monto);
    if (res.success) {
      toast.success("Fondos transferidos exitosamente");
      setOpenTransferir(false);
    } else {
      toast.error((res as any).error || "Error al transferir fondos");
    }
    setLoading(false);
  }

  return (
    <div className="flex gap-2">
      <Dialog open={openTransferir} onOpenChange={setOpenTransferir}>
        <DialogTrigger render={<Button variant="outline" className="gap-2" />}>
          <ArrowRightLeft className="h-4 w-4" /> TRANSFERIR
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>TRANSFERIR</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTransferir} className="space-y-4">
            <div className="space-y-2">
              <Label>DESDE CUENTA</Label>
              <Select name="cuentaId" required defaultValue={defaultAccountId || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA ORIGEN...">
                    {(value: string) => {
                      if (!value) return "SELECCIONA ORIGEN...";
                      const c = cuentas.find((c: any) => c.id === value);
                      return c ? `${c.nombre.toUpperCase()} ($${c.saldo_actual})` : "SELECCIONA ORIGEN...";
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
            <div className="space-y-2">
              <Label>HACIA META</Label>
              <Select name="cajitaId" required items={cajitas.map((c: any) => ({ value: c.id, label: c.nombre?.toUpperCase() }))}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA META...">
                    {(value: string) => {
                      if (!value) return "SELECCIONA META...";
                      const c = cajitas.find((c: any) => c.id === value);
                      return c ? `${c.nombre.toUpperCase()} ($${c.saldo})` : "SELECCIONA META...";
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {cajitas.map((c: any) => (
                    <SelectItem key={c.id} value={c.id} label={c.nombre?.toUpperCase()}>
                      {c.nombre?.toUpperCase()} (${c.saldo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>MONTO ($)</Label>
              <Input type="number" name="monto" step="0.01" min="0.01" required placeholder="0.00" />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "TRANSFIRIENDO..." : "TRANSFERIR"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={openCrear} onOpenChange={setOpenCrear}>
        <DialogTrigger render={<Button className="gap-2 bg-[#8a05be] hover:bg-[#8a05be]/90 text-white" />}>
          <Plus className="h-4 w-4" /> NUEVA META
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>NUEVA META</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCrearCajita} className="space-y-4">
            <div className="space-y-2">
              <Label>NOMBRE DE META</Label>
              <Input name="nombre" required placeholder="EJ: FONDO DE EMERGENCIA" />
            </div>
            <div className="space-y-2">
              <Label>META (OPCIONAL)</Label>
              <Input type="number" name="meta" step="0.01" placeholder="EJ: 50000" />
            </div>
            <Button type="submit" className="w-full bg-[#8a05be] hover:bg-[#8a05be]/90" disabled={loading}>
              {loading ? "CREANDO..." : "CREAR META"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
