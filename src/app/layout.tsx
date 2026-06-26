// src/app/layout.tsx
// FUNCIONALIDAD ESPERADA:
// Este es el layout principal (RootLayout) de toda la aplicacion.
// Aqui se configuraran los proveedores globales (por ejemplo, ThemeProvider para modo oscuro, 
// AuthProvider para el contexto de autenticacion), y se definira el HTML base, body, 
// metadatos SEO y tipografias (como Inter).
// Envolvemos toda la aplicacion aqui.

import type { Metadata } from "next";
import { Cinzel, Montserrat } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "sonner";

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BOVEDA $ - Sistema Integral de Finanzas Personales",
  description: "Administración completa de finanzas personales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={cn("dark font-sans", montserrat.variable, cinzel.variable)}>
      <body className={montserrat.className}>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}

