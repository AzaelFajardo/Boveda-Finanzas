"use client";

import { useState } from "react";
import { generarReporteAnual, eliminarReporte } from "@/actions/reportes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Trash2, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const NOMBRES_MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

function ReporteDetalle({ reporte, onDelete }: { reporte: any, onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { datos } = reporte;
  const mesesIds = Object.keys(datos.meses).sort((a, b) => Number(a) - Number(b));

  return (
    <Card className="mb-4">
      <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <FileText className="h-6 w-6 text-primary" />
            <div>
              <CardTitle>Reporte Anual {reporte.anio}</CardTitle>
              <CardDescription>Generado el {new Date(reporte.createdAt).toLocaleDateString()}</CardDescription>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm text-muted-foreground">Ingresos: <span className="text-green-500 font-medium">${datos.totalIngresosAnual?.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span></p>
              <p className="text-sm text-muted-foreground">Egresos: <span className="text-red-500 font-medium">${datos.totalEgresosAnual?.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span></p>
            </div>
            {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); onDelete(reporte.id); }}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {expanded && (
        <CardContent className="pt-0">
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-8 border-t pt-4">
            {/* Porcentajes Anuales */}
            <div>
              <h4 className="font-semibold mb-3">DISTRIBUCION {reporte.anio}</h4>
              {Object.keys(datos.porcentajesAnualesCategoria || {}).length > 0 ? (
                <div className="space-y-2">
                  {Object.entries(datos.porcentajesAnualesCategoria)
                    .sort((a: any, b: any) => b[1].monto - a[1].monto)
                    .map(([categoria, stats]: [string, any]) => (
                      <div key={categoria} className="flex justify-between items-center text-sm border-b pb-1">
                        <span>{categoria}</span>
                        <div className="text-right">
                          <span className="font-medium mr-2">${Number(stats.monto).toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
                          <span className="text-muted-foreground">({stats.porcentaje}%)</span>
                        </div>
                      </div>
                    ))
                  }
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No hubo egresos este año.</p>
              )}
            </div>
            
            {/* Resumen Anual Total */}
            <div>
              <h4 className="font-semibold mb-3">RESUMEN</h4>
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg flex justify-between items-center">
                  <span className="text-muted-foreground">Total Ingresos</span>
                  <span className="text-lg font-bold text-green-500">${datos.totalIngresosAnual?.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="p-4 bg-muted rounded-lg flex justify-between items-center">
                  <span className="text-muted-foreground">Total Egresos</span>
                  <span className="text-lg font-bold text-red-500">${datos.totalEgresosAnual?.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="p-4 bg-primary/10 rounded-lg flex justify-between items-center border border-primary/20">
                  <span className="font-medium">Balance</span>
                  <span className={`text-lg font-bold ${datos.totalIngresosAnual - datos.totalEgresosAnual >= 0 ? "text-green-500" : "text-red-500"}`}>
                    ${(datos.totalIngresosAnual - datos.totalEgresosAnual).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Desglose Mensual */}
          <div className="mt-8">
            <h4 className="font-semibold mb-4 text-lg border-b pb-2">MENSUAL</h4>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {mesesIds.map((mesStr) => {
                const mes = Number(mesStr);
                const mesData = datos.meses[mesStr];
                if (mesData.ingresos === 0 && mesData.egresos === 0) return null;

                return (
                  <Card key={mes} className="shadow-sm border border-muted/50">
                    <CardHeader className="pb-2 bg-muted/20">
                      <CardTitle className="text-base">{NOMBRES_MESES[mes - 1]}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="flex justify-between mb-4 text-sm font-medium">
                        <span className="text-green-500">+$ {mesData.ingresos.toLocaleString("es-MX")}</span>
                        <span className="text-red-500">-$ {mesData.egresos.toLocaleString("es-MX")}</span>
                      </div>
                      
                      {Object.keys(mesData.categorias || {}).length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">EGRESOS</p>
                          <div className="space-y-1">
                            {Object.entries(mesData.categorias)
                              .sort((a: any, b: any) => b[1].monto - a[1].monto)
                              .map(([cat, stats]: [string, any]) => (
                                <div key={cat} className="flex justify-between text-xs">
                                  <span>{cat}</span>
                                  <div className="text-right">
                                    <span className="font-medium mr-1">${Number(stats.monto).toLocaleString("es-MX")}</span>
                                    <span className="text-muted-foreground opacity-80">({stats.porcentaje}%)</span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export function ReportesContainer({ reportesIniciales }: { reportesIniciales: any[] }) {
  const [anio, setAnio] = useState<string>(new Date().getFullYear().toString());
  const [eliminarMovimientos, setEliminarMovimientos] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerar = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const anioNum = parseInt(anio);
    if (!anioNum || anioNum < 2000 || anioNum > 2100) {
      toast.error("Año inválido");
      return;
    }

    if (eliminarMovimientos && !confirm(`¿Estás seguro de generar el reporte y ELIMINAR todos los movimientos del ${anioNum}? Esta acción es irreversible.`)) {
      return;
    }

    setIsGenerating(true);
    const res = await generarReporteAnual(anioNum, eliminarMovimientos);
    setIsGenerating(false);

    if (res.success) {
      toast.success(`Reporte de ${anioNum} generado correctamente.`);
    } else {
      toast.error((res as any).error || "Error al generar el reporte");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar este reporte?")) return;
    const res = await eliminarReporte(id);
    if (res.success) {
      toast.success("Reporte eliminado");
    } else {
      toast.error((res as any).error || "Error al eliminar el reporte");
    }
  };

  return (
    <div className="space-y-8">
      {/* Formulario de Generacion */}
      <Card className="border-primary/20">
        <CardHeader className="bg-primary/5 rounded-t-lg">
          <CardTitle>NUEVO REPORTE</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleGenerar} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="anio">Año</Label>
                <Input 
                  id="anio" 
                  type="number" 
                  value={anio} 
                  onChange={(e) => setAnio(e.target.value)}
                  min={2000}
                  max={2100}
                  required
                />
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <input 
                  type="checkbox" 
                  id="eliminarMovs" 
                  checked={eliminarMovimientos}
                  onChange={(e) => setEliminarMovimientos(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="eliminarMovs" className="font-normal cursor-pointer flex items-center">
                  Eliminar movimientos de ese año tras generar
                </Label>
              </div>
            </div>
            
            {eliminarMovimientos && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <p>
                  <strong>Advertencia:</strong> Los movimientos originales de {anio} serán eliminados de la base de datos para ahorrar espacio. 
                  Asegúrate de que no los necesitarás para auditorías detalladas. Los saldos de las cuentas <strong>no</strong> se verán afectados.
                </p>
              </div>
            )}

            <Button type="submit" disabled={isGenerating}>
              {isGenerating ? "Generando..." : "Generar Reporte"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Lista de Reportes */}
      <div>
        <h3 className="text-xl font-bold mb-4">GUARDADOS</h3>
        {reportesIniciales.length === 0 ? (
          <div className="text-center p-8 border rounded-lg border-dashed text-muted-foreground">
            <FileText className="mx-auto h-12 w-12 opacity-20 mb-3" />
            <p>No hay reportes anuales guardados todavía.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reportesIniciales.map((reporte) => (
              <ReporteDetalle key={reporte.id} reporte={reporte} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
