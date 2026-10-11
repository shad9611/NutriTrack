"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { usePatients } from "@/lib/patients-context"
import { useProgress } from "@/lib/progress-context"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar } from "@/components/ui/avatar"
import { Search, TrendingDown, TrendingUp, Minus } from "lucide-react"

export function PatientProgressList() {
  const router = useRouter()
  const { patients } = usePatients()
  const { progress, loading, error } = useProgress()
  const [searchTerm, setSearchTerm] = useState("")

  const patientsWithProgress = patients
    .map((patient) => {
      const records = progress.filter((r) => r.patientId === patient.id)
      const latestRecord = records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]

      let trend: "up" | "down" | "stable" = "stable"
      let weightChange = 0

      if (latestRecord && patient.weight) {
        weightChange = Number(latestRecord.weight) - Number.parseFloat(patient.weight)
        if (weightChange > 0.5) trend = "up"
        else if (weightChange < -0.5) trend = "down"
      }

      return {
        ...patient,
        recordsCount: records.length,
        latestRecord,
        trend,
        weightChange,
      }
    })
    .filter(
      (p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.email.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .sort((a, b) => b.recordsCount - a.recordsCount)

  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-4">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar pacientes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {loading ? (
            <p role="status" className="py-8 text-center text-muted-foreground">
              Cargando progreso...
            </p>
          ) : patientsWithProgress.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No hay registros de progreso aún</p>
            </div>
          ) : (
            <div className="space-y-3">
              {patientsWithProgress.map((patient) => (
                <div
                  key={patient.id}
                  className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-accent transition-colors cursor-pointer"
                  onClick={() => router.push(`/dashboard/patients/${patient.id}?tab=progress`)}
                >
                  <Avatar className="h-12 w-12">
                    <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold">
                      {patient.name.charAt(0).toUpperCase()}
                    </div>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold truncate">{patient.name}</p>
                      <Badge variant="outline" className="text-xs">
                        {patient.recordsCount} registros
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {patient.latestRecord
                        ? `Último registro: ${new Date(patient.latestRecord.date).toLocaleDateString("es-ES")}`
                        : "Sin registros"}
                    </p>
                  </div>

                  {patient.latestRecord && (
                    <div className="flex items-center gap-2">
                      {patient.trend === "down" && (
                        <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                          <TrendingDown className="h-5 w-5" />
                          <span className="font-semibold">{Math.abs(patient.weightChange).toFixed(1)} kg</span>
                        </div>
                      )}
                      {patient.trend === "up" && (
                        <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                          <TrendingUp className="h-5 w-5" />
                          <span className="font-semibold">+{patient.weightChange.toFixed(1)} kg</span>
                        </div>
                      )}
                      {patient.trend === "stable" && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Minus className="h-5 w-5" />
                          <span className="font-semibold">Estable</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
