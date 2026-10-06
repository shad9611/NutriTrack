"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PatientHeader } from "@/components/patients/patient-header";
import { PatientTabs } from "@/components/patients/patient-tabs";
import { RequirementsCalculation } from "@/components/requirements-calculation/calculates";
import { useAuth } from "@/lib/auth-context";
import {
  Patient,
  PatientNutritionConfig,
  usePatients,
} from "@/lib/patients-context";

export default function PatientRequirementsPage() {
  const router = useRouter();
  const params = useParams();

  const { user, loading: authLoading } = useAuth();

  const {
    patients,
    loading: patientsLoading,
    getNutritionConfig,
  } = usePatients();

  const [patient, setPatient] = useState<any>(null);
  const [config, setConfig] = useState<PatientNutritionConfig | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (patientsLoading || !params.id) return;

    const found = patients.find((patient) => patient.id === Number(params.id));

    setPatient(found ?? null);
  }, [patients, patientsLoading, params.id]);

  useEffect(() => {
    if (!patient) return;

    const loadNutritionConfig = async () => {
      try {
        const result = await getNutritionConfig(patient.id);

        setConfig(result);
      } catch (error) {
        console.error(
          "No fue posible cargar la configuración nutricional",
          error,
        );

        setConfig(null);
      }
    };

    void loadNutritionConfig();
  }, [patient, getNutritionConfig]);

  if (authLoading || patientsLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <DashboardLayout>
        <div className="py-12 text-center">
          <h2 className="text-2xl font-bold">Paciente no encontrado</h2>

          <Button
            onClick={() => router.push("/dashboard/patients")}
            className="mt-4"
          >
            Volver a Pacientes
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PatientHeader patient={patient} />
        <PatientTabs patient={patient} />

        <RequirementsCalculation patient={patient} nutritionConfig={config} />
      </div>
    </DashboardLayout>
  );
}
