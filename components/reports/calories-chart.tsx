"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useProgress } from "@/lib/progress-context"
import { usePatients } from "@/lib/patients-context"

export function CaloriesChart() {
  const { progress } = useProgress()
  const { patients } = usePatients()

  // Get the last 7 records
  const recentProgress = [...progress]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 7)
    .reverse()

  const chartData = recentProgress.map((p) => {
    const patient = patients.find((pat) => pat.id === p.patientId)
    return {
      date: new Date(p.date).toLocaleDateString(),
      consumidas: p.calories || 0,
      objetivo: p.targetCalories || 2000,
      paciente: patient?.name || "Desconocido",
    }
  })

  if (chartData.length === 0) {
    return (
      <div className="flex h-[350px] items-center justify-center text-muted-foreground">
        No hay datos de calorías registrados
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="objetivo" fill="hsl(var(--chart-2))" name="Objetivo" />
        <Bar dataKey="consumidas" fill="hsl(var(--chart-1))" name="Consumidas" />
      </BarChart>
    </ResponsiveContainer>
  )
}
