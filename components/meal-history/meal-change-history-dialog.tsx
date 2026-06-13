"use client"

import { useMealHistory } from "@/lib/meal-history-context"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, FileText, User } from "lucide-react"

interface MealChangeHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mealId: string
}

export function MealChangeHistoryDialog({ open, onOpenChange, mealId }: MealChangeHistoryDialogProps) {
  const { mealHistory } = useMealHistory()
  const meal = mealHistory.find((m) => m.id === mealId)

  if (!meal) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Historial de Cambios</DialogTitle>
          <DialogDescription>Registro de modificaciones de: {meal.name}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {meal.changes.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No hay cambios registrados para esta comida</p>
          ) : (
            meal.changes.map((change, index) => (
              <Card key={index}>
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <Badge variant="outline">{change.reason}</Badge>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {new Date(change.date).toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-sm">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Descripción:</span>
                    </div>
                    <p className="text-sm text-muted-foreground pl-5">{change.description}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground pl-5">
                    <User className="h-3 w-3" />
                    Modificado por: {change.modifiedBy}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
