"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WeightTrendChart } from "./weight-trend-chart"
import { CaloriesChart } from "./calories-chart"
import { PatientProgressChart } from "./patient-progress-chart"
import { MonthlyStatsChart } from "./monthly-stats-chart"
import { Activity, TrendingUp, Users, Target } from "lucide-react"
import { useProgress } from "@/lib/progress-context"
import { usePatients } from "@/lib/patients-context"

export function ReportsOverview() {
  const { progress, error } = useProgress()
  const { patients } = usePatients()

  // Calculate summary stats
  const totalRecords = progress.length
  const activePatients = new Set(progress.map((p) => p.patientId)).size
  const satisfactionRecords = progress.filter(
    (record) => record.satisfaction !== null,
  )
  const avgSatisfaction =
    satisfactionRecords.length > 0
      ? (
          satisfactionRecords.reduce(
            (sum, record) => sum + (record.satisfaction ?? 0),
            0,
          ) / satisfactionRecords.length
        ).toFixed(1)
      : "0"

  // Calculate weight loss trend
  const patientsWithProgress = new Set(progress.map((p) => p.patientId))
  let totalWeightChange = 0
  patientsWithProgress.forEach((patientId) => {
    const patientProgress = progress
      .filter((p) => p.patientId === patientId)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    if (patientProgress.length >= 2) {
      const firstWeight = patientProgress[0].weight
      const lastWeight = patientProgress[patientProgress.length - 1].weight
      totalWeightChange += firstWeight - lastWeight
    }
  })

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Registros</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords}</div>
            <p className="text-xs text-muted-foreground">Mediciones registradas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pacientes Activos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePatients}</div>
            <p className="text-xs text-muted-foreground">Con seguimiento</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pérdida Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalWeightChange.toFixed(1)} kg</div>
            <p className="text-xs text-muted-foreground">Todos los pacientes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Satisfacción Promedio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgSatisfaction}/10</div>
            <p className="text-xs text-muted-foreground">Nivel de adherencia</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="weight" className="space-y-4">
        <TabsList>
          <TabsTrigger value="weight">Peso</TabsTrigger>
          <TabsTrigger value="calories">Calorías</TabsTrigger>
          <TabsTrigger value="progress">Progreso Individual</TabsTrigger>
          <TabsTrigger value="monthly">Estadísticas Mensuales</TabsTrigger>
        </TabsList>

        <TabsContent value="weight" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Evolución de Peso</CardTitle>
              <CardDescription>Tendencia de peso de todos los pacientes</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <WeightTrendChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Calorías Consumidas</CardTitle>
              <CardDescription>Comparación con objetivo diario</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <CaloriesChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Progreso por Paciente</CardTitle>
              <CardDescription>IMC y nivel de satisfacción</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <PatientProgressChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Estadísticas Mensuales</CardTitle>
              <CardDescription>Pacientes nuevos y activos por mes</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <MonthlyStatsChart />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
