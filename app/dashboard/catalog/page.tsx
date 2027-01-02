"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Pencil, Plus, Search, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { ManualFoodDialog } from "@/components/diets/manual-food-dialog"
import { SmaeFoodDialog } from "@/components/diets/smae-food-dialog"
import { useAuth } from "@/lib/auth-context"
import { api } from "@/lib/api"
import type { CatalogFood as Food, CatalogFoodDetails as FoodDetails, CatalogGroup as Group } from "@/lib/food-catalog"

const nutrientLabels: Record<string, string> = {
  energy_kcal: "Energía", protein_g: "Proteínas", carbohydrate_g: "Carbohidratos", fat_g: "Lípidos",
}
const PAGE_SIZE = 20

export default function FoodCatalogPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [foods, setFoods] = useState<Food[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [smaeOpen, setSmaeOpen] = useState(false)
  const [manualName, setManualName] = useState("")
  const [selected, setSelected] = useState<Food | null>(null)
  const [details, setDetails] = useState<FoodDetails | null>(null)
  const [editing, setEditing] = useState<FoodDetails | null>(null)
  const [deleting, setDeleting] = useState<FoodDetails | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!loading && !user) router.push("/login")
  }, [loading, user, router])

  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    void api.get<Group[]>("/food-groups", { signal: controller.signal })
      .then(setGroups).catch(() => {})
    return () => controller.abort()
  }, [user])

  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    setBusy(true)
    setError(null)
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      if (search.trim()) params.set("search", search.trim())
      void api.get<{ items: Food[]; total: number }>(`/foods?${params}`, { signal: controller.signal })
        .then((result) => { setFoods(result.items); setTotal(result.total) })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "No fue posible cargar el catálogo.")
        })
        .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    }, 250)
    return () => { controller.abort(); window.clearTimeout(timeout) }
  }, [user, search, page, revision])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    setDetails(null)
    setDetailError(null)
    void api.get<FoodDetails>(`/foods/${selected.id}`, { signal: controller.signal })
      .then(setDetails)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setDetailError(cause instanceof Error ? cause.message : "No fue posible cargar el alimento.")
      })
    return () => controller.abort()
  }, [selected])

  if (loading || !user) return <p role="status">Cargando…</p>

  const removeFood = async () => {
    if (!deleting) return
    setDeleteBusy(true); setDeleteError(null)
    try {
      await api.delete(`/foods/${deleting.id}`)
      setDeleting(null); setPage(1); setRevision((value) => value + 1)
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : "No fue posible eliminar el alimento.")
    } finally { setDeleteBusy(false) }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Catálogo de alimentos</h1>
          <p className="mt-1 text-muted-foreground">Consulta y registra alimentos para usarlos en los planes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setSmaeOpen(true)}>Buscar en SMAE</Button>
          <Button onClick={() => { setManualName(search.trim()); setCreateOpen(true) }}><Plus className="mr-2 size-4" />Nuevo alimento</Button>
        </div>
      </div>
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" aria-label="Buscar alimentos" placeholder="Buscar alimentos…" maxLength={200} value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
      </div>
      <div aria-live="polite" className="space-y-2">
        {busy ? <p role="status" className="rounded-lg border p-6 text-muted-foreground">Cargando alimentos…</p>
          : error ? <div className="space-y-2 rounded-lg border p-6"><p role="alert" className="text-destructive">{error}</p><Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>
          : foods.length === 0 ? <p className="rounded-lg border p-6 text-muted-foreground">No hay alimentos para mostrar. Puedes registrar uno nuevo.</p>
          : foods.map((food) => (
            <button key={food.id} type="button" className="block w-full rounded-lg border bg-card p-4 text-left hover:bg-accent focus-visible:outline focus-visible:outline-2" onClick={() => setSelected(food)}>
              <span className="block font-medium">{food.name}</span>
              {food.description && <span className="block text-sm text-muted-foreground">{food.description}</span>}
            </button>
          ))}
      </div>
      {!busy && !error && total > PAGE_SIZE && (
        <div className="flex items-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</Button>
          <span className="text-sm">Página {page} de {Math.ceil(total / PAGE_SIZE)}</span>
          <Button variant="outline" disabled={page * PAGE_SIZE >= total} onClick={() => setPage((value) => value + 1)}>Siguiente</Button>
        </div>
      )}
      {createOpen && <ManualFoodDialog initialName={manualName} groups={groups} onClose={() => setCreateOpen(false)}
        onCreated={(food) => { setCreateOpen(false); setSearch(food.name); setPage(1); setRevision((value) => value + 1) }} />}
      {smaeOpen && <SmaeFoodDialog initialQuery={search} groups={groups} onClose={() => setSmaeOpen(false)}
        onManual={(name) => { setSmaeOpen(false); setManualName(name); setCreateOpen(true) }}
        onImported={(food) => { setSmaeOpen(false); setSearch(food.name); setPage(1); setRevision((value) => value + 1) }} />}
      {editing && <ManualFoodDialog initialName={editing.name} initialFood={editing} groups={groups}
        onClose={() => setEditing(null)} onCreated={(food) => {
          setEditing(null); setSearch(food.name); setPage(1); setRevision((value) => value + 1)
        }} />}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{selected?.name}</DialogTitle><DialogDescription>Composición del alimento</DialogDescription></DialogHeader>
          {detailError ? <p role="alert" className="text-destructive">{detailError}</p>
            : !details ? <p role="status">Cargando composición…</p>
            : <div className="space-y-4">
              {details.groups.length > 0 && <p className="text-sm text-muted-foreground">{details.groups.map((group) => group.name).join(", ")}</p>}
              <p className="text-sm font-medium">{details.foodType === "prepared" ? "Comida preparada" : "Alimento o ingrediente"}</p>
              {details.description && <p className="text-sm">{details.description}</p>}
              {details.specifications && <div><h2 className="font-semibold">Especificaciones</h2><p className="whitespace-pre-wrap text-sm">{details.specifications}</p></div>}
              {details.variants.map((variant) => <div key={variant.id} className="space-y-2">
                <h2 className="font-semibold">{variant.name}</h2>
                {variant.preparation && <p className="text-sm">Método · {variant.preparation}</p>}
                {variant.edibleState && <p className="text-sm">Estado · {variant.edibleState}</p>}
                {variant.preparationInstructions && <div><h3 className="font-medium">Modo de preparación</h3><p className="whitespace-pre-wrap text-sm">{variant.preparationInstructions}</p></div>}
                {variant.portions.map((portion) => <p key={portion.id} className="text-sm text-muted-foreground">{portion.name} · {Number(portion.gramsEquivalent)} g</p>)}
                {variant.nutrients.length === 0 ? <p className="text-sm text-muted-foreground">Sin composición registrada.</p> : variant.nutrients.map((nutrient, index) => (
                  <p key={`${nutrient.nutrientCode}-${nutrient.sourceName}-${index}`} className="text-sm">
                    {nutrientLabels[nutrient.nutrientCode] ?? nutrient.nutrientCode} · {Number(nutrient.amount)} {nutrient.nutrientUnit} por {Number(nutrient.basisQuantity)} {nutrient.basisUnit} · {nutrient.sourceName}
                  </p>
                ))}
              </div>)}
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => { setEditing(details); setSelected(null) }}><Pencil className="mr-2 size-4" />Editar</Button>
                <Button variant="destructive" onClick={() => { setDeleting(details); setDeleteError(null); setSelected(null) }}><Trash2 className="mr-2 size-4" />Eliminar</Button>
              </div>
            </div>}
        </DialogContent>
      </Dialog>
      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open && !deleteBusy) setDeleting(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Eliminar {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>El alimento dejará de aparecer en el catálogo. Si está vinculado a un plan, se conservará.</AlertDialogDescription></AlertDialogHeader>
          {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={deleteBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={deleteBusy} onClick={(event) => { event.preventDefault(); void removeFood() }}>{deleteBusy ? "Eliminando…" : "Eliminar alimento"}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
