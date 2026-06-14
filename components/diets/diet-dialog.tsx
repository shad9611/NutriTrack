"use client"

import { useState, useEffect } from "react"
import { useDiets } from "@/lib/diets-context"
import { usePatients } from "@/lib/patients-context"
import { useMealHistory } from "@/lib/meal-history-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash2, UserPlus, BookOpen } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

interface DietDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingDiet?: any
}

interface Meal {
  time: string
  name: string
  foods: string
  calories: string
  notes: string
}

export function DietDialog({ open, onOpenChange, editingDiet }: DietDialogProps) {
  const { addDiet, updateDiet } = useDiets()
  const { patients } = usePatients()
  const { getMealsByPatient } = useMealHistory()
  const router = useRouter()
  const { toast } = useToast()

  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    name: "",
    patientId: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    calories: "",
    objective: "",
    notes: "",
    status: "active" as "active" | "completed",
  })

  const [meals, setMeals] = useState<Meal[]>([
    { time: "08:00", name: "Desayuno", foods: "", calories: "", notes: "" },
    { time: "11:00", name: "Colación Matutina", foods: "", calories: "", notes: "" },
    { time: "13:00", name: "Almuerzo", foods: "", calories: "", notes: "" },
    { time: "17:00", name: "Colación Vespertina", foods: "", calories: "", notes: "" },
    { time: "20:00", name: "Cena", foods: "", calories: "", notes: "" },
  ])

  const [selectingMealFor, setSelectingMealFor] = useState<number | null>(null)

  const mealPresets = [
    { time: "08:00", name: "Desayuno" },
    { time: "11:00", name: "Colación Matutina" },
    { time: "13:00", name: "Almuerzo" },
    { time: "17:00", name: "Colación Vespertina" },
    { time: "20:00", name: "Cena" },
  ]

  useEffect(() => {
    if (editingDiet && open) {
      setFormData({
        name: editingDiet.name,
        patientId: editingDiet.patientId,
        startDate: editingDiet.startDate,
        endDate: editingDiet.endDate || "",
        calories: editingDiet.calories,
        objective: editingDiet.objective || "",
        notes: editingDiet.notes || "",
        status: editingDiet.status,
      })
      setMeals(editingDiet.meals || [])
      setStep(1)
    }
  }, [editingDiet, open])

  const handleAddMeal = () => {
    setMeals([...meals, { time: "", name: "", foods: "", calories: "", notes: "" }])
  }

  const handleAddPresetMeal = (preset: { time: string; name: string }) => {
    setMeals([...meals, { time: preset.time, name: preset.name, foods: "", calories: "", notes: "" }])
  }

  const handleRemoveMeal = (index: number) => {
    setMeals(meals.filter((_, i) => i !== index))
  }

  const handleMealChange = (index: number, field: keyof Meal, value: string) => {
    const newMeals = [...meals]
    newMeals[index][field] = value
    setMeals(newMeals)
  }

  const handleLoadMealFromHistory = (index: number, mealId: string) => {
    const patientMeals = getMealsByPatient(formData.patientId)
    const selectedMeal = patientMeals.find((m) => m.id === mealId)
    if (selectedMeal) {
      const newMeals = [...meals]
      newMeals[index] = {
        time: selectedMeal.time,
        name: selectedMeal.name,
        foods: selectedMeal.foods,
        calories: selectedMeal.calories,
        notes: selectedMeal.notes,
      }
      setMeals(newMeals)
      setSelectingMealFor(null)
    }
  }

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "El nombre del plan es requerido",
        variant: "destructive",
      })
      return false
    }
    if (!formData.patientId) {
      toast({
        title: "Error",
        description: "Debe seleccionar un paciente",
        variant: "destructive",
      })
      return false
    }
    if (!formData.startDate) {
      toast({
        title: "Error",
        description: "La fecha de inicio es requerida",
        variant: "destructive",
      })
      return false
    }

    // Validate that at least one meal is properly filled
    const validMeals = meals.filter((meal) => meal.name.trim() && meal.foods.trim() && meal.calories.trim())
    if (validMeals.length === 0) {
      toast({
        title: "Error",
        description: "Debe agregar al menos una comida completa (nombre, alimentos y calorías)",
        variant: "destructive",
      })
      return false
    }

    return true
  }

  const handleSubmit = () => {
    if (!validateForm()) {
      return
    }

    const totalCalories = meals.reduce((sum, meal) => sum + (Number.parseInt(meal.calories) || 0), 0)

    if (editingDiet) {
      updateDiet(editingDiet.id, {
        ...formData,
        calories: totalCalories.toString(),
        meals,
      })
      toast({
        title: "Plan actualizado",
        description: "El plan alimenticio ha sido actualizado correctamente",
      })
    } else {
      addDiet({
        ...formData,
        calories: totalCalories.toString(),
        meals,
      })
      toast({
        title: "Plan creado",
        description: "El plan alimenticio ha sido creado correctamente",
      })
    }

    onOpenChange(false)
    resetForm()
  }

  const resetForm = () => {
    setStep(1)
    setFormData({
      name: "",
      patientId: "",
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      calories: "",
      objective: "",
      notes: "",
      status: "active",
    })
    setMeals([
      { time: "08:00", name: "Desayuno", foods: "", calories: "", notes: "" },
      { time: "11:00", name: "Colación Matutina", foods: "", calories: "", notes: "" },
      { time: "13:00", name: "Almuerzo", foods: "", calories: "", notes: "" },
      { time: "17:00", name: "Colación Vespertina", foods: "", calories: "", notes: "" },
      { time: "20:00", name: "Cena", foods: "", calories: "", notes: "" },
    ])
    setSelectingMealFor(null)
  }

  const handleAddNewPatient = () => {
    const formState = {
      step,
      formData,
      meals,
    }
    localStorage.setItem("diet-form-draft", JSON.stringify(formState))
    localStorage.setItem("return-to-diet-form", "true")
    router.push("/dashboard/patients?from=diet-form")
  }

  useEffect(() => {
    const shouldRestore = localStorage.getItem("return-to-diet-form")
    if (shouldRestore === "true" && open) {
      const savedState = localStorage.getItem("diet-form-draft")
      if (savedState) {
        const { step: savedStep, formData: savedFormData, meals: savedMeals } = JSON.parse(savedState)
        setStep(savedStep)
        setFormData(savedFormData)
        setMeals(savedMeals)
        localStorage.removeItem("diet-form-draft")
        localStorage.removeItem("return-to-diet-form")
      }
    }
  }, [open])

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  const availableMeals = formData.patientId ? getMealsByPatient(formData.patientId) : []

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingDiet ? "Editar Plan Alimenticio" : "Crear Plan Alimenticio"}</DialogTitle>
          <DialogDescription>Diseña un plan nutricional personalizado</DialogDescription>
        </DialogHeader>

        <Tabs value={`step${step}`} onValueChange={(v) => setStep(Number.parseInt(v.replace("step", "")))}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="step1">Información General</TabsTrigger>
            <TabsTrigger value="step2">Comidas</TabsTrigger>
          </TabsList>

          <TabsContent value="step1" className="space-y-4 mt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Plan *</Label>
                <Input
                  id="name"
                  placeholder="Ej: Plan de pérdida de peso"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="patientId">Paciente *</Label>
                <div className="flex gap-2">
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
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleAddNewPatient}
                    title="Agregar nuevo paciente"
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="startDate">Fecha de Inicio *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">Fecha de Fin</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="objective">Objetivo del Plan</Label>
              <Input
                id="objective"
                placeholder="Ej: Pérdida de peso de 5kg en 2 meses"
                value={formData.objective}
                onChange={(e) => setFormData({ ...formData, objective: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notas Adicionales</Label>
              <Textarea
                id="notes"
                placeholder="Restricciones, recomendaciones, etc."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex justify-end">
              <Button onClick={() => setStep(2)}>Siguiente: Comidas</Button>
            </div>
          </TabsContent>

          <TabsContent value="step2" className="space-y-4 mt-4">
            <div className="space-y-4">
              {meals.map((meal, index) => (
                <Card key={index}>
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <CardTitle className="text-base">Comida {index + 1}</CardTitle>
                    <div className="flex gap-2">
                      {formData.patientId && availableMeals.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectingMealFor(selectingMealFor === index ? null : index)}
                          title="Cargar desde historial"
                        >
                          <BookOpen className="h-4 w-4" />
                        </Button>
                      )}
                      {meals.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => handleRemoveMeal(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectingMealFor === index && (
                      <div className="p-3 border rounded-lg bg-accent/50 space-y-2">
                        <Label>Seleccionar comida del historial:</Label>
                        <Select onValueChange={(value) => handleLoadMealFromHistory(index, value)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Elegir comida guardada" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableMeals.map((meal) => (
                              <SelectItem key={meal.id} value={meal.id}>
                                {meal.name} - {meal.time} ({meal.calories} kcal)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label>Hora</Label>
                        <Input
                          type="time"
                          value={meal.time}
                          onChange={(e) => handleMealChange(index, "time", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Nombre</Label>
                        <Input
                          placeholder="Ej: Desayuno"
                          value={meal.name}
                          onChange={(e) => handleMealChange(index, "name", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Calorías (kcal)</Label>
                        <Input
                          type="number"
                          placeholder="500"
                          value={meal.calories}
                          onChange={(e) => handleMealChange(index, "calories", e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Alimentos</Label>
                      <Textarea
                        placeholder="Ej: 2 huevos revueltos, 1 taza de avena, 1 manzana"
                        value={meal.foods}
                        onChange={(e) => handleMealChange(index, "foods", e.target.value)}
                        rows={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Notas</Label>
                      <Input
                        placeholder="Instrucciones especiales"
                        value={meal.notes}
                        onChange={(e) => handleMealChange(index, "notes", e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Agregar comida rápida</Label>
                <div className="flex flex-wrap gap-2">
                  {mealPresets.map((preset) => (
                    <Button
                      key={preset.name}
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddPresetMeal(preset)}
                      className="bg-transparent"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      {preset.name}
                    </Button>
                  ))}
                </div>
              </div>

              <Button variant="outline" onClick={handleAddMeal} className="w-full bg-transparent">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Comida Personalizada
              </Button>
            </div>

            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                Anterior
              </Button>
              <Button onClick={handleSubmit}>{editingDiet ? "Actualizar Plan" : "Crear Plan"}</Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
