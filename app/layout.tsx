import { AuthProvider } from "@/lib/auth-context";
import { DietsProvider } from "@/lib/diets-context";
import { MealHistoryProvider } from "@/lib/meal-history-context";
import { PatientsProvider } from "@/lib/patients-context";
import { ProgressProvider } from "@/lib/progress-context";
import { ThemeProvider } from "@/lib/theme-context";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type React from "react";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "NutriTrack - Sistema de Seguimiento Nutricional",
  description:
    "Plataforma profesional para nutricionistas para gestionar pacientes y planes alimenticios",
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              const root = document.documentElement;
              const theme = localStorage.getItem("theme");
              const themeColor = localStorage.getItem("theme-color");
              const validColors = ["pink", "green", "blue", "purple", "orange"];

              root.classList.toggle("dark", theme === "dark");
              root.dataset.theme = validColors.includes(themeColor) ? themeColor : "green";
            })();`,
          }}
        />
      </head>
      <body>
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
  );
}
