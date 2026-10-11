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
import { FieldError, errorFieldClass } from "@/components/ui/field-error"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

interface MealHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mealId?: string
}

export function MealHistoryDialog({ open, onOpenChange, mealId }: MealHistoryDialogProps) {
  const { addMealToHistory, updateMealHistory, mealHistory } = useMealHistory()
  const { patients } = usePatients()
  const { toast } = useToast()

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

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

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
    setErrors({})
  }

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.patientId) newErrors.patientId = "Paciente requerido"
    if (!formData.name.trim()) newErrors.name = "Nombre de la comida requerido"
    if (!formData.time) newErrors.time = "Hora requerida"
    if (!formData.calories.trim()) newErrors.calories = "Calorías requeridas"
    if (!formData.foods.trim()) newErrors.foods = "Alimentos requeridos"
    if (isEditing) {
      if (!changeData.reason) newErrors.reason = "Motivo del cambio requerido"
      if (!changeData.description.trim()) newErrors.description = "Descripción del cambio requerida"
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const patient = patients.find((p) => String(p.id) === formData.patientId)
    if (!patient) {
      toast({
        title: "Error",
        description: "No se encontró el paciente seleccionado",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      if (isEditing && mealId) {
        await updateMealHistory(
          mealId,
          {
            ...formData,
            patientName: patient.name,
          },
          changeData.reason,
          changeData.description,
        )
      } else {
        await addMealToHistory({
          ...formData,
          patientName: patient.name,
        })
      }
      toast({
        title: isEditing ? "Comida actualizada" : "Comida agregada",
        description: isEditing
          ? "El historial alimenticio se actualizó correctamente"
          : "La comida se agregó al historial",
      })
      onOpenChange(false)
      resetForm()
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "No fue posible guardar la comida",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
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
                <SelectTrigger id="patientId" aria-invalid={!!errors.patientId} className={cn(errors.patientId && errorFieldClass)}>
                  <SelectValue placeholder="Seleccionar paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={String(patient.id)}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.patientId} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Nombre de la Comida *</Label>
              <Input
                id="name"
                placeholder="Ej: Desayuno proteico"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                aria-invalid={!!errors.name}
                className={cn(errors.name && errorFieldClass)}
              />
              <FieldError message={errors.name} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Hora *</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                aria-invalid={!!errors.time}
                className={cn(errors.time && errorFieldClass)}
              />
              <FieldError message={errors.time} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="calories">Calorías (kcal) *</Label>
              <Input
                id="calories"
                type="number"
                placeholder="500"
                value={formData.calories}
                onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                aria-invalid={!!errors.calories}
                className={cn(errors.calories && errorFieldClass)}
              />
              <FieldError message={errors.calories} />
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
              aria-invalid={!!errors.foods}
              className={cn(errors.foods && errorFieldClass)}
            />
            <FieldError message={errors.foods} />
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
                    <SelectTrigger id="reason" aria-invalid={!!errors.reason} className={cn(errors.reason && errorFieldClass)}>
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
                  <FieldError message={errors.reason} />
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
                  aria-invalid={!!errors.description}
                  className={cn(errors.description && errorFieldClass)}
                />
                <FieldError message={errors.description} />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Guardando..." : isEditing ? "Guardar Cambios" : "Agregar al Historial"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
