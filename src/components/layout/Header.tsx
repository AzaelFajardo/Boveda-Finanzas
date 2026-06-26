"use client"

import { Button } from "@/components/ui/button"
import { Search, User, Menu, X, DollarSign, Eye, EyeOff } from "lucide-react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems } from "./Sidebar"
import { cn } from "@/lib/utils"
import { SettingsDialog } from "@/components/settings/SettingsDialog"

interface HeaderProps {
  userName?: string;
  initialDefaultAccountId: string | null;
  cuentas: any[];
}

export function Header({ userName, initialDefaultAccountId, cuentas }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = usePathname()
  const [isPrivacyMode, setIsPrivacyMode] = useState(false)

  useEffect(() => {
    // Load from localStorage on mount
    const saved = localStorage.getItem('privacyMode') === 'true';
    setIsPrivacyMode(saved);
    if (saved) {
      document.body.classList.add('privacy-mode');
    }
  }, []);

  const togglePrivacy = () => {
    const newState = !isPrivacyMode;
    setIsPrivacyMode(newState);
    localStorage.setItem('privacyMode', String(newState));
    if (newState) {
      document.body.classList.add('privacy-mode');
    } else {
      document.body.classList.remove('privacy-mode');
    }
  };

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:px-6 relative z-50">
      <div className="flex items-center gap-2 md:hidden">
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
        <div className="flex items-center gap-2.5 font-serif font-bold text-foreground ml-2 tracking-widest text-lg">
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

      <div className="hidden md:flex w-full max-w-sm items-center gap-2 rounded-md border border-border bg-muted px-3 py-1.5 focus-within:border-ring">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input 
          type="text" 
          placeholder="Buscar..." 
          className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none flex-1"
        />
      </div>

      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={togglePrivacy} 
          className="text-muted-foreground hover:text-foreground"
          title={isPrivacyMode ? "Mostrar valores" : "Ocultar valores"}
        >
          {isPrivacyMode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </Button>
        <SettingsDialog initialDefaultAccountId={initialDefaultAccountId} cuentas={cuentas} />
        <div className="hidden md:flex items-center gap-3 pl-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-muted-foreground hidden md:block uppercase tracking-wider">
              <span className="font-bold text-foreground">BIENVENIDO</span>
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-14 z-50 bg-background md:hidden flex flex-col p-4 overflow-y-auto">
          {/* Welcome Message Mobile */}
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-foreground uppercase tracking-widest">BIENVENIDO</span>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-4 rounded-md border border-border bg-muted px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar..." 
              className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none flex-1"
            />
          </div>
          <nav className="grid gap-2">
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href || (pathname?.startsWith(`${item.href}/`) && item.href !== "/dashboard")
              
              return (
                <Link
                  key={index}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-accent text-primary" 
                      : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
                  )}
                >
                  <Icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>
      )}
    </header>
  )
}
