"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"
import { compositionPer100g, nutrientFields, type CatalogFood, type CatalogFoodDetails } from "@/lib/food-catalog"

interface Food {
  id: number
  code: string
  name: string
  description: string | null
  defaultUnit: string
}

interface Props {
  initialName: string
  groups: { id: number; name: string; parentId?: number | null }[]
  onClose: () => void
  onCreated: (food: CatalogFood) => void
  initialFood?: CatalogFoodDetails
}

export function ManualFoodDialog({ initialName, groups, onClose, onCreated, initialFood }: Props) {
  const variant = initialFood?.variants[0]
  const initialPortion = variant?.portions.find((portion) => portion.isDefault)
  const [name, setName] = useState(initialFood?.name ?? initialName)
  const [description, setDescription] = useState(initialFood?.description ?? "")
  const [group, setGroup] = useState(initialFood?.groups[0] ? String(initialFood.groups[0].id) : "")
  const [foodType, setFoodType] = useState<"ingredient" | "prepared">(initialFood?.foodType ?? "ingredient")
  const [specifications, setSpecifications] = useState(initialFood?.specifications ?? "")
  const [method, setMethod] = useState(variant?.preparation ?? "")
  const [instructions, setInstructions] = useState(variant?.preparationInstructions ?? "")
  const [edibleState, setEdibleState] = useState(variant?.edibleState ?? "")
  const [portionName, setPortionName] = useState(initialPortion?.name ?? "")
  const [portionGrams, setPortionGrams] = useState(initialPortion?.gramsEquivalent ? String(Number(initialPortion.gramsEquivalent)) : "")
  const [portionEdited, setPortionEdited] = useState(false)
  const [nutritionEdited, setNutritionEdited] = useState(false)
  const [values, setValues] = useState(() => variant ? compositionPer100g(variant.nutrients) : { energyKcal: "", proteinG: "", carbohydrateG: "", fatG: "" })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const writeNutrition = !initialFood || nutritionEdited
    if (!name.trim() || !group || (writeNutrition && nutrientFields.some(({ key }) => !values[key].trim()))) {
      setError("Completa el nombre, el grupo y todos los valores nutricionales.")
      return
    }
    if ((!initialFood || portionEdited) && Boolean(portionName.trim()) !== Boolean(portionGrams.trim())) {
      setError("Indica el nombre y el peso de la porción, o deja ambos vacíos.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        groupId: Number(group),
        foodType, specifications: specifications.trim(), preparationMethod: method.trim(),
        preparationInstructions: instructions.trim(), edibleState: edibleState.trim(),
        ...(writeNutrition ? { energyKcal: Number(values.energyKcal), proteinG: Number(values.proteinG), carbohydrateG: Number(values.carbohydrateG), fatG: Number(values.fatG) } : {}),
        ...((!initialFood || portionEdited) && portionName.trim() && portionGrams.trim() ? { portionName: portionName.trim(), portionGrams: Number(portionGrams) } : {}),
        ...(initialFood && initialPortion && portionEdited && !portionName.trim() && !portionGrams.trim() ? { removePortion: true } : {}),
      }
      const food = initialFood
        ? await api.patch<Food>(`/foods/${initialFood.id}`, payload)
        : await api.post<Food>("/foods", payload)
      onCreated(food)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible guardar el alimento.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initialFood ? "Editar alimento" : "Dar de alta alimento"}</DialogTitle>
          <DialogDescription>Configura el alimento, su preparación y su composición por cada 100 g.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="manual-food-name">Nombre del alimento</Label>
            <Input id="manual-food-name" name="foodName" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="food-type">Tipo de alimento</Label>
            <Select value={foodType} onValueChange={(value: "ingredient" | "prepared") => setFoodType(value)}>
              <SelectTrigger id="food-type"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ingredient">Alimento o ingrediente</SelectItem><SelectItem value="prepared">Comida preparada</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="food-specifications">Especificaciones</Label>
            <Textarea id="food-specifications" maxLength={2000} value={specifications} onChange={(event) => setSpecifications(event.target.value)} placeholder="Marca, variedad o características…" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="food-method">Método de preparación</Label>
            <Input id="food-method" maxLength={200} value={method} onChange={(event) => setMethod(event.target.value)} placeholder="Cocido, al horno…" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="food-edible">Estado o parte comestible</Label>
            <Input id="food-edible" maxLength={100} value={edibleState} onChange={(event) => setEdibleState(event.target.value)} placeholder="Sin cáscara…" />
          </div>
          {foodType === "prepared" && <div className="space-y-2">
            <Label htmlFor="food-instructions">Modo de preparación</Label>
            <Textarea id="food-instructions" maxLength={4000} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Describe los pasos de preparación…" />
          </div>}
          <div className="space-y-2">
            <Label htmlFor="manual-food-description">Descripción opcional</Label>
            <Input id="manual-food-description" name="description" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          {groups.length > 0 ? (
            <div className="space-y-2">
              <Label htmlFor="manual-food-group">Grupo o subgrupo</Label>
              <Select value={group} onValueChange={setGroup}>
                <SelectTrigger id="manual-food-group"><SelectValue placeholder="Selecciona un grupo" /></SelectTrigger>
                <SelectContent>
                  {groups.filter((item) => !groups.some((child) => child.parentId === item.id)).map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.parentId ? `${groups.find((parent) => parent.id === item.parentId)?.name ?? "Grupo"} · ${item.name}` : item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : <p role="alert" className="text-sm text-destructive">No hay grupos disponibles. Revisa que las migraciones estén aplicadas.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {nutrientFields.map(({ key, label, max }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`manual-${key}`}>{label}</Label>
                <Input id={`manual-${key}`} name={key} type="number" inputMode="decimal" min="0" max={max} step="0.000001" required={!initialFood || nutritionEdited} value={values[key]} onChange={(event) => { setNutritionEdited(true); setValues((current) => ({ ...current, [key]: event.target.value })) }} />
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="portion-name">Nombre de porción (opcional)</Label>
              <Input id="portion-name" value={portionName} maxLength={150} onChange={(event) => { setPortionEdited(true); setPortionName(event.target.value) }} placeholder="Una taza…" /></div>
            <div className="space-y-2"><Label htmlFor="portion-grams">Peso de la porción (g)</Label>
              <Input id="portion-grams" type="number" min="0.001" max="999999999.999" step="0.001" value={portionGrams} onChange={(event) => { setPortionEdited(true); setPortionGrams(event.target.value) }} /></div>
          </div>
          {initialFood && nutritionEdited && <p className="text-sm text-muted-foreground">Los valores editados se guardarán como captura manual. Se conservará la composición de origen.</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || !group}>{saving ? "Guardando…" : initialFood ? "Guardar cambios" : "Guardar alimento"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
