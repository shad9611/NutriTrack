
"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Scale,
  TrendingUp,
  ArrowLeft,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { usePatients } from "@/lib/patients-context";
import { useProgress } from "@/lib/progress-context";

import { PatientHeader } from "@/components/patients/patient-header";
import { PatientTabs } from "@/components/patients/patient-tabs";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function formatDate(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Fecha no disponible";
  }

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatWeight(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "Sin registrar";
  }

  const weight = Number(value);

  return Number.isFinite(weight) ? `${weight.toFixed(1)} kg` : "Sin registrar";
}

export default function PatientProgressPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const { user, loading: authLoading } = useAuth();
  const { patients, loading: patientsLoading } = usePatients();
  const {
    progressRecords,
    loading: progressLoading,
    error: progressError,
  } = useProgress();

  const patient = useMemo(
    () => patients.find((item) => String(item.id) === String(params.id)),
    [patients, params.id],
  );

  const records = useMemo(() => {
    return progressRecords
      .filter(
        (record) => String(record.patientId) === String(params.id),
      )
      .slice()
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
  }, [progressRecords, params.id]);

  const latestRecord = records[0];

  const oldestRecord = records[records.length - 1];

  const weightChange =
    latestRecord?.weight != null && oldestRecord?.weight != null
      ? Number(latestRecord.weight) - Number(oldestRecord.weight)
      : null;

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  if (authLoading || patientsLoading || progressLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 text-sm text-muted-foreground">
            Cargando progreso...
          </p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-semibold">
          Paciente no encontrado
        </h1>

        <Button
          className="mt-4"
          onClick={() => router.push("/dashboard/patients")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a pacientes
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PatientHeader patient={patient} />

      <PatientTabs patient={patient} />

      {progressError && (
        <p role="alert" className="text-sm text-destructive">
          {progressError}
        </p>
      )}

      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-primary/10 p-3">
          <Activity className="h-6 w-6 text-primary" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Progreso del paciente
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Evolución e historial de {patient.name}.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Peso actual registrado
            </CardTitle>
            <Scale className="h-4 w-4 text-primary" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">
              {latestRecord
                ? formatWeight(latestRecord.weight)
                : formatWeight(patient.weight)}
            </div>

            <p className="mt-1 text-xs text-muted-foreground">
              {latestRecord
                ? `Último registro: ${formatDate(latestRecord.date)}`
                : "Aún no hay registros de progreso"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Variación de peso
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>

          <CardContent>
            <div className="flex items-center gap-2 text-2xl font-bold">
              {weightChange === null ? (
                "—"
              ) : (
                <>
                  {weightChange > 0 ? (
                    <ArrowUpRight className="h-5 w-5" />
                  ) : weightChange < 0 ? (
                    <ArrowDownRight className="h-5 w-5" />
                  ) : null}

                  {weightChange > 0 ? "+" : ""}
                  {weightChange.toFixed(1)} kg
                </>
              )}
            </div>

            <p className="mt-1 text-xs text-muted-foreground">
              Diferencia entre los registros disponibles más reciente y más antiguo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Registros históricos
            </CardTitle>
            <CalendarDays className="h-4 w-4 text-primary" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">
              {records.length}
            </div>

            <p className="mt-1 text-xs text-muted-foreground">
              Mediciones registradas
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historial de progreso</CardTitle>
          <p className="text-sm text-muted-foreground">
            Consulta las mediciones registradas en orden cronológico inverso.
          </p>
        </CardHeader>

        <CardContent>
          {records.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="rounded-full bg-primary/10 p-4">
                <Scale className="h-8 w-8 text-primary" />
              </div>

              <h3 className="mt-4 font-semibold">
                Sin registros de progreso
              </h3>

              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Cuando registres una nueva medición para este paciente,
                aparecerá aquí su historial de evolución.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {records.map((record, index) => (
                <div
                  key={record.id ?? `${record.date}-${index}`}
                  className="relative rounded-xl border p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-primary/10 p-2">
                        <Scale className="h-5 w-5 text-primary" />
                      </div>

                      <div>
                        <p className="font-semibold">
                          {formatWeight(record.weight)}
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatDate(record.date)}
                        </p>
                      </div>
                    </div>

                    {index === 0 && (
                      <Badge>Último registro</Badge>
                    )}
                  </div>

                  {record.notes && (
                    <div className="mt-4 rounded-lg bg-muted/50 p-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Observaciones
                      </p>

                      <p className="mt-1 whitespace-pre-wrap text-sm">
                        {record.notes}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}