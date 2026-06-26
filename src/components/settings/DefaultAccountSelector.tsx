"use client";

import { useState } from "react";
import { setDefaultAccount } from "@/actions/settings";
import { Cuenta } from "@prisma/client";

export default function DefaultAccountSelector({ 
  cuentas, 
  initialDefaultAccountId 
}: { 
  cuentas: { id: string, nombre: string, saldo_actual: number, color?: string | null }[], 
  initialDefaultAccountId: string | null 
}) {
  const [selectedId, setSelectedId] = useState<string>(initialDefaultAccountId || "");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);

  const handleSave = async () => {
    setIsLoading(true);
    setMessage(null);
    try {
      const result = await setDefaultAccount(selectedId || null);
      if (result.success) {
        setMessage({ type: "success", text: "Cuenta por defecto actualizada." });
      } else {
        setMessage({ type: "error", text: result.error || "Error al actualizar." });
      }
    } catch (e) {
      setMessage({ type: "error", text: "Error inesperado." });
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  return (
    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
      <h3 className="text-lg font-semibold text-card-foreground mb-4">DEFECTO</h3>
      
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full sm:flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isLoading}
        >
          <option value="">Ninguna (selección manual)</option>
          {cuentas.map((cuenta) => (
            <option key={cuenta.id} value={cuenta.id}>
              {cuenta.nombre} (${cuenta.saldo_actual})
            </option>
          ))}
        </select>
        
        <button
          onClick={handleSave}
          disabled={isLoading || selectedId === initialDefaultAccountId && (initialDefaultAccountId !== null || selectedId !== "")}
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
        >
          {isLoading ? "Guardando..." : "Guardar"}
        </button>
      </div>
      
      {message && (
        <div className={`mt-4 p-3 rounded-md text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-destructive/10 text-destructive"}`}>
          {message.text}
        </div>
      )}
    </div>
  );
}
