"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Flame,
  Leaf,
  Plus,
  Search,
  Utensils,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import type { Diet, DietMeal } from "@/lib/diets-context"
import { usePatients } from "@/lib/patients-context"
import type { PatientNutritionConfig } from "@/lib/patients-context"

interface DietDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingDiet?: Diet | null
}

interface MealDraft extends DietMeal {
  expanded: boolean
}

const MEAL_LIMIT = 6
const FOOD_GROUPS = ["Todos", "Frutas", "Cereales", "Proteínas", "Lípidos"]

const INITIAL_MEALS: MealDraft[] = [
  { time: "08:00", name: "Desayuno", foods: "", calories: "", notes: "", expanded: true },
  { time: "11:00", name: "Colación matutina", foods: "", calories: "", notes: "", expanded: true },
  { time: "13:00", name: "Comida", foods: "", calories: "", notes: "", expanded: true },
  { time: "17:00", name: "Colación vespertina", foods: "", calories: "", notes: "", expanded: true },
  { time: "20:00", name: "Cena", foods: "", calories: "", notes: "", expanded: true },
]

function makeMeal(name = ""): MealDraft {
  return { time: "", name, foods: "", calories: "", notes: "", expanded: true }
}

function getInitialMeals(meals: DietMeal[]): MealDraft[] {
  if (!meals.length) return INITIAL_MEALS.map((meal) => ({ ...meal }))
  return meals.map((meal) => ({ ...meal, expanded: true }))
}

