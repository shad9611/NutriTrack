"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus, UtensilsCrossed, FileText } from "lucide-react"
import { PatientDialog } from "@/components/patients/patient-dialog"

export function QuickActions() {
  const router = useRouter()
  const [isPatientDialogOpen, setIsPatientDialogOpen] = useState(false)

  const actions = [
    {
      name: "Nuevo Paciente",
      icon: UserPlus,
      onClick: () => setIsPatientDialogOpen(true),
      color: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
    },
    {
      name: "Crear Plan",
      icon: UtensilsCrossed,
      onClick: () => router.push("/dashboard/diets"),
      color: "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400",
    },
    {
      name: "Ver Reportes",
      icon: FileText,
      onClick: () => router.push("/dashboard/reports"),
      color: "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400",
    },
  ]

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Acciones Rápidas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {actions.map((action) => (
            <Button
              key={action.name}
              variant="outline"
              className="w-full justify-start gap-3 bg-transparent"
              onClick={action.onClick}
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${action.color}`}>
                <action.icon className="h-4 w-4" />
              </div>
              {action.name}
            </Button>
          ))}
        </CardContent>
      </Card>

      <PatientDialog open={isPatientDialogOpen} onOpenChange={setIsPatientDialogOpen} />
    </>
  )
}
