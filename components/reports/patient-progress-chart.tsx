"use client"

import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useProgress } from "@/lib/progress-context"
import { usePatients } from "@/lib/patients-context"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useEffect, useState, useMemo } from "react"

export function PatientProgressChart() {
  const { progress } = useProgress()
  const { patients } = usePatients()

  // Get unique patient IDs with progress
  const patientsWithProgress = useMemo(() => {
    const patientIds = new Set(progress.map((p) => p.patientId))
    return patients.filter((p) => patientIds.has(p.id))
  }, [progress, patients])

  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patientsWithProgress.length > 0 ? String(patientsWithProgress[0].id) : "",
  )

  useEffect(() => {
    if (!selectedPatientId && patientsWithProgress.length > 0) {
      setSelectedPatientId(String(patientsWithProgress[0].id))
    }
  }, [patientsWithProgress, selectedPatientId])

  const chartData = useMemo(() => {
    if (!selectedPatientId) return []

    const patient = patients.find((p) => String(p.id) === selectedPatientId)
    if (!patient) return []

    return progress
      .filter((p) => String(p.patientId) === selectedPatientId)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((p) => {
        // Calculate BMI
        const heightInMeters = Number(patient.height) / 100
        const bmi = p.weight / (heightInMeters * heightInMeters)

        return {
          date: new Date(p.date).toLocaleDateString(),
          bmi: Number.parseFloat(bmi.toFixed(1)),
          satisfaccion: p.satisfaction,
          peso: p.weight,
        }
      })
  }, [selectedPatientId, progress, patients])

  if (patientsWithProgress.length === 0) {
    return (
      <div className="flex h-[350px] items-center justify-center text-muted-foreground">
        No hay datos de progreso registrados
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
        <SelectTrigger className="w-[280px]">
          <SelectValue placeholder="Selecciona un paciente" />
        </SelectTrigger>
        <SelectContent>
          {patientsWithProgress.map((patient) => (
            <SelectItem key={patient.id} value={String(patient.id)}>
              {patient.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {chartData.length === 0 ? (
        <div className="flex h-[350px] items-center justify-center text-muted-foreground">
          No hay datos para este paciente
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip />
            <Legend />
            <Bar yAxisId="left" dataKey="bmi" fill="hsl(var(--chart-1))" name="IMC" />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="satisfaccion"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              name="Satisfacción"
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
