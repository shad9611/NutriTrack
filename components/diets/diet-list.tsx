"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useDiets, type Diet } from "@/lib/diets-context"
import { usePatients } from "@/lib/patients-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Calendar, User, Edit } from "lucide-react"
import { DietDialog } from "./diet-dialog"
import { DietStatusBadge } from "./diet-status-badge"

function formatDietDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`)
  return Number.isNaN(date.getTime())
    ? "Fecha sin definir"
    : new Intl.DateTimeFormat("es-ES", { timeZone: "UTC" }).format(date)
}

export function DietList() {
  const { diets, loading, error } = useDiets()
  const { patients } = usePatients()
  const [searchTerm, setSearchTerm] = useState("")
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingDiet, setEditingDiet] = useState<Diet | null>(null)

  const patientNames = useMemo(
    () => new Map(patients.map((patient) => [String(patient.id), patient.name])),
    [patients],
  )
  const search = searchTerm.trim().toLocaleLowerCase("es")
  const filteredDiets = diets.filter((diet) =>
    diet.name.toLocaleLowerCase("es").includes(search) ||
    (patientNames.get(diet.patientId) ?? "").toLocaleLowerCase("es").includes(search),
  )

  const handleEditDiet = (diet: Diet) => {
    setEditingDiet(diet)
    setEditDialogOpen(true)
  }

  const handleDialogClose = (open: boolean) => {
    setEditDialogOpen(open)
    if (!open) {
      setEditingDiet(null)
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="diet-search"
            aria-label="Buscar planes"
            autoComplete="off"
            placeholder="Buscar planes…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Cargando planes alimenticios...
          </p>
        ) : filteredDiets.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground">No se encontraron planes alimenticios</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDiets.map((diet) => {
              const patientName = patientNames.get(diet.patientId)
              return (
                  <Card key={diet.id} className="h-full transition-shadow hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="min-w-0 break-words text-lg">
                          <Link className="rounded-sm hover:underline focus-visible:outline focus-visible:outline-2" href={`/dashboard/diets/${diet.id}`}>
                            {diet.name}
                          </Link>
                        </CardTitle>
                        <div className="flex gap-2 items-center">
                          <DietStatusBadge status={diet.status} />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEditDiet(diet)}
                            aria-label={`Editar ${diet.name}`}
                            title="Editar plan"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>{patientName || "Sin asignar"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{formatDietDate(diet.startDate)}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <Badge variant="outline" className="text-xs">
                          {diet.calories} kcal
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {diet.meals.length} comidas
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
              )
            })}
          </div>
        )}
      </div>

      <DietDialog open={editDialogOpen} onOpenChange={handleDialogClose} editingDiet={editingDiet} />
    </>
  )
}
