"use client";

import { Check } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme, type ThemeColor } from "@/lib/theme-context";

const themeColors: {
  value: ThemeColor;
  name: string;
  className: string;
}[] = [
  {
    value: "pink",
    name: "Rosa",
    className: "bg-[#ef79a8]",
  },
  {
    value: "green",
    name: "Verde",
    className: "bg-[#4caf70]",
  },
  {
    value: "blue",
    name: "Azul",
    className: "bg-[#4f7cff]",
  },
  {
    value: "purple",
    name: "Morado",
    className: "bg-[#8b5cf6]",
  },
  {
    value: "orange",
    name: "Naranja",
    className: "bg-[#f59e0b]",
  },
];

export function SystemColors() {
  const { themeColor, setThemeColor } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Color del sistema</CardTitle>

        <p className="text-sm text-muted-foreground">
          Selecciona el color principal que utilizará NutriTrack.
        </p>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {themeColors.map((color) => {
            const selected = themeColor === color.value;

            return (
              <button
                key={color.value}
                type="button"
                onClick={() => setThemeColor(color.value)}
                className={`group relative flex flex-col items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                  selected
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div
                  className={`flex size-12 items-center justify-center rounded-full ${color.className}`}
                >
                  {selected && (
                    <Check className="size-6 text-white" />
                  )}
                </div>

                <span className="text-sm font-medium">
                  {color.name}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}