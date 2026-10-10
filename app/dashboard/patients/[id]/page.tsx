
"use client"

import { useEffect, useMemo } from "react"
import { useRouter, useParams } from "next/navigation"
import {
  UserRound,
  Mail,
  Phone,
  Calendar,
  Ruler,
  Weight,
  Target,
  HeartPulse,
  AlertTriangle,
  ClipboardList,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { PatientHeader } from "@/components/patients/patient-header"
import { PatientTabs } from "@/components/patients/patient-tabs"
import { useAuth } from "@/lib/auth-context"
import { usePatients } from "@/lib/patients-context"

function InfoCard({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary" />
        <h2 className="font-semibold">{title}</h2>
      </div>

      <div className="space-y-4">{children}</div>
    </section>
  )
}

function InfoField({
  label,
  value,
}: {
  label: string
  value: string | number | null | undefined
}) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 break-words font-medium">
        {value !== null && value !== undefined && value !== ""
          ? value
          : "Sin registrar"}
      </p>
    </div>
  )
}

export default function PatientDetailPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()

  const { user, loading: authLoading } = useAuth()
  const { patients, loading: patientsLoading } = usePatients()

  const patient = useMemo(
    () => patients.find((p) => String(p.id) === String(params.id)),
    [patients, params.id],
  )

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login")
    }
  }, [user, authLoading, router])

  if (authLoading || patientsLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 text-muted-foreground">Cargando paciente...</p>
        </div>
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="py-12 text-center">
        <UserRound className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />

        <h2 className="text-2xl font-bold">Paciente no encontrado</h2>

        <p className="mt-2 text-muted-foreground">
          No encontramos un paciente con el identificador solicitado.
        </p>

        <Button
          onClick={() => router.push("/dashboard/patients")}
          className="mt-4"
        >
          Volver a pacientes
        </Button>
      </div>
    )
  }

  const genderLabels: Record<string, string> = {
    female: "Femenino",
    male: "Masculino",
    other: "Otro",
  }

  return (
    <div className="space-y-6">
      <PatientHeader patient={patient} />
      <PatientTabs patient={patient} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Información general
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Consulta los datos personales y clínicos del paciente.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <InfoCard title="Datos personales" icon={UserRound}>
          <InfoField label="Nombre completo" value={patient.name} />
          <InfoField label="Correo electrónico" value={patient.email} />
          <InfoField label="Teléfono" value={patient.phone} />
          <InfoField
            label="Edad"
            value={patient.age != null ? `${patient.age} años` : null}
          />
          <InfoField
            label="Sexo"
            value={genderLabels[String(patient.gender)] ?? patient.gender}
          />
        </InfoCard>

        <InfoCard title="Datos antropométricos" icon={Weight}>
          <InfoField
            label="Peso actual"
            value={patient.weight != null ? `${patient.weight} kg` : null}
          />
          <InfoField
            label="Estatura"
            value={patient.height != null ? `${patient.height} cm` : null}
          />
          <InfoField
            label="IMC"
            value={
              patient.weight != null &&
              patient.height != null &&
              Number(patient.height) > 0 &&
              Number(patient.weight) > 0
                ? (
                    Number(patient.weight) /
                    (Number(patient.height) / 100) ** 2
                  ).toFixed(1)
                : null
            }
          />
        </InfoCard>

        <InfoCard title="Objetivo nutricional" icon={Target}>
          <InfoField label="Objetivo" value={patient.objective} />
          <p className="text-sm text-muted-foreground">
            Los requerimientos energéticos y de macronutrientes se consultan
            en la sección de requerimientos.
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              router.push(`/dashboard/patients/${patient.id}/requirements`)
            }
          >
            Ver requerimientos
          </Button>
        </InfoCard>

        <InfoCard title="Antecedentes médicos" icon={HeartPulse}>
          <InfoField
            label="Historial clínico"
            value={patient.medicalHistory}
          />
        </InfoCard>

        <InfoCard title="Alergias" icon={AlertTriangle}>
          <InfoField label="Alergias registradas" value={patient.allergies} />
        </InfoCard>

        <InfoCard title="Plan alimenticio" icon={ClipboardList}>
          <p className="text-sm text-muted-foreground">
            Consulta o administra el plan alimenticio asignado al paciente.
          </p>
          <Button
            className="w-full"
            onClick={() => router.push(`/dashboard/patients/${patient.id}/diet`)}
          >
            Ver plan alimenticio
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              router.push(`/dashboard/patients/${patient.id}/progress`)
            }
          >
            Consultar progreso
          </Button>
        </InfoCard>
      </div>
    </div>
  )
}
