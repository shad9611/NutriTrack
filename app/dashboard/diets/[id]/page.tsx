"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { DietPlanView } from "@/components/diets/diet-plan-view"
import { useDiets } from "@/lib/diets-context"
import { Button } from "@/components/ui/button"

export default function DietDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { user, loading: authLoading } = useAuth()
  const { diets, loading: dietsLoading } = useDiets()
  const [diet, setDiet] = useState<any>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (!dietsLoading && params.id) {
      const found = diets.find((d) => d.id === params.id)
      setDiet(found)
    }
  }, [diets, dietsLoading, params.id])

  if (authLoading || dietsLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-4 text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!diet) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold">Plan no encontrado</h2>
          <p className="text-muted-foreground mt-2">El plan alimenticio que buscas no existe.</p>
          <Button onClick={() => router.push("/dashboard/diets")} className="mt-4">
            Volver a Planes
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <DietPlanView diet={diet} />
    </DashboardLayout>
  )
}
