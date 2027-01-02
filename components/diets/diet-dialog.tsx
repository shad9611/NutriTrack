"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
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
  Trash2,
  Utensils,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { ManualFoodDialog } from "@/components/diets/manual-food-dialog"
import { SmaeFoodDialog } from "@/components/diets/smae-food-dialog"
import { api } from "@/lib/api"
import { calculateNutritionPreview, type CatalogNutrient, type NutritionPreview, type PreviewNutrient } from "@/lib/diet-nutrition-preview"
import type {
  Diet,
  DietMeal,
  DietPlanInput,
  DietPlanMealInput,
} from "@/lib/diets-context"
import { useDiets } from "@/lib/diets-context"
import { usePatients } from "@/lib/patients-context"
import type { PatientNutritionConfig } from "@/lib/patients-context"

interface DietDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingDiet?: Diet | null
}

interface MealDraft extends DietMeal {
  localKey: string
  expanded: boolean
  items: FoodItemDraft[]
  legacyFoods?: string
}

interface FoodItemDraft {
  foodVariantId: number
  foodName: string
  variantName: string
  groupName: string
  quantity: string
  quantityGrams?: string
  gramsPerUnit?: number
  unit: "g" | "portion" | "exchange"
  foodPortionId?: number
  exchangeItemId?: number
  nutritionSourceId?: number
  nutrients?: CatalogNutrient[]
}

interface FoodGroupCatalogItem {
  id: number
  code: string
  name: string
  parentId?: number | null
}

interface FoodCatalogItem {
  id: number
  code: string
  name: string
  description: string | null
  defaultUnit: string
}

interface FoodVariantCatalogItem {
  id: number
  name: string
  preparation: string | null
  preparationInstructions?: string | null
  edibleState?: string | null
  portions?: { id: number; name: string; gramsEquivalent: string }[]
  nutrients?: CatalogNutrient[]
}

interface FoodDetails extends FoodCatalogItem {
  groups: { id: number; name: string }[]
  variants: FoodVariantCatalogItem[]
}

interface DietEditorResponse {
  meals: {
    id: number
    name: string
    mealTime: string
    foods: string
    legacyFoods?: string | null
    calories: number
    notes: string | null
    items: {
      foodVariantId: number
      foodName: string
      foodVariantName: string
      quantity: string
      quantityGrams?: string
      unit: string
      foodPortionId: number | null
      exchangeItemId: number | null
      foodGroups: { id: number; name: string }[]
      nutrients: { sourceId: number }[]
      composition?: CatalogNutrient[]
    }[]
  }[]
}

const MEAL_LIMIT = 6

const INITIAL_MEALS: Omit<MealDraft, "localKey">[] = [
  { time: "08:00", name: "Desayuno", foods: "", calories: "", notes: "", expanded: true, items: [] },
  { time: "11:00", name: "Colación matutina", foods: "", calories: "", notes: "", expanded: true, items: [] },
  { time: "13:00", name: "Comida", foods: "", calories: "", notes: "", expanded: true, items: [] },
  { time: "17:00", name: "Colación vespertina", foods: "", calories: "", notes: "", expanded: true, items: [] },
  { time: "20:00", name: "Cena", foods: "", calories: "", notes: "", expanded: true, items: [] },
]

function makeMeal(localKey: string, name = ""): MealDraft {
  return { localKey, time: "", name, foods: "", calories: "", notes: "", expanded: true, items: [] }
}

function getInitialMeals(meals: DietMeal[]): MealDraft[] {
  if (!meals.length) return INITIAL_MEALS.map((meal, index) => ({ ...meal, localKey: `initial-${index}` }))
  return meals.map((meal, index) => ({ ...meal, localKey: `loaded-${meal.id ?? index}`, expanded: true, items: [] }))
}

const LegacyDietDialog = dynamic(
  () => import("./diet-legacy-dialog").then((module) => module.LegacyDietDialog),
)

export function DietDialog(props: DietDialogProps) {
  const [legacy, setLegacy] = useState(false)
  const handleOpenChange = (open: boolean) => {
    if (!open) setLegacy(false)
    props.onOpenChange(open)
  }
  return legacy
    ? <LegacyDietDialog {...props} onOpenChange={handleOpenChange} />
    : <StructuredDietDialog {...props} onOpenChange={handleOpenChange} onUseLegacy={() => setLegacy(true)} />
}

