"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2, ArrowRightLeft } from "lucide-react";
import { updateCuenta, deleteCuenta } from "@/actions/cuentas";
import { createMovimiento } from "@/actions/movimientos";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CuentaActions({ cuenta, cuentas = [] }: { cuenta: any, cuentas?: any[] }) {
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [tipo, setTipo] = useState(cuenta.tipo || "banco");

  // Transfer state
  const [transferOpen, setTransferOpen] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState("");
  const [cuentaDestino, setCuentaDestino] = useState("");

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const color = formData.get("color") as string;
    const saldoInicial = parseFloat(formData.get("saldo") as string);

    if (!nombre || isNaN(saldoInicial)) {
      setError("El nombre es obligatorio y el saldo debe ser numérico.");
      setLoading(false);
      return;
    }

    const res = await updateCuenta(cuenta.id, { nombre, tipo, color, saldo_actual: saldoInicial });
    
    if (res.success) {
      setOpen(false);
    } else {
      setError((res as any).error || "Ocurrió un error al actualizar la cuenta");
    }
    setLoading(false);
  }

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError("");
    const res = await deleteCuenta(cuenta.id);
    if (res.success) {
      setDeleteOpen(false);
    } else {
      setDeleteError((res as any).error || "Ocurrió un error al eliminar");
    }
    setIsDeleting(false);
  }

  async function handleTransfer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsTransferring(true);
    setTransferError("");

    const formData = new FormData(e.currentTarget);
    const montoStr = formData.get("monto") as string;
    const monto = parseFloat(montoStr);
    const descripcion = formData.get("descripcion") as string;

    if (!cuentaDestino) {
      setTransferError("Por favor selecciona una cuenta destino.");
      setIsTransferring(false);
      return;
    }

    if (isNaN(monto) || monto <= 0) {
      setTransferError("El monto debe ser mayor a 0.");
      setIsTransferring(false);
      return;
    }

    if (monto > Number(cuenta.saldo_actual)) {
      setTransferError("El monto supera el saldo disponible de la cuenta origen.");
      setIsTransferring(false);
      return;
    }

    const res = await createMovimiento({
      tipo: "transferencia",
      monto,
      cuenta_origen: cuenta.id,
      cuenta_destino: cuentaDestino,
      descripcion: descripcion || "Transferencia entre cuentas",
      fecha: new Date(),
    });

    if (res.success) {
      setTransferOpen(false);
      setCuentaDestino("");
    } else {
      setTransferError((res as any).error || "Ocurrió un error al realizar la transferencia");
    }
    setIsTransferring(false);
  }

  return (
    <div className="flex items-center space-x-1">
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogTrigger render={
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-blue-500 h-8 w-8"
            title="TRANSFERIR"
            type="button"
          />
        }>
          <ArrowRightLeft className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>TRANSFERIR</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTransfer} className="space-y-4">
            {transferError && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{transferError}</p>}
            
            <div className="space-y-2">
              <Label htmlFor="cuenta_destino">CUENTA DESTINO</Label>
              <Select value={cuentaDestino} onValueChange={(v) => v && setCuentaDestino(v)} disabled={isTransferring}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA UNA CUENTA">
                    {(value: string) => {
                      if (!value) return "SELECCIONA UNA CUENTA";
                      const c = cuentas.find((c: any) => c.id === value);
                      return c ? `${c.nombre.toUpperCase()} (SALDO: $${Number(c.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })})` : "SELECCIONA UNA CUENTA";
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {cuentas.filter(c => c.id !== cuenta.id).map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre.toUpperCase()} (SALDO: ${Number(c.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="monto">MONTO TRANSFERIR ($)</Label>
              <Input name="monto" type="number" step="0.01" min="0.01" max={Number(cuenta.saldo_actual)} disabled={isTransferring} required />
              <p className="text-xs text-muted-foreground">SALDO DISPONIBLE: ${Number(cuenta.saldo_actual).toLocaleString("es-MX", { minimumFractionDigits: 2 })}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="descripcion">DESCRIPCION (OPCIONAL)</Label>
              <Input name="descripcion" placeholder="EJ. AHORRO QUINCENAL" disabled={isTransferring} />
            </div>

            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isTransferring}>
              {isTransferring ? "TRANSFIRIENDO..." : "TRANSFERIR"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-primary h-8 w-8"
            title="EDITAR CUENTA"
            type="button"
          />
        }>
          <Edit2 className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>EDITAR CUENTA</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            {error && <p className="text-sm text-destructive bg-destructive/20 p-2 rounded">{error}</p>}
            <div className="space-y-2">
              <Label htmlFor="nombre">NOMBRE DE CUENTA</Label>
              <Input name="nombre" defaultValue={cuenta.nombre} disabled={loading} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tipo">TIPO DE CUENTA</Label>
              <input type="hidden" name="tipo" value={tipo} />
              <Select value={tipo} onValueChange={(v) => v && setTipo(v)} disabled={loading} items={[{ value: "banco", label: "BANCO / DEBITO" }, { value: "ahorro", label: "AHORRO / INVERSION" }, { value: "efectivo", label: "EFECTIVO" }]}>
                <SelectTrigger>
                  <SelectValue placeholder="SELECCIONA EL TIPO">
                    {(value: string) => {
                      const map: Record<string, string> = { banco: "BANCO / DEBITO", ahorro: "AHORRO / INVERSION", efectivo: "EFECTIVO" };
                      return map[value] || "SELECCIONA EL TIPO";
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="banco" label="BANCO / DEBITO">BANCO / DEBITO</SelectItem>
                  <SelectItem value="ahorro" label="AHORRO / INVERSION">AHORRO / INVERSION</SelectItem>
                  <SelectItem value="efectivo" label="EFECTIVO">EFECTIVO</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="color">COLOR DE CUENTA</Label>
              <div className="flex items-center space-x-2">
                <Input name="color" type="color" defaultValue={cuenta.color || "#10b981"} className="w-12 h-10 p-1 cursor-pointer" disabled={loading} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="saldo">SALDO ACTUAL ($)</Label>
              <Input name="saldo" type="number" step="0.01" defaultValue={cuenta.saldo_actual} disabled={loading} required />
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
            title="ELIMINAR CUENTA"
            type="button"
          />
        }>
          <Trash2 className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ELIMINAR CUENTA</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground uppercase">
              ESTAS SEGURO? MOVIMIENTOS PASADOS SEGUIRAN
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
