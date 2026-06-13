'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProgressDialog } from '@/components/reports/progress-dialog'
import { useProgress } from '@/lib/progress-context'
import { Plus, TrendingUp, Calendar } from 'lucide-react'

interface PatientTabsProps {
  patient: any
}

export function PatientTabs({ patient }: PatientTabsProps) {
  const [isProgressDialogOpen, setIsProgressDialogOpen] = useState(false)
  const { getPatientProgress } = useProgress()
  
  const progressData = getPatientProgress(patient.id)
  const recentProgress = progressData
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  return (
    <>
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Información General</TabsTrigger>
          <TabsTrigger value="progress">Progreso</TabsTrigger>
          <TabsTrigger value="diet">Plan Alimenticio</TabsTrigger>
          <TabsTrigger value="history">Historial</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Objetivo</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {patient.objective || 'No se ha establecido un objetivo'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historial Médico</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {patient.medicalHistory || 'Sin historial médico registrado'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Alergias Alimentarias</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {patient.allergies || 'Sin alergias registradas'}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <CardTitle>Registros de Progreso</CardTitle>
                <Button onClick={() => setIsProgressDialogOpen(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Registro
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentProgress.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No hay registros de progreso aún
                </p>
              ) : (
                <div className="space-y-4">
                  {recentProgress.map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-border p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {new Date(entry.date).toLocaleDateString('es-ES', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </span>
                        </div>
                      </div>
                      
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {entry.weight && (
                          <div>
                            <p className="text-sm text-muted-foreground">Peso</p>
                            <p className="font-semibold">{entry.weight} kg</p>
                          </div>
                        )}
                        {entry.caloriesConsumed && (
                          <div>
                            <p className="text-sm text-muted-foreground">Calorías</p>
                            <p className="font-semibold">{entry.caloriesConsumed} kcal</p>
                          </div>
                        )}
                        {entry.satisfactionLevel && (
                          <div>
                            <p className="text-sm text-muted-foreground">Satisfacción</p>
                            <p className="font-semibold">{entry.satisfactionLevel}/10</p>
                          </div>
                        )}
                        {patient.height && entry.weight && (
                          <div>
                            <p className="text-sm text-muted-foreground">IMC</p>
                            <p className="font-semibold">
                              {(parseFloat(entry.weight) / Math.pow(parseFloat(patient.height) / 100, 2)).toFixed(1)}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      {entry.notes && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <p className="text-sm text-muted-foreground">{entry.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="diet">
          <Card>
            <CardHeader>
              <CardTitle>Plan Alimenticio Actual</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                No hay un plan alimenticio asignado
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Consultas</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                No hay consultas registradas aún
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ProgressDialog 
        open={isProgressDialogOpen} 
        onOpenChange={setIsProgressDialogOpen}
        patientId={patient.id}
      />
    </>
  )
}
