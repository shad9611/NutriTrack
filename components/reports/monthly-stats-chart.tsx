"use client";

import { usePatients } from "@/lib/patients-context";
import { useProgress } from "@/lib/progress-context";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function MonthlyStatsChart() {
  const { patients } = usePatients();
  const { progress } = useProgress();

  const chartData = useMemo(() => {
    // Get last 6 months
    const months: Record<string, { nuevos: number; activos: Set<string> }> = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = date.toLocaleDateString("es-ES", {
        month: "short",
        year: "numeric",
      });
      months[monthKey] = { nuevos: 0, activos: new Set() };
    }

    // Count new patients per month
    patients.forEach((patient) => {
      const createdDate = new Date(patient.createdAt);
      const monthKey = createdDate.toLocaleDateString("es-ES", {
        month: "short",
        year: "numeric",
      });
      if (months[monthKey]) {
        months[monthKey].nuevos++;
      }
    });

    // Count active patients per month (patients with progress records)
    progress.forEach((p) => {
      const date = new Date(p.date);
      const monthKey = date.toLocaleDateString("es-ES", {
        month: "short",
        year: "numeric",
      });
      if (months[monthKey]) {
        months[monthKey].activos.add(String(p.patientId))
      }
    });

    return Object.entries(months).map(([mes, data]) => ({
      mes,
      nuevos: data.nuevos,
      activos: data.activos.size,
    }));
  }, [patients, progress]);

  const chart1 =
    typeof window !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--chart-1")
      : "";

  const chart2 =
    typeof window !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--chart-2")
      : "";

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="mes" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="nuevos" fill={chart1} />
        <Bar dataKey="activos" fill={chart2} />
      </BarChart>
    </ResponsiveContainer>
  );
}
