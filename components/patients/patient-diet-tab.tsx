"use client"

import { useState } from "react"
import Link from "next/link"
import { useDiets } from "@/lib/diets-context"
import type { Diet } from "@/lib/diets-context"
import type { Patient } from "@/lib/patients-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DietDialog } from "@/components/diets/diet-dialog"
import { useToast } from "@/hooks/use-toast"
import { Plus, Calendar, Edit, Trash2, FileText } from "lucide-react"

interface PatientDietTabProps {
  patient: Patient
}

export function PatientDietTab({ patient }: PatientDietTabProps) {
  const {
    getDietsByPatient,
    getCatalogDiets,
    assignDietToPatient,
    deleteDiet,
    loading,
    error,
  } = useDiets()
  const { toast } = useToast()

  const [assignOpen, setAssignOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [editingDiet, setEditingDiet] = useState<Diet | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const patientDiets = getDietsByPatient(patient.id)
  const catalogDiets = getCatalogDiets()

  const handleAssign = async () => {
    if (!selectedTemplate) {
      toast({
        title: "Error",
        description: "Selecciona un plan del catálogo",
        variant: "destructive",
      })
      return
    }
    try {
      const assignedDiet = await assignDietToPatient(
        selectedTemplate,
        patient.id,
      )
      if (!assignedDiet) {
        toast({
          title: "Error",
          description: "No se encontró el plan del catálogo seleccionado",
          variant: "destructive",
        })
        return
      }
      toast({
        title: "Plan asignado",
        description: "El plan del catálogo se asignó al paciente. Puedes editarlo sin afectar el original.",
      })
      setSelectedTemplate("")
      setAssignOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "No fue posible asignar el plan",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (diet: Diet) => {
    setEditingDiet(diet)
    setEditOpen(true)
  }

  const handleEditClose = (open: boolean) => {
    setEditOpen(open)
    if (!open) setEditingDiet(null)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteDiet(id)
      toast({
        title: "Plan eliminado",
        description: "El plan del paciente ha sido eliminado",
      })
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

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle>Planes Alimenticios Asignados</CardTitle>
            <Button onClick={() => setAssignOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Asignar del Catálogo
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {error}
            </p>
          )}
          {loading ? (
            <p role="status" className="py-8 text-center text-muted-foreground">
              Cargando planes alimenticios...
            </p>
          ) : patientDiets.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No hay un plan alimenticio asignado</p>
          ) : (
            <div className="space-y-3">
              {patientDiets.map((diet) => (
                <div key={diet.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{diet.name}</span>
                        <Badge variant={diet.status === "active" ? "default" : "secondary"}>
                          {diet.status === "active" ? "Activo" : "Completado"}
                        </Badge>
                        {diet.templateId && (
                          <Badge variant="outline" className="text-xs">
                            Desde catálogo
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(diet.startDate).toLocaleDateString("es-ES")}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs">
                          {diet.calories} kcal
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {diet.meals.length} comidas
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Ver detalle">
                        <Link href={`/dashboard/diets/${diet.id}`}>
                          <FileText className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(diet)}
                        title="Editar plan del paciente"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(diet.id)}
                        title="Eliminar plan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Plan del Catálogo</DialogTitle>
            <DialogDescription>
              Se creará una copia del plan ligada a {patient.name}. Podrás editarla sin modificar el plan original del
              catálogo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Plan del catálogo</Label>
            {catalogDiets.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay planes en el catálogo. Crea un plan sin asignar paciente para usarlo como plantilla.
              </p>
            ) : (
              <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar plan" />
                </SelectTrigger>
                <SelectContent>
                  {catalogDiets.map((diet) => (
                    <SelectItem key={diet.id} value={diet.id}>
                      {diet.name} ({diet.calories} kcal)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAssign} disabled={catalogDiets.length === 0}>
              Asignar Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DietDialog open={editOpen} onOpenChange={handleEditClose} editingDiet={editingDiet} />
    </>
  )
}
