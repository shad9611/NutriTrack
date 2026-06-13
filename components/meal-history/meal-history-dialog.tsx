"use client"

import { useState, useEffect } from "react"
import { useMealHistory } from "@/lib/meal-history-context"
import { usePatients } from "@/lib/patients-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface MealHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mealId?: string
}

export function MealHistoryDialog({ open, onOpenChange, mealId }: MealHistoryDialogProps) {
  const { addMealToHistory, updateMealHistory, mealHistory } = useMealHistory()
  const { patients } = usePatients()

  const [formData, setFormData] = useState({
    patientId: "",
    name: "",
    time: "08:00",
    foods: "",
    calories: "",
    notes: "",
  })

  const [changeData, setChangeData] = useState({
    reason: "",
    description: "",
  })

  const isEditing = !!mealId

  useEffect(() => {
    if (isEditing && open) {
      const meal = mealHistory.find((m) => m.id === mealId)
      if (meal) {
        setFormData({
          patientId: meal.patientId,
          name: meal.name,
          time: meal.time,
          foods: meal.foods,
          calories: meal.calories,
          notes: meal.notes,
        })
      }
    } else if (!open) {
      resetForm()
    }
  }, [isEditing, mealId, open, mealHistory])

  const resetForm = () => {
    setFormData({
      patientId: "",
      name: "",
      time: "08:00",
      foods: "",
      calories: "",
      notes: "",
    })
    setChangeData({
      reason: "",
      description: "",
    })
  }

  const handleSubmit = () => {
    if (isEditing && mealId) {
      const patient = patients.find((p) => p.id === formData.patientId)
      updateMealHistory(
        mealId,
        {
          ...formData,
          patientName: patient?.name || "",
        },
        changeData.reason,
        changeData.description,
      )
    } else {
      const patient = patients.find((p) => p.id === formData.patientId)
      if (patient) {
        addMealToHistory({
          ...formData,
          patientName: patient.name,
        })
      }
    }
    onOpenChange(false)
    resetForm()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Comida" : "Agregar Comida al Historial"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Modifica los detalles de la comida y registra el motivo del cambio"
              : "Agrega una comida que podrás reutilizar en futuros planes"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="patientId">Paciente *</Label>
              <Select
                value={formData.patientId}
                onValueChange={(value) => setFormData({ ...formData, patientId: value })}
              >
                <SelectTrigger id="patientId">
                  <SelectValue placeholder="Seleccionar paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Nombre de la Comida *</Label>
              <Input
                id="name"
                placeholder="Ej: Desayuno proteico"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Hora *</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="calories">Calorías (kcal) *</Label>
              <Input
                id="calories"
                type="number"
                placeholder="500"
                value={formData.calories}
                onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="foods">Alimentos *</Label>
            <Textarea
              id="foods"
              placeholder="Describe los alimentos incluidos en esta comida"
              value={formData.foods}
              onChange={(e) => setFormData({ ...formData, foods: e.target.value })}
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas Adicionales</Label>
            <Textarea
              id="notes"
              placeholder="Instrucciones especiales, sustituciones, etc."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
            />
          </div>

          {isEditing && (
            <div className="border-t pt-4 space-y-4">
              <h3 className="font-medium">Registro de Cambio</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="reason">Motivo del Cambio *</Label>
                  <Select
                    value={changeData.reason}
                    onValueChange={(value) => setChangeData({ ...changeData, reason: value })}
                  >
                    <SelectTrigger id="reason">
                      <SelectValue placeholder="Seleccionar motivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Alergia">Alergia</SelectItem>
                      <SelectItem value="Embarazo">Embarazo</SelectItem>
                      <SelectItem value="Daño Renal">Daño Renal</SelectItem>
                      <SelectItem value="Diabetes">Diabetes</SelectItem>
                      <SelectItem value="Hipertensión">Hipertensión</SelectItem>
                      <SelectItem value="Preferencia del Paciente">Preferencia del Paciente</SelectItem>
                      <SelectItem value="Ajuste Nutricional">Ajuste Nutricional</SelectItem>
                      <SelectItem value="Otro">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción del Cambio *</Label>
                <Textarea
                  id="description"
                  placeholder="Explica brevemente el motivo y los cambios realizados"
                  value={changeData.description}
                  onChange={(e) => setChangeData({ ...changeData, description: e.target.value })}
                  rows={2}
                  required
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                !formData.patientId ||
                !formData.name ||
                !formData.time ||
                !formData.foods ||
                !formData.calories ||
                (isEditing && (!changeData.reason || !changeData.description))
              }
            >
              {isEditing ? "Guardar Cambios" : "Agregar al Historial"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
