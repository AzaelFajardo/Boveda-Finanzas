export const dynamic = "force-dynamic"

import React from "react"
import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { getDefaultAccount } from "@/actions/settings"
import { getCuentas } from "@/actions/cuentas"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const userName = "Azael Fajardo"
  const [defaultAccountRes, cuentasReq] = await Promise.all([
    getDefaultAccount(),
    getCuentas(),
  ]);

  const initialDefaultAccountId = defaultAccountRes.success ? defaultAccountRes.cuentaDefaultId : null;
  const cuentas = cuentasReq.success ? cuentasReq.data : [];

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background text-foreground">
      {/* Sidebar - Menu lateral */}
      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden bg-background md:border-l border-border">
        {/* Header Superior */}
        <Header userName={userName} initialDefaultAccountId={initialDefaultAccountId || null} cuentas={cuentas as any[]} />

        {/* Contenido Principal */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
