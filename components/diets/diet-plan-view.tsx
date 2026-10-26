"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { usePatients } from "@/lib/patients-context"
import { useDiets } from "@/lib/diets-context"
import type { Diet } from "@/lib/diets-context"
import { useToast } from "@/hooks/use-toast"
import { generateDietPDF } from "@/lib/pdf-generator"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, User, Target, FileText, Download, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface DietPlanViewProps {
  diet: Diet
}

export function DietPlanView({ diet }: DietPlanViewProps) {
  const router = useRouter()
  const { patients } = usePatients()
  const { deleteDiet } = useDiets()
  const { toast } = useToast()
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const patient = patients.find((p) => String(p.id) === String(diet.patientId))

  const handleDelete = async () => {
    try {
      await deleteDiet(diet.id)
      router.push("/dashboard/diets")
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "No fue posible eliminar el plan",
        variant: "destructive",
      })
    }
  }

  const handleExportPDF = () => {
    if (!patient) {
      alert("No se pudo encontrar la información del paciente")
      return
    }

    setIsExporting(true)
    try {
      generateDietPDF(diet, patient)
    } catch (error) {
      console.error("Error al generar PDF:", error)
      alert("Error al generar el PDF. Por favor intenta nuevamente.")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard/diets")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver a Planes
          </Button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{diet.name}</h1>
                <Badge variant={diet.status === "active" ? "default" : "secondary"}>
                  {diet.status === "active"
                    ? "Activo"
                    : diet.status === "draft"
                      ? "Borrador"
                      : "Completado"}
                </Badge>
              </div>
              <p className="text-muted-foreground">Plan nutricional personalizado</p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExportPDF} disabled={isExporting || !patient}>
                <Download className="h-4 w-4 mr-2" />
                {isExporting ? "Generando..." : "Exportar PDF"}
              </Button>
              <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Eliminar
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                  <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Paciente</p>
                  <p className="font-semibold">{patient?.name || "Sin asignar"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                  <Calendar className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Inicio</p>
                  <p className="font-semibold">{new Date(diet.startDate).toLocaleDateString("es-ES")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                  <Target className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Calorías</p>
                  <p className="font-semibold">{diet.calories} kcal</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/30">
                  <FileText className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Comidas</p>
                  <p className="font-semibold">{diet.meals.length} al día</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {diet.objective && (
          <Card>
            <CardHeader>
              <CardTitle>Objetivo</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{diet.objective}</p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Plan de Comidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {diet.meals.map((meal, index) => (
                <div key={index} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{meal.name}</h3>
                      <p className="text-sm text-muted-foreground">{meal.time}</p>
                    </div>
                    <Badge variant="outline">{meal.calories} kcal</Badge>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-sm font-medium mb-1">Alimentos:</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{meal.foods}</p>
                    </div>

                    {meal.notes && (
                      <div>
                        <p className="text-sm font-medium mb-1">Notas:</p>
                        <p className="text-sm text-muted-foreground">{meal.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {diet.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notas Adicionales</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground whitespace-pre-wrap">{diet.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el plan alimenticio.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
