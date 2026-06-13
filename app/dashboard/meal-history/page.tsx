"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { MealHistoryList } from "@/components/meal-history/meal-history-list"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { MealHistoryDialog } from "@/components/meal-history/meal-history-dialog"

export default function MealHistoryPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-4 text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Historial de Comidas</h1>
            <p className="text-muted-foreground mt-1">Gestiona y reutiliza las comidas de tus pacientes</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Agregar Comida
          </Button>
        </div>

        <MealHistoryList />
        <MealHistoryDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </div>
    </DashboardLayout>
  )
}
