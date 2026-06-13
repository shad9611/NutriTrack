"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { DietList } from "@/components/diets/diet-list"
import { DietDialog } from "@/components/diets/diet-dialog"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default function DietsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  useEffect(() => {
    const shouldOpenForm = searchParams.get("open-form") === "true"
    if (shouldOpenForm) {
      setIsDialogOpen(true)
      // Clean up URL
      router.replace("/dashboard/diets")
    }
  }, [searchParams, router])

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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Planes Alimenticios</h1>
            <p className="text-muted-foreground mt-1">Crea y gestiona planes nutricionales personalizados</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Plan
          </Button>
        </div>

        <DietList />
        <DietDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
      </div>
    </DashboardLayout>
  )
}
