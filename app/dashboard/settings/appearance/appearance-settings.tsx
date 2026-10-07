"use client";

import { SystemColors } from "./system-colors/system-colors";
import { ThemeSelector } from "./theme/theme-selector";

export function AppearanceSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Apariencia</h2>

        <p className="text-muted-foreground">
          Personaliza la apariencia de NutriTrack.
        </p>
      </div>

      <ThemeSelector />

      <SystemColors />
    </div>
  );
}