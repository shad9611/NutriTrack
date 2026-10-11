"use client"

import { usePatients } from "@/lib/patients-context"
import { useProgress } from "@/lib/progress-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

export function ProgressOverview() {
  const { patients } = usePatients()
  const { progressRecords, error } = useProgress()

  // Calculate overview statistics
  const totalRecords = progressRecords.length
  const patientsWithProgress = new Set(progressRecords.map((r) => r.patientId)).size
  const avgWeightChange =
    progressRecords.length > 0
      ? (
          progressRecords.reduce((sum, r) => {
            const patient = patients.find((p) => p.id === r.patientId)
            if (patient && patient.weight && r.weight) {
              return sum + (r.weight - Number.parseFloat(patient.weight))
            }
            return sum
          }, 0) / patientsWithProgress
        ).toFixed(1)
      : 0

  // Prepare data for monthly records chart
  const monthlyData = progressRecords
    .reduce((acc: any[], record) => {
      const date = new Date(record.date)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      const monthName = date.toLocaleDateString("es-ES", { month: "short", year: "numeric" })

      const existing = acc.find((item) => item.month === monthKey)
      if (existing) {
        existing.count += 1
      } else {
        acc.push({ month: monthKey, name: monthName, count: 1 })
      }
      return acc
    }, [])
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-6)

  const stats = [
    { name: "Total Registros", value: totalRecords, color: "text-blue-600 dark:text-blue-400" },
    { name: "Pacientes con Progreso", value: patientsWithProgress, color: "text-green-600 dark:text-green-400" },
    { name: "Cambio Promedio", value: `${avgWeightChange} kg`, color: "text-purple-600 dark:text-purple-400" },
  ]

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.name}>
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
              <p className={`text-3xl font-bold mt-2 ${stat.color}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {monthlyData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Registros por Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