function StructuredDietDialog({ open, onOpenChange, editingDiet, onUseLegacy }: DietDialogProps & { onUseLegacy: () => void }) {
  const { patients, getNutritionConfig } = usePatients()
  const { saveDietPlan } = useDiets()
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
  const [manualFoodOpen, setManualFoodOpen] = useState(false)
  const [smaeFoodOpen, setSmaeFoodOpen] = useState(false)
  const [foodSearch, setFoodSearch] = useState("")
  const [foodGroup, setFoodGroup] = useState("all")
  const [foodGroups, setFoodGroups] = useState<FoodGroupCatalogItem[]>([])
  const [foodResults, setFoodResults] = useState<FoodCatalogItem[]>([])
  const [foodLoading, setFoodLoading] = useState(false)
  const [foodError, setFoodError] = useState<string | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [confirmLegacy, setConfirmLegacy] = useState(false)
  const [selectedFood, setSelectedFood] = useState<FoodDetails | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState("")
  const [selectedNutritionSourceId, setSelectedNutritionSourceId] = useState("")
  const [selectedQuantity, setSelectedQuantity] = useState("100")
  const [selectedPortion, setSelectedPortion] = useState("grams")
  const [editorLoading, setEditorLoading] = useState(false)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nextMealKey = useRef(0)
  const [removingMeal, setRemovingMeal] = useState<string | null>(null)

  const preview = useMemo(() => calculateNutritionPreview(
    meals.flatMap((meal) => meal.items),
    meals.some((meal) => Boolean(meal.legacyFoods)),
  ), [meals])

  const patientName = patients.find(
    (patient) => String(patient.id) === formData.patientId,
  )?.name

  const macroTargets = useMemo(() => {
    const calories = Number(formData.calories)
    if (!Number.isFinite(calories) || calories <= 0 || !nutritionConfig) return null

    return [
      {
        label: "Proteínas",
        code: "protein_g" as const,
        percentage: nutritionConfig.proteinPercentage,
        grams: (calories * nutritionConfig.proteinPercentage) / 400,
        color: "bg-violet-500",
      },
      {
        label: "Carbohidratos",
        code: "carbohydrate_g" as const,
        percentage: nutritionConfig.carbohydratePercentage,
        grams: (calories * nutritionConfig.carbohydratePercentage) / 400,
        color: "bg-emerald-500",
      },
      {
        label: "Lípidos",
        code: "fat_g" as const,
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
    setEditorError(null)
    setSaving(false)
  }, [open, editingDiet])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setCatalogError(null)
    void api
      .get<FoodGroupCatalogItem[]>("/food-groups")
      .then((groups) => {
        if (!cancelled) setFoodGroups(groups)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCatalogError(
            error instanceof Error
              ? error.message
              : "No fue posible cargar los grupos de alimentos.",
          )
        }
      })
    return () => {
      cancelled = true
    }
  }, [open])

  useEffect(() => {
    if (!open || !editingDiet) return
    let cancelled = false
    setEditorLoading(true)
    setEditorError(null)
    void api
      .get<DietEditorResponse>(`/diets/${editingDiet.id}/editor`)
      .then((editor) => {
        if (cancelled) return
        setMeals(
          editor.meals.map((meal) => ({
            localKey: `saved-${meal.id}`,
            id: String(meal.id),
            time: meal.mealTime,
            name: meal.name,
            foods: meal.foods ?? "",
            calories: String(meal.calories),
            notes: meal.notes ?? "",
            expanded: true,
            legacyFoods: meal.legacyFoods || (meal.items.length ? undefined : meal.foods || undefined),
            items: meal.items.map((item) => ({
              foodVariantId: item.foodVariantId,
              nutrients: item.composition,
              foodName: item.foodName,
              variantName: item.foodVariantName,
              groupName: item.foodGroups.map((group) => group.name).join(", "),
              quantity: String(item.quantity),
              ...(item.quantityGrams ? {
                quantityGrams: String(item.quantityGrams),
                ...(Number(item.quantity) > 0 ? { gramsPerUnit: Number(item.quantityGrams) / Number(item.quantity) } : {}),
              } : {}),
              unit:
                item.unit === "portion" || item.unit === "exchange"
                  ? item.unit
                  : "g",
              ...(item.foodPortionId != null
                ? { foodPortionId: item.foodPortionId }
                : {}),
              ...(item.exchangeItemId != null
                ? { exchangeItemId: item.exchangeItemId }
                : {}),
              ...(item.nutrients[0]?.sourceId
                ? { nutritionSourceId: item.nutrients[0].sourceId }
                : {}),
            })),
          })),
        )
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setEditorError(
          error instanceof Error
            ? error.message
            : "No fue posible cargar los alimentos de esta dieta.",
        )
      })
      .finally(() => {
        if (!cancelled) setEditorLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, editingDiet])

  useEffect(() => {
    if (foodMealIndex === null) return
    let cancelled = false
    const timeout = window.setTimeout(() => {
      setFoodLoading(true)
      setFoodError(null)
      const params = new URLSearchParams({ page: "1", limit: "30" })
      if (foodSearch.trim()) params.set("search", foodSearch.trim())
      if (foodGroup !== "all") params.set("groupId", foodGroup)
      void api
        .get<{ items: FoodCatalogItem[] }>(`/foods?${params.toString()}`)
        .then((result) => {
          if (!cancelled) setFoodResults(result.items)
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setFoodError(
              error instanceof Error
                ? error.message
                : "No fue posible buscar alimentos.",
            )
          }
        })
        .finally(() => {
          if (!cancelled) setFoodLoading(false)
        })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [foodMealIndex, foodSearch, foodGroup])

  useEffect(() => {
    const variant = selectedFood?.variants.find(
      (item) => String(item.id) === selectedVariantId,
    )
    const sourceIds = [
      ...new Set((variant?.nutrients ?? []).map((nutrient) => nutrient.sourceId)),
    ]
    const manualSource = variant?.nutrients?.find((nutrient) => nutrient.sourceCode === "manual")?.sourceId
    setSelectedNutritionSourceId((current) =>
      sourceIds.includes(Number(current)) ? current : String(manualSource ?? sourceIds[0] ?? ""),
    )
  }, [selectedFood, selectedVariantId])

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
    const localKey = `new-${nextMealKey.current++}`
    setMeals((current) => [...current, makeMeal(localKey, `Comida ${current.length + 1}`)])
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

  const loadFoodDetails = async (food: FoodCatalogItem) => {
    setFoodError(null)
    setSelectedFood(null)
    setSelectedVariantId("")
    setSelectedPortion("grams")
    try {
      const details = await api.get<FoodDetails>(`/foods/${food.id}`)
      setSelectedFood(details)
      setSelectedVariantId(
        details.variants.length ? String(details.variants[0].id) : "",
      )
    } catch (error) {
      setFoodError(
        error instanceof Error
          ? error.message
          : "No fue posible cargar las variantes del alimento.",
      )
    }
  }

  const addSelectedFood = () => {
    if (foodMealIndex === null || !selectedFood) return
    const variant = selectedFood.variants.find(
      (item) => String(item.id) === selectedVariantId,
    )
    const quantity = Number(selectedQuantity)
    const portion = variant?.portions?.find((item) => String(item.id) === selectedPortion)
    if (
      !variant ||
      !variant.nutrients?.length ||
      (selectedPortion !== "grams" && !portion) ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      setFoodError("Selecciona una variante e ingresa una cantidad mayor que cero.")
      return
    }

    const groupName = selectedFood.groups.map((group) => group.name).join(", ")
    setMeals((current) =>
      current.map((meal, index) =>
        index === foodMealIndex
          ? {
              ...meal,
              items: [
                ...meal.items,
                {
                  foodVariantId: variant.id,
                  foodName: selectedFood.name,
                  variantName: variant.name,
                  groupName,
                  quantity: String(quantity),
                  unit: portion ? "portion" : "g",
                  ...(portion ? { foodPortionId: portion.id, gramsPerUnit: Number(portion.gramsEquivalent), quantityGrams: String(quantity * Number(portion.gramsEquivalent)) } : {}),
                  nutrients: variant.nutrients,
                  ...(selectedNutritionSourceId
                    ? { nutritionSourceId: Number(selectedNutritionSourceId) }
                    : {}),
                },
              ],
            }
          : meal,
      ),
    )
    setFoodMealIndex(null)
    setSelectedFood(null)
    setSelectedQuantity("100")
    setSelectedPortion("grams")
    setSelectedVariantId("")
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
    if (!formData.startDate) {
      toast({
        title: "Completa la vigencia",
        description: "La fecha de inicio del plan es requerida.",
        variant: "destructive",
      })
      return false
    }
    if (formData.endDate && formData.endDate < formData.startDate) {
      toast({
        title: "Revisa la vigencia",
        description: "La fecha de fin no puede ser anterior a la fecha de inicio.",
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
      setFoodGroup("all")
      setSelectedFood(null)
    }
    onOpenChange(nextOpen)
  }

  const handleSave = async () => {
    if (!validateGeneral()) return
    if (editorLoading || editorError) {
      toast({
        title: "No se pudo cargar el plan",
        description: editorError ?? "Espera a que termine la carga del plan.",
        variant: "destructive",
      })
      return
    }

    if (meals.some((meal) => !meal.name.trim() || !meal.time)) {
      toast({
        title: "Completa las comidas",
        description: "Cada comida necesita un nombre y un horario.",
        variant: "destructive",
      })
      setStep("meals")
      return
    }

    const savedMeals: DietPlanMealInput[] = completeMeals.map(
      (meal, displayOrder) => ({
        ...(meal.id ? { id: Number(meal.id) } : {}),
        name: meal.name.trim(),
        mealTime: meal.time,
        displayOrder,
        notes: meal.notes.trim() || null,
        items: meal.items.map((item, sortOrder) => ({
          foodVariantId: item.foodVariantId,
          quantity: Number(item.quantity),
          unit: item.unit,
          ...(item.foodPortionId !== undefined
            ? { foodPortionId: item.foodPortionId }
            : {}),
          ...(item.exchangeItemId !== undefined
            ? { exchangeItemId: item.exchangeItemId }
            : {}),
          ...(item.nutritionSourceId !== undefined
            ? { nutritionSourceId: item.nutritionSourceId }
            : {}),
          sortOrder,
        })),
        ...(meal.legacyFoods ? { legacyFoods: meal.legacyFoods } : {}),
      }),
    )
    if (
      savedMeals.some((meal) =>
        meal.items.some(
          (item) => !Number.isFinite(item.quantity) || item.quantity <= 0,
        ),
      )
    ) {
      toast({
        title: "Revisa las cantidades",
        description: "Cada alimento debe tener una cantidad mayor que cero.",
        variant: "destructive",
      })
      return
    }

    const data: DietPlanInput = {
      name: formData.name.trim(),
      patientId: formData.patientId,
      startDate: formData.startDate,
      endDate: formData.endDate,
      calories: formData.calories,
      objective: formData.objective,
      notes: formData.notes,
    }

    setSaving(true)
    try {
      await saveDietPlan(editingDiet?.id, data, savedMeals)
      toast({
        title: editingDiet ? "Plan actualizado" : "Plan creado",
        description: "Los cambios se guardaron como borrador.",
      })
      handleClose(false)
    } catch (error) {
      toast({
        title: "No se pudo guardar el plan",
        description:
          error instanceof Error
            ? error.message
            : "No fue posible comunicarse con el servidor.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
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

          {catalogError && (
            <div role="alert" className="shrink-0 border-b bg-muted/40 px-5 py-3 text-sm sm:px-7">
              <p>No se pudo cargar el catálogo. Puedes usar el editor de texto para planes anteriores.</p>
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setConfirmLegacy(true)}>
                Usar editor de texto
              </Button>
            </div>
          )}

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
                      <Card key={meal.localKey} className="overflow-hidden">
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
                              aria-label={`Eliminar ${meal.name || `comida ${index + 1}`}`}
                              onClick={() => setRemovingMeal(meal.localKey)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-expanded={meal.expanded}
                              onClick={() => updateMeal(index, { expanded: !meal.expanded })}
                              aria-label={meal.expanded ? "Contraer comida" : "Expandir comida"}
                            >
                              {meal.expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                            </Button>
                          </div>
                        </div>

                        {meal.expanded && (
                          <CardContent className="space-y-3 p-4">
                            {meal.legacyFoods && (
                              <div className="rounded-lg border bg-muted/30 p-3">
                                <p className="text-xs font-medium text-muted-foreground">
                                  Contenido anterior guardado como texto
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-sm">
                                  {meal.legacyFoods}
                                </p>
                                {meal.calories.trim() && (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Calorías registradas anteriormente: {meal.calories} kcal
                                  </p>
                                )}
                                <p className="mt-2 text-xs text-muted-foreground">
                                  Se conservará como texto histórico; agrega alimentos del catálogo para estructurarlo.
                                </p>
                              </div>
                            )}
                            {editorLoading && editingDiet ? (
                              <p role="status" className="text-sm text-muted-foreground">
                                Cargando alimentos guardados...
                              </p>
                            ) : editorError ? (
                              <p role="alert" className="text-sm text-destructive">
                                {editorError}
                              </p>
                            ) : meal.items.length ? (
                              <div className="space-y-2">
                                {meal.items.map((item, itemIndex) => (
                                  <div
                                    key={`${item.foodVariantId}-${itemIndex}`}
                                    className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_120px_42px] sm:items-center"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium">
                                        {item.foodName}
                                        {item.variantName !== item.foodName
                                          ? ` · ${item.variantName}`
                                          : ""}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {item.groupName || "Sin grupo asignado"}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Input
                                        aria-label={`Cantidad de ${item.foodName}`}
                                        type="number"
                                        min="0.001"
                                        step="0.001"
                                        value={item.quantity}
                                        onChange={(event) =>
                                          updateMeal(index, {
                                            items: meal.items.map((current, currentIndex) =>
                                              currentIndex === itemIndex
                                                ? {
                                                    ...current,
                                                    quantity: event.target.value,
                                                    ...(current.unit !== "g" && current.gramsPerUnit
                                                      ? { quantityGrams: String(current.gramsPerUnit * Number(event.target.value)) }
                                                      : {}),
                                                  }
                                                : current,
                                            ),
                                          })
                                        }
                                      />
                                      <span className="text-sm text-muted-foreground">
                                        {item.unit === "portion"
                                          ? "porc."
                                          : item.unit === "exchange"
                                            ? "eq."
                                            : "g"}
                                      </span>
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      aria-label={`Quitar ${item.foodName}`}
                                      onClick={() =>
                                        updateMeal(index, {
                                          items: meal.items.filter(
                                            (_, currentIndex) => currentIndex !== itemIndex,
                                          ),
                                        })
                                      }
                                    >
                                      <X className="size-4" />
                                    </Button>
                                  </div>
                                ))}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setFoodMealIndex(index)
                                    setFoodSearch("")
                                    setFoodGroup("all")
                                    setSelectedFood(null)
                                  }}
                                >
                                  <Plus className="mr-2 size-4" />
                                  Agregar alimento
                                </Button>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed bg-muted/10 px-4 py-5 text-center">
                                <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                                  <Utensils className="size-4" />
                                </div>
                                <p className="text-sm font-medium">Aún no hay alimentos en esta comida</p>
                                <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                                  Busca en el catálogo para añadir alimentos y cantidades.
                                </p>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="mt-3"
                                  onClick={() => {
                                    setFoodMealIndex(index)
                                    setFoodSearch("")
                                    setFoodGroup("all")
                                    setSelectedFood(null)
                                  }}
                                >
                                  <Plus className="mr-2 size-4" />
                                  Agregar alimento
                                </Button>
                              </div>
                            )}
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
                    preview={preview}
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
                          <p className="mt-1 text-2xl font-semibold tabular-nums">
                            {preview.energy_kcal === null ? "Pendiente" : `${formatPreview(preview.energy_kcal)} kcal`}
                          </p>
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
                            <span className="text-muted-foreground">{preview[macro.code] === null ? "Pendiente" : `${formatPreview(preview[macro.code]!)} g`}</span>
                          </div>
                        )) : (
                          <p className="px-4 py-4 text-sm text-muted-foreground">
                            La distribución objetivo se mostrará cuando haya configuración nutricional disponible.
                          </p>
                        )}
                        {otherNutrients.map(({ label: nutrient, code, unit }) => (
                          <div key={nutrient} className="grid grid-cols-[1fr_1fr_1fr] gap-2 border-t px-3 py-3 text-sm text-muted-foreground sm:px-4">
                            <span>{nutrient}</span><span>—</span><span>{preview[code] === null ? "Pendiente" : `${formatPreview(preview[code]!)} ${unit}`}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                        <p>
                          La vista previa usa la composición disponible del catálogo. El servidor valida el cálculo al guardar.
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
                          {completeMeals.length} comidas configuradas · {meals.reduce((total, meal) => total + meal.items.length, 0)} alimentos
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
                  <Button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || editorLoading || Boolean(editorError)}
                  >
                    <Check className="mr-2 size-4" />
                    {saving
                      ? "Guardando..."
                      : editingDiet
                        ? "Guardar cambios"
                        : "Guardar borrador"}
                  </Button>
                )}
              </div>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmLegacy} onOpenChange={setConfirmLegacy}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cambiar al editor de texto?</AlertDialogTitle>
            <AlertDialogDescription>
              Los cambios sin guardar de este editor se perderán.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmLegacy(false); onUseLegacy() }}>
              Cambiar editor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={removingMeal !== null} onOpenChange={(isOpen) => { if (!isOpen) setRemovingMeal(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta comida?</AlertDialogTitle>
            <AlertDialogDescription>
              Se quitará la comida y sus alimentos del plan al guardar los cambios.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              setMeals((current) => current.filter((meal) => meal.localKey !== removingMeal))
              setRemovingMeal(null)
            }}>Eliminar comida</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={foodMealIndex !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setFoodMealIndex(null)
            setSelectedFood(null)
          }
        }}
      >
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
                name="food-search"
                aria-label="Buscar alimento o producto"
                autoComplete="off"
                placeholder="Buscar alimento o producto…"
                value={foodSearch}
                onChange={(event) => setFoodSearch(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={foodGroup === "all" ? "default" : "outline"}
                onClick={() => setFoodGroup("all")}
              >
                Todos
              </Button>
              {foodGroups.map((group) => (
                <Button
                  key={group.id}
                  type="button"
                  size="sm"
                  variant={foodGroup === String(group.id) ? "default" : "outline"}
                  onClick={() => setFoodGroup(String(group.id))}
                >
                  {group.name}
                </Button>
              ))}
            </div>
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border p-2">
              {foodLoading ? (
                <p role="status" className="py-5 text-center text-sm text-muted-foreground">
                  Buscando alimentos...
                </p>
              ) : foodError ? (
                <p role="alert" className="py-5 text-center text-sm text-destructive">
                  {foodError}
                </p>
              ) : foodResults.length ? (
                foodResults.map((food) => (
                  <Button
                    key={food.id}
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start py-2 text-left"
                    onClick={() => void loadFoodDetails(food)}
                  >
                    <div className="min-w-0">
                      <span className="block truncate font-medium">{food.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {food.description || `Unidad base: ${food.defaultUnit}`}
                      </span>
                    </div>
                  </Button>
                ))
              ) : (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  No se encontraron alimentos para esta búsqueda.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setSmaeFoodOpen(true)}>Buscar en SMAE</Button>
              {!foodLoading && !foodError && foodResults.length === 0 && (
                <Button type="button" variant="outline" onClick={() => setManualFoodOpen(true)}>
                  <Plus className="mr-2 size-4" />
                  Dar de alta alimento
                </Button>
              )}
            </div>
            {selectedFood && (
              <div className="space-y-3 rounded-lg border p-4">
                <div>
                  <p className="font-medium">{selectedFood.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedFood.groups.length
                      ? selectedFood.groups.map((group) => group.name).join(", ")
                      : "Sin grupo"}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                  <div className="space-y-2">
                    <Label htmlFor="selected-food-variant">Variante</Label>
                    <Select
                      value={selectedVariantId}
                      onValueChange={(value) => { setSelectedVariantId(value); setSelectedPortion("grams") }}
                    >
                      <SelectTrigger id="selected-food-variant">
                        <SelectValue placeholder="Seleccionar variante" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedFood.variants.map((variant) => (
                          <SelectItem key={variant.id} value={String(variant.id)}>
                            {variant.name}
                            {variant.preparation ? ` · ${variant.preparation}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="selected-food-quantity">Cantidad</Label>
                    <div className="flex gap-2">
                      <Input
                        id="selected-food-quantity"
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={selectedQuantity}
                        onChange={(event) => setSelectedQuantity(event.target.value)}
                      />
                      <Select value={selectedPortion} onValueChange={setSelectedPortion}>
                        <SelectTrigger aria-label="Unidad de cantidad" className="w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="grams">Gramos</SelectItem>
                          {selectedFood.variants.find((item) => String(item.id) === selectedVariantId)?.portions?.map((portion) => (
                            <SelectItem key={portion.id} value={String(portion.id)}>{portion.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {new Set(
                    (selectedFood.variants.find(
                      (variant) => String(variant.id) === selectedVariantId,
                    )?.nutrients ?? []).map((nutrient) => nutrient.sourceId),
                  ).size > 1 && (
                    <div className="space-y-2">
                      <Label htmlFor="selected-food-source">Fuente nutricional</Label>
                      <Select
                        value={selectedNutritionSourceId}
                        onValueChange={setSelectedNutritionSourceId}
                      >
                        <SelectTrigger id="selected-food-source">
                          <SelectValue placeholder="Seleccionar fuente" />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            ...new Map(
                              (selectedFood.variants.find(
                                (variant) => String(variant.id) === selectedVariantId,
                              )?.nutrients ?? []).map((nutrient) => [
                                nutrient.sourceId,
                                nutrient,
                              ]),
                            ).values(),
                          ].map((nutrient) => (
                            <SelectItem
                              key={nutrient.sourceId}
                              value={String(nutrient.sourceId)}
                            >
                              {nutrient.sourceName ?? nutrient.sourceCode ?? `Fuente ${nutrient.sourceId}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                {selectedFood.variants.find((item) => String(item.id) === selectedVariantId)?.preparationInstructions && (
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{selectedFood.variants.find((item) => String(item.id) === selectedVariantId)?.preparationInstructions}</p>
                )}
                {!selectedFood.variants.length && (
                  <p role="alert" className="text-sm text-destructive">
                    Este alimento no tiene variantes disponibles para agregarlo al plan.
                  </p>
                )}
                {selectedFood.variants.length > 0 &&
                  !selectedFood.variants.find(
                    (variant) => String(variant.id) === selectedVariantId,
                  )?.nutrients?.length && (
                    <p role="alert" className="text-sm text-destructive">
                      La variante no tiene composición nutricional y no se puede calcular en una dieta.
                    </p>
                  )}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFoodMealIndex(null)}
              >
                Cerrar
              </Button>
              <Button
                type="button"
                onClick={addSelectedFood}
                disabled={
                  !selectedFood ||
                  !selectedVariantId ||
                  !selectedFood.variants.find(
                    (variant) => String(variant.id) === selectedVariantId,
                  )?.nutrients?.length
                }
              >
                <Plus className="mr-2 size-4" />
                Agregar a la comida
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {manualFoodOpen && (
        <ManualFoodDialog
          initialName={foodSearch.trim()}
          groups={foodGroups}
          onClose={() => setManualFoodOpen(false)}
          onCreated={(food) => {
            setManualFoodOpen(false)
            setFoodGroup("all")
            setFoodSearch(food.name)
            void loadFoodDetails(food)
            toast({ title: "Alimento creado" })
          }}
        />
      )}
      {smaeFoodOpen && (
        <SmaeFoodDialog initialQuery={foodSearch} groups={foodGroups}
          onClose={() => setSmaeFoodOpen(false)}
          onManual={(name) => { setSmaeFoodOpen(false); setFoodSearch(name); setManualFoodOpen(true) }}
          onImported={(food) => {
            setSmaeFoodOpen(false); setFoodGroup("all"); setFoodSearch(food.name)
            void loadFoodDetails(food)
            toast({ title: "Alimento disponible en el catálogo" })
          }} />
      )}
    </>
  )
}

const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 2 })
const formatPreview = (value: number) => numberFormat.format(value)
const otherNutrients = [
  { label: "Fibra", code: "fiber_g", unit: "g" },
  { label: "Agua", code: "water_ml", unit: "ml" },
  { label: "Azúcares", code: "sugars_g", unit: "g" },
] as const

interface NutritionSummaryProps {
  calories: string
  mealCount: number
  macroTargets: {
    label: string
    code: PreviewNutrient
    percentage: number
    grams: number
    color: string
  }[] | null
  configLoading: boolean
  preview: NutritionPreview
}

function NutritionSummary({
  calories,
  mealCount,
  macroTargets,
  configLoading,
  preview,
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
              <span className="block text-xl font-semibold text-foreground">
                {preview.energy_kcal === null ? "Pendiente" : `${formatPreview(preview.energy_kcal)} kcal`}
              </span>
              Vista previa del catálogo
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
                  <p className="text-right text-xs text-muted-foreground">
                    {(() => {
                      const value = preview[macro.code]
                      return value === null ? "Aporte: pendiente" : `Aporte: ${formatPreview(value)} g`
                    })()}
                  </p>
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
            {otherNutrients.map(({ label, code, unit }) => (
              <div key={code} className="flex justify-between text-muted-foreground">
                <span>{label}</span>
                <span>{preview[code] === null ? "Pendiente" : `${formatPreview(preview[code]!)} ${unit}`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>
            {mealCount} comidas configuradas. Los valores pendientes requieren composición completa para todos los alimentos.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
