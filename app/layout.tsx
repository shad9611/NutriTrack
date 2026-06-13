import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { AuthProvider } from "@/lib/auth-context"
import { PatientsProvider } from "@/lib/patients-context"
import { DietsProvider } from "@/lib/diets-context"
import { ProgressProvider } from "@/lib/progress-context"
import { MealHistoryProvider } from "@/lib/meal-history-context"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "NutriTrack - Sistema de Seguimiento Nutricional",
  description: "Plataforma profesional para nutricionistas para gestionar pacientes y planes alimenticios",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className={`font-sans antialiased`}>
        <ThemeProvider>
          <AuthProvider>
            <PatientsProvider>
              <DietsProvider>
                <ProgressProvider>
                  <MealHistoryProvider>{children}</MealHistoryProvider>
                </ProgressProvider>
              </DietsProvider>
            </PatientsProvider>
          </AuthProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
