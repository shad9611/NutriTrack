"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useProgress } from "@/lib/progress-context"
import { usePatients } from "@/lib/patients-context"

export function WeightTrendChart() {
  const { progress } = useProgress()
  const { patients } = usePatients()

  // Group progress by patient and create data series
  const patientData: Record<string, { date: string; weight: number }[]> = {}

  progress.forEach((p) => {
    if (!patientData[p.patientId]) {
      patientData[p.patientId] = []
    }
    patientData[p.patientId].push({
      date: new Date(p.date).toLocaleDateString(),
      weight: p.weight,
    })
  })

  // Sort by date for each patient
  Object.keys(patientData).forEach((patientId) => {
    patientData[patientId].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  })

  // Create unified dataset with all dates
  const allDates = new Set<string>()
  Object.values(patientData).forEach((data) => {
    data.forEach((d) => allDates.add(d.date))
  })

  const chartData = Array.from(allDates)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    .map((date) => {
      const dataPoint: Record<string, any> = { date }
      Object.keys(patientData).forEach((patientId) => {
        const patient = patients.find((p) => String(p.id) === patientId)
        const patientName = patient ? patient.name : patientId
        const record = patientData[patientId].find((d) => d.date === date)
        if (record) {
          dataPoint[patientName] = record.weight
        }
      })
      return dataPoint
    })

  const colors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"]

  if (chartData.length === 0) {
    return (
      <div className="flex h-[350px] items-center justify-center text-muted-foreground">
        No hay datos de peso registrados
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <Legend />
        {Object.keys(patientData).map((patientId, index) => {
          const patient = patients.find((p) => String(p.id) === patientId)
          const patientName = patient ? patient.name : patientId
          return (
            <Line
              key={patientId}
              type="monotone"
              dataKey={patientName}
              stroke={colors[index % colors.length]}
              strokeWidth={2}
            />
          )
        })}
      </LineChart>
    </ResponsiveContainer>
  )
}