export function DietDialog({ open, onOpenChange, editingDiet }: DietDialogProps) {
  const { patients, getNutritionConfig } = usePatients()
  const { toast } = useToast()
  const [step, setStep] = useState("general")
  const [formData, setFormData] = useState({
    name: "",
    patientId: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    calories: "",
    objective: "",
    notes: "",
  })
  const [meals, setMeals] = useState<MealDraft[]>(() => getInitialMeals([]))
  const [nutritionConfig, setNutritionConfig] = useState<PatientNutritionConfig | null>(null)
  const [configLoading, setConfigLoading] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)
  const [foodMealIndex, setFoodMealIndex] = useState<number | null>(null)
  const [foodSearch, setFoodSearch] = useState("")
  const [foodGroup, setFoodGroup] = useState("Todos")

  const patientName = patients.find(
    (patient) => String(patient.id) === formData.patientId,
  )?.name

  const macroTargets = useMemo(() => {
    const calories = Number(formData.calories)
    if (!Number.isFinite(calories) || calories <= 0 || !nutritionConfig) return null

    return [
      {
        label: "Proteínas",
        percentage: nutritionConfig.proteinPercentage,
        grams: (calories * nutritionConfig.proteinPercentage) / 400,
        color: "bg-violet-500",
      },
      {
        label: "Carbohidratos",
        percentage: nutritionConfig.carbohydratePercentage,
        grams: (calories * nutritionConfig.carbohydratePercentage) / 400,
        color: "bg-emerald-500",
      },
      {
        label: "Lípidos",
        percentage: nutritionConfig.fatPercentage,
        grams: (calories * nutritionConfig.fatPercentage) / 900,
        color: "bg-orange-500",
      },
    ]
  }, [formData.calories, nutritionConfig])

  useEffect(() => {
    if (!open) return
    setStep("general")
    setFormData({
      name: editingDiet?.name ?? "",
      patientId: editingDiet?.patientId ?? "",
      startDate: editingDiet?.startDate ?? new Date().toISOString().slice(0, 10),
      endDate: editingDiet?.endDate ?? "",
      calories: editingDiet?.calories ?? "",
      objective: editingDiet?.objective ?? "",
      notes: editingDiet?.notes ?? "",
    })
    setMeals(getInitialMeals(editingDiet?.meals ?? []))
    setNutritionConfig(null)
    setConfigError(null)
    setFoodMealIndex(null)
  }, [open, editingDiet])

  useEffect(() => {
    if (!open || !formData.patientId) {
      setNutritionConfig(null)
      setConfigError(null)
      setConfigLoading(false)
      return
    }

    let cancelled = false
    setConfigLoading(true)
    setConfigError(null)
    void getNutritionConfig(Number(formData.patientId))
      .then((config) => {
        if (!cancelled) setNutritionConfig(config)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setNutritionConfig(null)
        setConfigError(
          error instanceof Error
            ? error.message
            : "No fue posible consultar los requerimientos del paciente.",
        )
      })
      .finally(() => {
        if (!cancelled) setConfigLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, formData.patientId, getNutritionConfig])

  const updateMeal = (index: number, updates: Partial<MealDraft>) => {
    setMeals((current) =>
      current.map((meal, mealIndex) =>
        mealIndex === index ? { ...meal, ...updates } : meal,
      ),
    )
  }

  const addMeal = () => {
    if (meals.length >= MEAL_LIMIT) return
    setMeals((current) => [...current, makeMeal(`Comida ${current.length + 1}`)])
  }

  const removeMeal = (index: number) => {
    setMeals((current) => current.filter((_, mealIndex) => mealIndex !== index))
  }

  const moveMeal = (index: number, direction: -1 | 1) => {
    setMeals((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const validateGeneral = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Completa la información general",
        description: "El nombre del plan es requerido.",
        variant: "destructive",
      })
      return false
    }
    if (!formData.calories || !Number.isFinite(Number(formData.calories)) || Number(formData.calories) <= 0) {
      toast({
        title: "Revisa el objetivo calórico",
        description: "Ingresa un objetivo diario válido mayor que cero.",
        variant: "destructive",
      })
      return false
    }
    return true
  }

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFoodMealIndex(null)
      setFoodSearch("")
      setFoodGroup("Todos")
    }
    onOpenChange(nextOpen)
  }

  const handleSaveUnavailable = () => {
    toast({
      title: "Guardado pendiente de integración",
      description:
        "El backend actual no persiste alimentos estructurados ni sus cantidades. No guardamos una dieta incompleta.",
      variant: "destructive",
    })
  }

  const completeMeals = meals.filter((meal) => meal.name.trim() && meal.time)

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="flex h-[100dvh] w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-[min(92dvh,900px)] sm:max-w-7xl sm:rounded-2xl sm:border">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-violet-50 via-background to-background px-5 py-4 dark:from-violet-950/30 sm:px-7">
            <div className="flex items-center gap-3 pr-8">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Leaf className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="truncate text-xl">
                  {editingDiet ? "Editar plan alimenticio" : "Crear plan alimenticio"}
                </DialogTitle>
                <DialogDescription>
                  Diseña un plan nutricional personalizado
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <Tabs
            value={step}
            onValueChange={setStep}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="shrink-0 px-4 pt-4 sm:px-7">
              <TabsList className="grid h-auto w-full grid-cols-3 bg-muted/70 p-1">
                <TabsTrigger value="general" className="gap-2 py-2 text-xs sm:text-sm">
                  <span className="flex size-5 items-center justify-center rounded-full bg-background text-[11px]">1</span>
                  <span>Información general</span>
                </TabsTrigger>
                <TabsTrigger value="meals" className="gap-2 py-2 text-xs sm:text-sm">
                  <span className="flex size-5 items-center justify-center rounded-full bg-background text-[11px]">2</span>
                  <span>Comidas</span>
                </TabsTrigger>
                <TabsTrigger value="summary" className="gap-2 py-2 text-xs sm:text-sm">
                  <span className="flex size-5 items-center justify-center rounded-full bg-background text-[11px]">3</span>
                  <span>Resumen nutricional</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-7">
              <TabsContent value="general" className="mt-0">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Información general</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="diet-name">Nombre del plan *</Label>
                          <Input
                            id="diet-name"
                            placeholder="Ej. Plan nutricional"
                            value={formData.name}
                            onChange={(event) =>
                              setFormData((current) => ({ ...current, name: event.target.value }))
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="diet-patient">Paciente</Label>
                          <Select
                            value={formData.patientId}
                            onValueChange={(patientId) =>
                              setFormData((current) => ({ ...current, patientId }))
                            }
                          >
                            <SelectTrigger id="diet-patient">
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
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="diet-start">Inicio de vigencia *</Label>
                          <Input
                            id="diet-start"
                            type="date"
                            value={formData.startDate}
                            onChange={(event) =>
                              setFormData((current) => ({ ...current, startDate: event.target.value }))
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="diet-end">Fin de vigencia</Label>
                          <Input
                            id="diet-end"
                            type="date"
                            value={formData.endDate}
                            onChange={(event) =>
                              setFormData((current) => ({ ...current, endDate: event.target.value }))
                            }
                          />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="diet-calories">Objetivo energético diario *</Label>
                          <div className="relative">
                            <Flame className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-orange-500" />
                            <Input
                              id="diet-calories"
                              className="pl-9 pr-16"
                              type="number"
                              min="1"
                              step="any"
                              placeholder="kcal por día"
                              value={formData.calories}
                              onChange={(event) =>
                                setFormData((current) => ({ ...current, calories: event.target.value }))
                              }
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">kcal</span>
                          </div>
                          {patientName && (
                            <p className="text-xs text-muted-foreground">
                              Revisa los requerimientos de {patientName} antes de definir el objetivo.
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="diet-objective">Objetivo del plan</Label>
                        <Input
                          id="diet-objective"
                          placeholder="Descripción del objetivo nutricional"
                          value={formData.objective}
                          onChange={(event) =>
                            setFormData((current) => ({ ...current, objective: event.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="diet-notes">Notas generales</Label>
                        <Textarea
                          id="diet-notes"
                          placeholder="Notas o indicaciones generales del plan"
                          value={formData.notes}
                          onChange={(event) =>
                            setFormData((current) => ({ ...current, notes: event.target.value }))
                          }
                          rows={3}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="h-fit">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Activity className="size-4 text-primary" />
                        Distribución objetivo
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {configLoading ? (
                        <p role="status" className="text-sm text-muted-foreground">
                          Consultando configuración nutricional...
                        </p>
                      ) : configError ? (
                        <p role="alert" className="flex gap-2 text-sm text-destructive">
                          <AlertCircle className="mt-0.5 size-4 shrink-0" />
                          {configError}
                        </p>
                      ) : macroTargets ? (
                        macroTargets.map((macro) => (
                          <div key={macro.label} className="space-y-1.5">
                            <div className="flex justify-between gap-2 text-sm">
                              <span>{macro.label}</span>
                              <span className="font-medium tabular-nums">
                                {macro.percentage}% · {macro.grams.toFixed(0)} g
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                              <div className={`h-full rounded-full ${macro.color}`} style={{ width: `${macro.percentage}%` }} />
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {formData.patientId
                            ? "Selecciona un objetivo calórico para estimar los gramos objetivo."
                            : "Selecciona un paciente para consultar su distribución de macronutrientes."}
                        </p>
                      )}
                      <p className="border-t pt-3 text-xs text-muted-foreground">
                        Los objetivos se muestran como referencia. El cálculo final de la dieta requiere el catálogo y la validación del backend.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="meals" className="mt-0">
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">Comidas del día</h2>
                        <p className="text-sm text-muted-foreground">
                          Añade productos del catálogo y define sus cantidades.
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {meals.length} de {MEAL_LIMIT} comidas
                      </span>
                    </div>

                    {meals.map((meal, index) => (
                      <Card key={meal.id ?? `meal-${index}`} className="overflow-hidden">
                        <div className="flex items-center gap-3 bg-muted/30 px-4 py-3">
                          <Utensils className="size-4 shrink-0 text-primary" />
                          <Input
                            aria-label={`Nombre de la comida ${index + 1}`}
                            className="h-8 max-w-56 border-0 bg-transparent px-1 font-semibold shadow-none focus-visible:ring-1"
                            placeholder={`Comida ${index + 1}`}
                            value={meal.name}
                            onChange={(event) => updateMeal(index, { name: event.target.value })}
                          />
                          <div className="relative ml-auto w-32 shrink-0">
                            <Clock3 className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              aria-label={`Horario de ${meal.name || `comida ${index + 1}`}`}
                              className="h-8 pl-8"
                              type="time"
                              value={meal.time}
                              onChange={(event) => updateMeal(index, { time: event.target.value })}
                            />
                          </div>
                          <div className="flex shrink-0 items-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => moveMeal(index, -1)}
                              disabled={index === 0}
                              aria-label="Mover comida hacia arriba"
                            >
                              <ArrowUp className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => moveMeal(index, 1)}
                              disabled={index === meals.length - 1}
                              aria-label="Mover comida hacia abajo"
                            >
                              <ArrowDown className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => updateMeal(index, { expanded: !meal.expanded })}
                              aria-label={meal.expanded ? "Contraer comida" : "Expandir comida"}
                            >
                              {meal.expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                            </Button>
                          </div>
                        </div>

                        {meal.expanded && (
                          <CardContent className="space-y-3 p-4">
                            {(meal.foods.trim() || meal.calories.trim()) && (
                              <div className="rounded-lg border bg-muted/30 p-3">
                                <p className="text-xs font-medium text-muted-foreground">
                                  Contenido anterior guardado como texto
                                </p>
                                {meal.foods.trim() && (
                                  <p className="mt-1 whitespace-pre-wrap text-sm">
                                    {meal.foods}
                                  </p>
                                )}
                                {meal.calories.trim() && (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Calorías registradas anteriormente: {meal.calories} kcal
                                  </p>
                                )}
                                <p className="mt-2 text-xs text-muted-foreground">
                                  Este contenido no se ha convertido a alimentos del catálogo.
                                </p>
                              </div>
                            )}
                            <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(90px,.6fr)_minmax(130px,.8fr)_minmax(90px,.6fr)_40px] gap-3 px-2 text-xs font-medium text-muted-foreground md:grid">
                              <span>Alimento / producto</span>
                              <span>Grupo</span>
                              <span>Cantidad</span>
                              <span>Equivalente</span>
                              <span className="text-center">Acciones</span>
                            </div>
                            <div className="rounded-lg border border-dashed bg-muted/10 px-4 py-5 text-center">
                              <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Utensils className="size-4" />
                              </div>
                              <p className="text-sm font-medium">Aún no hay alimentos en esta comida</p>
                              <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                                Busca en el catálogo para añadir alimentos, cantidades, grupos y equivalencias.
                              </p>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-3"
                                onClick={() => {
                                  setFoodMealIndex(index)
                                  setFoodSearch("")
                                  setFoodGroup("Todos")
                                }}
                              >
                                <Plus className="mr-2 size-4" />
                                Agregar alimento
                              </Button>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor={`meal-notes-${index}`} className="text-xs text-muted-foreground">
                                Notas opcionales de la comida
                              </Label>
                              <Input
                                id={`meal-notes-${index}`}
                                placeholder="Preparación o indicaciones"
                                value={meal.notes}
                                onChange={(event) => updateMeal(index, { notes: event.target.value })}
                              />
                            </div>
                          </CardContent>
                        )}
                      </Card>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full border-dashed py-6"
                      onClick={addMeal}
                      disabled={meals.length >= MEAL_LIMIT}
                    >
                      <Plus className="mr-2 size-4" />
                      {meals.length >= MEAL_LIMIT ? "Máximo de comidas alcanzado" : "Agregar comida"}
                    </Button>
                  </div>

                  <NutritionSummary
                    calories={formData.calories}
                    mealCount={completeMeals.length}
                    macroTargets={macroTargets}
                    configLoading={configLoading}
                  />
                </div>
              </TabsContent>

              <TabsContent value="summary" className="mt-0">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <BarChart3 className="size-4 text-primary" />
                        Comparación nutricional
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border p-4">
                          <p className="text-sm text-muted-foreground">Energía objetivo</p>
                          <p className="mt-1 text-2xl font-semibold tabular-nums">
                            {formData.calories ? `${formData.calories} kcal` : "Sin definir"}
                          </p>
                        </div>
                        <div className="rounded-lg border p-4">
                          <p className="text-sm text-muted-foreground">Aporte calculado</p>
                          <p className="mt-1 text-2xl font-semibold text-muted-foreground">Pendiente</p>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-lg border">
                        <div className="grid grid-cols-[1fr_1fr_1fr] gap-2 bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground sm:px-4">
                          <span>Nutriente</span>
                          <span>Objetivo</span>
                          <span>Aporte / diferencia</span>
                        </div>
                        {macroTargets ? macroTargets.map((macro) => (
                          <div key={macro.label} className="grid grid-cols-[1fr_1fr_1fr] gap-2 border-t px-3 py-3 text-sm sm:px-4">
                            <span>{macro.label}</span>
                            <span className="tabular-nums">{macro.grams.toFixed(0)} g</span>
                            <span className="text-muted-foreground">Pendiente</span>
                          </div>
                        )) : (
                          <p className="px-4 py-4 text-sm text-muted-foreground">
                            La distribución objetivo se mostrará cuando haya configuración nutricional disponible.
                          </p>
                        )}
                        {["Fibra", "Agua", "Azúcares"].map((nutrient) => (
                          <div key={nutrient} className="grid grid-cols-[1fr_1fr_1fr] gap-2 border-t px-3 py-3 text-sm text-muted-foreground sm:px-4">
                            <span>{nutrient}</span><span>—</span><span>Pendiente</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                        <p>
                          El catálogo y el cálculo nutricional aún no están conectados. No se muestran estimaciones ni se aplican cambios automáticos.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Plan</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <p className="font-medium">{formData.name || "Plan sin nombre"}</p>
                        <p className="text-muted-foreground">{patientName || "Sin paciente asignado"}</p>
                        <p className="text-muted-foreground">
                          {completeMeals.length} comidas configuradas · 0 alimentos del catálogo
                        </p>
                      </CardContent>
                    </Card>
                    {macroTargets && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Distribución objetivo</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {macroTargets.map((macro) => (
                            <div key={macro.label} className="flex items-center justify-between text-sm">
                              <span>{macro.label}</span>
                              <span className="tabular-nums">{macro.percentage}% · {macro.grams.toFixed(0)} g</span>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </TabsContent>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <Button type="button" variant="ghost" onClick={() => handleClose(false)}>
                Cancelar
              </Button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                {step !== "general" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(step === "summary" ? "meals" : "general")}
                  >
                    <ArrowLeft className="mr-2 size-4" />
                    Anterior
                  </Button>
                )}
                {step === "general" && (
                  <Button
                    type="button"
                    onClick={() => {
                      if (validateGeneral()) setStep("meals")
                    }}
                  >
                    Continuar a comidas
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                )}
                {step === "meals" && (
                  <Button type="button" onClick={() => setStep("summary")}>
                    Revisar resumen
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                )}
                {step === "summary" && (
                  <Button type="button" onClick={handleSaveUnavailable}>
                    <Check className="mr-2 size-4" />
                    Guardado pendiente de catálogo
                  </Button>
                )}
              </div>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={foodMealIndex !== null} onOpenChange={(isOpen) => {
        if (!isOpen) setFoodMealIndex(null)
      }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Agregar alimento{foodMealIndex !== null && meals[foodMealIndex]?.name
                ? ` a ${meals[foodMealIndex].name.toLowerCase()}`
                : ""}
            </DialogTitle>
            <DialogDescription>
              Busca productos del catálogo y define la cantidad para esta comida.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar alimento o producto..."
                value={foodSearch}
                onChange={(event) => setFoodSearch(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {FOOD_GROUPS.map((group) => (
                <Button
                  key={group}
                  type="button"
                  size="sm"
                  variant={foodGroup === group ? "default" : "outline"}
                  onClick={() => setFoodGroup(group)}
                >
                  {group}
                </Button>
              ))}
            </div>
            <div className="rounded-xl border border-dashed px-5 py-10 text-center">
              <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Search className="size-5" />
              </div>
              <p className="font-medium">Catálogo de alimentos pendiente de conexión</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Los productos, grupos, porciones y valores nutricionales se cargarán desde el catálogo real. No se muestran alimentos de ejemplo como si fueran datos disponibles.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
              <div className="space-y-2">
                <Label htmlFor="selected-food">Alimento seleccionado</Label>
                <Input id="selected-food" placeholder="Selecciona un producto del catálogo" disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="selected-food-quantity">Cantidad</Label>
                <div className="flex gap-2">
                  <Input id="selected-food-quantity" type="number" min="0" placeholder="—" disabled />
                  <span className="flex h-10 items-center rounded-md border px-3 text-sm text-muted-foreground">g</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={() => setFoodMealIndex(null)}>
                <X className="mr-2 size-4" />
                Cerrar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

interface NutritionSummaryProps {
  calories: string
  mealCount: number
  macroTargets: {
    label: string
    percentage: number
    grams: number
    color: string
  }[] | null
  configLoading: boolean
}

function NutritionSummary({
  calories,
  mealCount,
  macroTargets,
  configLoading,
}: NutritionSummaryProps) {
  return (
    <Card className="h-fit xl:sticky xl:top-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="size-4 text-primary" />
          Resumen nutricional
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl border p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Flame className="size-4 text-orange-500" />
            Energía diaria
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Objetivo: {calories ? `${calories} kcal` : "sin definir"}
          </p>
          <div className="mt-3 flex items-center justify-center rounded-lg bg-muted/30 py-5">
            <p className="text-center text-sm text-muted-foreground">
              <span className="block text-xl font-semibold text-foreground">Pendiente</span>
              Se calculará con los alimentos del catálogo
            </p>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold">Macronutrientes</h3>
          {configLoading ? (
            <p role="status" className="text-xs text-muted-foreground">
              Consultando objetivos...
            </p>
          ) : macroTargets ? (
            <div className="space-y-4">
              {macroTargets.map((macro) => (
                <div key={macro.label} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>{macro.label}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {macro.percentage}% · {macro.grams.toFixed(0)} g objetivo
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${macro.color}`} style={{ width: `${macro.percentage}%` }} />
                  </div>
                  <p className="text-right text-xs text-muted-foreground">Aporte real: pendiente</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Elige paciente y objetivo energético para ver los objetivos disponibles.
            </p>
          )}
        </div>

        <div className="border-t pt-4">
          <h3 className="mb-2 text-sm font-semibold">Otros nutrientes</h3>
          <div className="space-y-2 text-sm">
            {["Fibra", "Agua", "Azúcares"].map((nutrient) => (
              <div key={nutrient} className="flex justify-between text-muted-foreground">
                <span>{nutrient}</span>
                <span>Pendiente</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>
            {mealCount} comidas configuradas. Los nutrientes aparecerán cuando el backend calcule los productos seleccionados.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
