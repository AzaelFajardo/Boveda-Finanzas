"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Settings } from "lucide-react";
import DefaultAccountSelector from "@/components/settings/DefaultAccountSelector";

interface SettingsDialogProps {
  initialDefaultAccountId: string | null;
  cuentas: any[];
}

export function SettingsDialog({ initialDefaultAccountId, cuentas }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" className="rounded-full" />}>
        <Settings className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>CONFIGURACION</DialogTitle>
          <DialogDescription>
            Administra tus preferencias de cuenta y opciones de seguridad.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          <div className="space-y-4">
            <DefaultAccountSelector 
              initialDefaultAccountId={initialDefaultAccountId} 
              cuentas={cuentas} 
            />
          </div>
          
        </div>
      </DialogContent>
    </Dialog>
  );
}
