"use client"

import { useState } from "react"
import { useMealHistory } from "@/lib/meal-history-context"
import { usePatients } from "@/lib/patients-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Clock, User, Flame, Calendar, Edit, Trash2, History } from "lucide-react"
import { MealHistoryDialog } from "./meal-history-dialog"
import { MealChangeHistoryDialog } from "./meal-change-history-dialog"

export function MealHistoryList() {
  const { mealHistory, deleteMealHistory, loading, error } = useMealHistory()
  const { patients } = usePatients()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<string>("all")
  const [editingMeal, setEditingMeal] = useState<string | null>(null)
  const [viewingChanges, setViewingChanges] = useState<string | null>(null)

  const filteredMeals = mealHistory.filter((meal) => {
    const matchesSearch =
      meal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meal.foods.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesPatient = selectedPatient === "all" || meal.patientId === selectedPatient
    return matchesSearch && matchesPatient
  })

  const handleDelete = async (id: string) => {
    if (confirm("¿Estás seguro de eliminar esta comida del historial?")) {
      try {
        await deleteMealHistory(id)
      } catch (deleteError) {
        alert(
          deleteError instanceof Error
            ? deleteError.message
            : "No fue posible eliminar la comida",
        )
      }
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Buscar comidas..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={selectedPatient} onValueChange={setSelectedPatient}>
          <SelectTrigger className="sm:w-[200px]">
            <SelectValue placeholder="Todos los pacientes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los pacientes</SelectItem>
            {patients.map((patient) => (
              <SelectItem key={patient.id} value={String(patient.id)}>
                {patient.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Cargando historial de comidas...
        </p>
      ) : filteredMeals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No hay comidas en el historial</p>
            <p className="text-sm text-muted-foreground">Agrega comidas para poder reutilizarlas en tus planes</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMeals.map((meal) => (
            <Card key={meal.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{meal.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 text-xs">
                      <User className="h-3 w-3" />
                      {patients.find(
                        (patient) => String(patient.id) === meal.patientId,
                      )?.name || meal.patientName || "Paciente"}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {meal.time}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Alimentos:</span>
                    <p className="text-muted-foreground text-xs mt-1 line-clamp-2">{meal.foods}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span className="font-medium">{meal.calories} kcal</span>
                  </div>
                  {meal.lastModified && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      Modificado: {new Date(meal.lastModified).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 bg-transparent"
                    onClick={() => setEditingMeal(meal.id)}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Editar
                  </Button>
                  {meal.changes.length > 0 && (
                    <Button variant="outline" size="sm" onClick={() => setViewingChanges(meal.id)}>
                      <History className="h-3 w-3" />
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => handleDelete(meal.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editingMeal && (
        <MealHistoryDialog
          open={!!editingMeal}
          onOpenChange={(open) => !open && setEditingMeal(null)}
          mealId={editingMeal}
        />
      )}

      {viewingChanges && (
        <MealChangeHistoryDialog
          open={!!viewingChanges}
          onOpenChange={(open) => !open && setViewingChanges(null)}
          mealId={viewingChanges}
        />
      )}
    </div>
  )
}
