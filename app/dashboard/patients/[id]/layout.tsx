"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { PatientHeader } from "@/components/patients/patient-header";
import { PatientTabs } from "@/components/patients/patient-tabs";
import { useAuth } from "@/lib/auth-context";
import { usePatients } from "@/lib/patients-context";

export default function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { patients, loading: patientsLoading } = usePatients();
  const patient = patients.find(
    (item) => String(item.id) === String(params.id),
  );

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  if (authLoading || patientsLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 text-muted-foreground">Cargando paciente...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!patient) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-2xl font-bold">Paciente no encontrado</h2>
        <p className="mt-2 text-muted-foreground">
          No encontramos un paciente con el identificador solicitado.
        </p>
        <Link
          href="/dashboard/patients"
          className="mt-4 inline-block text-primary underline-offset-4 hover:underline"
        >
          Volver a pacientes
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PatientHeader patient={patient} />
      <PatientTabs patient={patient} />
      {children}
    </div>
  );
}
