"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"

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
  onCreated: (food: Food) => void
}

const nutrients = [
  { key: "energyKcal", label: "Energía (kcal)", max: 99999999 },
  { key: "proteinG", label: "Proteínas (g)", max: 100 },
  { key: "carbohydrateG", label: "Carbohidratos (g)", max: 100 },
  { key: "fatG", label: "Lípidos (g)", max: 100 },
] as const

export function ManualFoodDialog({ initialName, groups, onClose, onCreated }: Props) {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState("")
  const [group, setGroup] = useState("")
  const [values, setValues] = useState({ energyKcal: "", proteinG: "", carbohydrateG: "", fatG: "" })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || !group || nutrients.some(({ key }) => !values[key].trim())) {
      setError("Completa el nombre, el grupo y todos los valores nutricionales.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const food = await api.post<Food>("/foods", {
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        groupId: Number(group),
        energyKcal: Number(values.energyKcal),
        proteinG: Number(values.proteinG),
        carbohydrateG: Number(values.carbohydrateG),
        fatG: Number(values.fatG),
      })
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
          <DialogTitle>Dar de alta alimento</DialogTitle>
          <DialogDescription>Registra la composición disponible por cada 100 g del alimento.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="manual-food-name">Nombre del alimento</Label>
            <Input id="manual-food-name" name="foodName" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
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
            {nutrients.map(({ key, label, max }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`manual-${key}`}>{label}</Label>
                <Input id={`manual-${key}`} name={key} type="number" inputMode="decimal" min="0" max={max} step="0.000001" required value={values[key]} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} />
              </div>
            ))}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || !group}>{saving ? "Guardando…" : "Guardar alimento"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
