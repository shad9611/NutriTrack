"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus } from "lucide-react"
import { useProgress } from "@/lib/progress-context"

interface ProgressDialogProps {
  patientId: string
}

export function ProgressDialog({ patientId }: ProgressDialogProps) {
  const { addProgress } = useProgress()
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    weight: "",
    calories: "",
    satisfaction: "",
    notes: "",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    addProgress({
      patientId,
      weight: Number.parseFloat(formData.weight),
      calories: Number.parseInt(formData.calories),
      satisfaction: Number.parseInt(formData.satisfaction),
      notes: formData.notes,
      date: new Date().toISOString(),
    })

    setFormData({
      weight: "",
      calories: "",
      satisfaction: "",
      notes: "",
    })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Registrar Progreso
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Progreso</DialogTitle>
          <DialogDescription>Registra las mediciones y observaciones del paciente</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="weight">Peso (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                placeholder="70.5"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="calories">Calorías consumidas</Label>
              <Input
                id="calories"
                type="number"
                placeholder="2000"
                value={formData.calories}
                onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="satisfaction">Nivel de satisfacción (1-10)</Label>
              <Input
                id="satisfaction"
                type="number"
                min="1"
                max="10"
                placeholder="8"
                value={formData.satisfaction}
                onChange={(e) => setFormData({ ...formData, satisfaction: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notas (opcional)</Label>
              <Textarea
                id="notes"
                placeholder="Observaciones sobre el progreso del paciente..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
