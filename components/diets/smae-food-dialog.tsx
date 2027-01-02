"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"

interface Group { id: number; name: string; parentId?: number | null }
interface Option { id: string; name: string; groupId: string | null; subgroupId: string | null }
interface Food { id: number; code: string; name: string; description: string | null; defaultUnit: string }
interface Portion { id: string; label: string; netWeightG: number; nutrients: Record<string, number> }
interface Preview { portions: Portion[]; localGroupId: number | null; importedFoodId: number | null }

interface Props {
  initialQuery: string
  groups: Group[]
  onClose: () => void
  onManual: (name: string) => void
  onImported: (food: Food) => void
}

export function SmaeFoodDialog({ initialQuery, groups, onClose, onManual, onImported }: Props) {
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [editions, setEditions] = useState<Option[]>([])
  const [sourceGroups, setSourceGroups] = useState<Option[]>([])
  const [sourceSubgroups, setSourceSubgroups] = useState<Option[]>([])
  const [edition, setEdition] = useState("")
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<Option[]>([])
  const [page, setPage] = useState(1)
  const [searched, setSearched] = useState(false)
  const [selected, setSelected] = useState<Option | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [portion, setPortion] = useState("")
  const [group, setGroup] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    void api.get<{ configured: boolean }>("/smae-catalog/status", options)
      .then(async (status) => {
        setConfigured(status.configured)
        if (status.configured) {
          const list = await api.get<Option[]>("/smae-catalog/editions", options)
          setEditions(list)
          if (list.length === 1) setEdition(list[0].id)
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "No fue posible consultar SMAE.")
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!edition) return
    const controller = new AbortController()
    void api.get<Option[]>(`/smae-catalog/food-groups?${new URLSearchParams({ editionId: edition })}`, { signal: controller.signal })
      .then(setSourceGroups).catch(() => { if (!controller.signal.aborted) setSourceGroups([]) })
    return () => controller.abort()
  }, [edition])

  useEffect(() => {
    if (!selected?.groupId) return
    const controller = new AbortController()
    void api.get<Option[]>(`/smae-catalog/food-subgroups?${new URLSearchParams({ groupId: selected.groupId })}`, { signal: controller.signal })
      .then(setSourceSubgroups).catch(() => { if (!controller.signal.aborted) setSourceSubgroups([]) })
    return () => controller.abort()
  }, [selected?.groupId])

  const search = async (event?: FormEvent, nextPage = 1) => {
    event?.preventDefault()
    if (!edition || !query.trim()) return
    setBusy(true); setError(null); setSelected(null); setPreview(null); setSearched(false)
    try {
      const params = new URLSearchParams({ editionId: edition, q: query.trim(), page: String(nextPage) })
      setResults(await api.get<Option[]>(`/smae-catalog/foods?${params}`))
      setPage(nextPage)
      setSearched(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible buscar en SMAE.")
    } finally { setBusy(false) }
  }

  const choose = async (food: Option) => {
    setSelected(food); setPreview(null); setPortion(""); setGroup(""); setBusy(true); setError(null)
    try {
      const params = new URLSearchParams({ editionId: edition })
      if (food.groupId) params.set("groupId", food.groupId)
      if (food.subgroupId) params.set("subgroupId", food.subgroupId)
      const data = await api.get<Preview>(`/smae-catalog/foods/${food.id}/preview?${params}`)
      setPreview(data)
      if (data.portions.length === 1) setPortion(data.portions[0].id)
      if (data.localGroupId) setGroup(String(data.localGroupId))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible consultar la composición.")
    } finally { setBusy(false) }
  }

  const importFood = async () => {
    if (!selected || !portion || !group) return
    setBusy(true); setError(null)
    try {
      const food = await api.post<Food>("/smae-catalog/foods/import", {
        editionId: edition, foodId: selected.id, portionId: portion, name: selected.name,
        ...(selected.groupId ? { groupId: selected.groupId } : {}),
        ...(selected.subgroupId ? { subgroupId: selected.subgroupId } : {}), localGroupId: Number(group),
      })
      onImported(food)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible importar el alimento.")
    } finally { setBusy(false) }
  }

  const useExisting = async () => {
    if (!preview?.importedFoodId) return
    setBusy(true); setError(null)
    try {
      onImported(await api.get<Food>(`/foods/${preview.importedFoodId}`))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible cargar el alimento local.")
    } finally { setBusy(false) }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose() }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buscar en SMAE</DialogTitle>
          <DialogDescription>Importa un alimento de una edición disponible o regístralo manualmente.</DialogDescription>
        </DialogHeader>
        {configured === null && !error && <p role="status">Consultando disponibilidad…</p>}
        {configured === false && <p className="text-sm text-muted-foreground">SMAE no está configurado. Puedes dar de alta el alimento manualmente.</p>}
        {configured && <form className="space-y-3" onSubmit={search}>
          <div className="space-y-2">
            <Label htmlFor="smae-edition">Edición SMAE</Label>
            <Select value={edition} onValueChange={(value) => { setEdition(value); setResults([]); setSelected(null); setPreview(null); setSearched(false) }}>
              <SelectTrigger id="smae-edition"><SelectValue placeholder="Selecciona edición" /></SelectTrigger>
              <SelectContent>{editions.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="smae-search">Nombre del alimento</Label>
            <Input id="smae-search" value={query} onChange={(event) => setQuery(event.target.value)} required maxLength={200} />
          </div>
          <Button type="submit" disabled={busy || !edition || !query.trim()}>Buscar</Button>
        </form>}
        {busy && <p role="status" className="text-sm text-muted-foreground">Consultando…</p>}
        {searched && !selected && (results.length ? <div className="max-h-48 space-y-1 overflow-y-auto">
          {results.map((food) => <Button key={food.id} type="button" variant="ghost" className="w-full justify-start" disabled={busy} onClick={() => void choose(food)}>{food.name}</Button>)}
        </div> : <p className="text-sm text-muted-foreground">No se encontraron resultados en SMAE.</p>)}
        {searched && !selected && (page > 1 || results.length === 20) && <div className="flex items-center gap-2">
          <Button type="button" variant="outline" disabled={busy || page <= 1} onClick={() => void search(undefined, page - 1)}>Anterior</Button>
          <span className="text-sm">Página {page}</span>
          <Button type="button" variant="outline" disabled={busy || results.length < 20} onClick={() => void search(undefined, page + 1)}>Siguiente</Button>
        </div>}
        {selected && preview && <div className="space-y-3 rounded-lg border p-3">
          <p className="font-medium">{selected.name}</p>
          {selected.groupId && <p className="text-sm text-muted-foreground">
            Grupo SMAE · {sourceGroups.find((item) => item.id === selected.groupId)?.name ?? selected.groupId}
            {selected.subgroupId ? ` · ${sourceSubgroups.find((item) => item.id === selected.subgroupId)?.name ?? selected.subgroupId}` : ""}
          </p>}
          {preview.importedFoodId ? <><p className="text-sm text-muted-foreground">Este alimento ya está en el catálogo local.</p><Button type="button" disabled={busy} onClick={() => void useExisting()}>Usar alimento local</Button></>
            : !preview.portions.length ? <p className="text-sm text-muted-foreground">No hay porciones con peso neto y composición completa disponible.</p>
            : <>
              <Label htmlFor="smae-portion">Porción de origen</Label>
              <Select value={portion} onValueChange={setPortion}>
                <SelectTrigger id="smae-portion"><SelectValue placeholder="Selecciona porción" /></SelectTrigger>
                <SelectContent>{preview.portions.map((item) => <SelectItem key={item.id} value={item.id}>{item.label} · {item.netWeightG} g</SelectItem>)}</SelectContent>
              </Select>
              <Label htmlFor="smae-group">Grupo local correspondiente</Label>
              <Select value={group} onValueChange={setGroup}>
                <SelectTrigger id="smae-group"><SelectValue placeholder="Selecciona grupo" /></SelectTrigger>
                <SelectContent>{groups.filter((item) => !groups.some((child) => child.parentId === item.id)).map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>{item.parentId ? `${groups.find((parent) => parent.id === item.parentId)?.name ?? "Grupo"} · ${item.name}` : item.name}</SelectItem>
                ))}</SelectContent>
              </Select>
              <Button type="button" disabled={busy || !portion || !group} onClick={() => void importFood()}>Importar alimento</Button>
            </>}
        </div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cerrar</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => onManual(selected?.name ?? query.trim())}>Alta manual</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
