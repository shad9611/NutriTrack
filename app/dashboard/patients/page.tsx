"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { PatientList } from "@/components/patients/patient-list"
import { PatientDialog } from "@/components/patients/patient-dialog"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default function PatientsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  useEffect(() => {
    const fromDietForm = searchParams.get("from") === "diet-form"
    if (fromDietForm) {
      setIsDialogOpen(true)
    }
  }, [searchParams])

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open)
    if (!open && searchParams.get("from") === "diet-form") {
      router.push("/dashboard/diets?open-form=true")
    }
  }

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
            <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
            <p className="text-muted-foreground mt-1">Gestiona tu lista de pacientes</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Paciente
          </Button>
        </div>

        <PatientList />
        <PatientDialog open={isDialogOpen} onOpenChange={handleDialogChange} />
      </div>
    </DashboardLayout>
  )
}
