"use client";

import { Check, Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/theme-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ThemeSelector() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tema</CardTitle>

        <p className="text-sm text-muted-foreground">
          Selecciona cómo quieres visualizar la aplicación.
        </p>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              if (theme === "dark") {
                toggleTheme();
              }
            }}
            className={`group relative rounded-xl border-2 p-4 text-left transition-all ${
              theme === "light"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            {theme === "light" && (
              <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-4" />
              </span>
            )}

            <div className="mb-4 flex h-28 items-center justify-center rounded-lg border bg-[#f8fafc]">
              <Sun className="size-10 text-primary" />
            </div>

            <div className="flex items-center gap-2">
              <Sun className="size-4" />
              <span className="font-medium">Claro</span>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Usa el tema claro de NutriTrack.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              if (theme === "light") {
                toggleTheme();
              }
            }}
            className={`group relative rounded-xl border-2 p-4 text-left transition-all ${
              theme === "dark"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            {theme === "dark" && (
              <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-4" />
              </span>
            )}

            <div className="mb-4 flex h-28 items-center justify-center rounded-lg border bg-[#142448]">
              <Moon className="size-10 text-primary" />
            </div>

            <div className="flex items-center gap-2">
              <Moon className="size-4" />
              <span className="font-medium">Oscuro</span>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Usa el tema oscuro de NutriTrack.
            </p>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}