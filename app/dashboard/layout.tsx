import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { DietsProvider } from "@/lib/diets-context";
import { MealHistoryProvider } from "@/lib/meal-history-context";
import { PatientsProvider } from "@/lib/patients-context";
import { ProgressProvider } from "@/lib/progress-context";
import type React from "react";

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PatientsProvider>
      <DietsProvider>
        <ProgressProvider>
          <MealHistoryProvider>
            <DashboardLayout>{children}</DashboardLayout>
          </MealHistoryProvider>
        </ProgressProvider>
      </DietsProvider>
    </PatientsProvider>
  );
}