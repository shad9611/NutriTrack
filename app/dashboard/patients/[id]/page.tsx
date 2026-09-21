"use client"

import { Button } from "@/components/ui/button"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { PatientHeader } from "@/components/patients/patient-header"
import { PatientTabs } from "@/components/patients/patient-tabs"
import { usePatients } from "@/lib/patients-context"

export default function PatientDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { user, loading: authLoading } = useAuth()
  const { patients, loading: patientsLoading } = usePatients()
  const [patient, setPatient] = useState<any>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (!patientsLoading && params.id) {
      const found = patients.find((p) => p.id === Number(params.id))
      setPatient(found)
    }
  }, [patients, patientsLoading, params.id])

  if (authLoading || patientsLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-4 text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!patient) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold">Paciente no encontrado</h2>
          <p className="text-muted-foreground mt-2">El paciente que buscas no existe.</p>
          <Button onClick={() => router.push("/dashboard/patients")} className="mt-4">
            Volver a Pacientes
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PatientHeader patient={patient} />
        <PatientTabs patient={patient} />
      </div>
    </DashboardLayout>
  )
}
