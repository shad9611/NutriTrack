"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import { useDiets } from "@/lib/diets-context"
import type { Diet } from "@/lib/diets-context"
import { usePatients } from "@/lib/patients-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Calendar, User, Edit } from "lucide-react"
import { DietDialog } from "./diet-dialog"

export function DietList() {
  const { diets, loading, error } = useDiets()
  const { patients } = usePatients()
  const [searchTerm, setSearchTerm] = useState("")
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingDiet, setEditingDiet] = useState<Diet | null>(null)

  const filteredDiets = diets.filter((diet) => {
    const patient = patients.find((p) => p.id === Number(diet.patientId))
    return (
      diet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient?.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  const handleEditDiet = (diet: Diet, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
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
            placeholder="Buscar planes..."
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
              const patient = patients.find((p) => p.id === Number(diet.patientId))
              return (
                <Link key={diet.id} href={`/dashboard/diets/${diet.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{diet.name}</CardTitle>
                        <div className="flex gap-2 items-center">
                          <Badge variant={diet.status === "active" ? "default" : "secondary"}>
                            {diet.status === "active"
                              ? "Activo"
                              : diet.status === "draft"
                                ? "Borrador"
                                : "Completado"}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => handleEditDiet(diet, e)}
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
                        <span>{patient?.name || "Sin asignar"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(diet.startDate).toLocaleDateString("es-ES")}</span>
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
                </Link>
              )
            })}
          </div>
        )}
      </div>

      <DietDialog open={editDialogOpen} onOpenChange={handleDialogClose} editingDiet={editingDiet} />
    </>
  )
}
