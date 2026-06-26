"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  Tags, 
  Wallet, 
  PiggyBank, 
  CreditCard, 
  Users, 
  PieChart, 
  BarChart3,
  FileText,
  DollarSign
} from "lucide-react"

export const navItems = [
  { name: "DASHBOARD", href: "/dashboard", icon: LayoutDashboard },
  { name: "MOVIMIENTOS", href: "/dashboard/movimientos", icon: ArrowRightLeft },
  { name: "CATEGORIAS", href: "/dashboard/categorias", icon: Tags },
  { name: "CUENTAS", href: "/dashboard/cuentas", icon: Wallet },
  { name: "AHORROS", href: "/dashboard/cajitas", icon: PiggyBank },
  { name: "TARJETAS", href: "/dashboard/tarjetas", icon: CreditCard },
  { name: "PRESTAMOS", href: "/dashboard/prestamos", icon: Users },
  { name: "PRESUPUESTOS", href: "/dashboard/presupuestos", icon: PieChart },
  { name: "ESTADISTICAS", href: "/dashboard/estadisticas", icon: BarChart3 },
  { name: "REPORTES", href: "/dashboard/reportes", icon: FileText },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="hidden md:flex h-screen w-64 flex-col border-r border-border bg-card">
      <div className="flex h-14 items-center border-b border-border px-4">
        <div className="flex items-center gap-2.5 font-serif font-bold text-foreground tracking-widest text-lg">
          <div className="relative flex items-center justify-center w-6 h-6 rounded-md border border-primary/40 bg-gradient-to-br from-primary/10 to-primary/5 shadow-sm">
            <svg className="h-3.5 w-3.5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="10" y1="1" x2="10" y2="23"></line>
              <line x1="14" y1="1" x2="14" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
          <span>BOVEDA</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="grid gap-1 px-2">
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`) && item.href !== "/dashboard"
            
            return (
              <Link
                key={index}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-accent text-primary" 
                    : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
