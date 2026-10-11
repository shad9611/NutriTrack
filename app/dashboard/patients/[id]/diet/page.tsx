
"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Utensils } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { usePatients } from "@/lib/patients-context";
import { PatientHeader } from "@/components/patients/patient-header";
import { PatientTabs } from "@/components/patients/patient-tabs";
import { PatientDietTab } from "@/components/patients/patient-diet-tab";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PatientDietPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const { user, loading: authLoading } = useAuth();
  const { patients, loading: patientsLoading } = usePatients();

  const patient = useMemo(
    () => patients.find((item) => String(item.id) === String(params.id)),
    [patients, params.id],
  );

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  if (authLoading || patientsLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 text-sm text-muted-foreground">
            Cargando plan alimenticio...
          </p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <Utensils className="h-10 w-10 text-muted-foreground" />

            <h1 className="text-xl font-semibold">
              Paciente no encontrado
            </h1>

            <p className="text-sm text-muted-foreground">
              No fue posible encontrar al paciente solicitado.
            </p>

            <Button
              onClick={() => router.push("/dashboard/patients")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a pacientes
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PatientHeader patient={patient} />

      <PatientTabs patient={patient} />

      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-primary/10 p-3">
          <Utensils className="h-6 w-6 text-primary" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Plan alimenticio
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Administra los planes alimenticios de {patient.name}.
          </p>
        </div>
      </div>

      <PatientDietTab patient={patient} />
    </div>
  );
}