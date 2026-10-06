"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ArrowLeft, Edit, Trash2, Mail, Phone, Download } from "lucide-react";
import { PatientDialog } from "./patient-dialog";
import { usePatients } from "@/lib/patients-context";
import { useProgress } from "@/lib/progress-context";
import { generateProgressReportPDF } from "@/lib/pdf-generator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface PatientHeaderProps {
  patient: any;
}

export function PatientHeader({ patient }: PatientHeaderProps) {
  const router = useRouter();
  const { removePatient } = usePatients();
  const { getPatientProgress } = useProgress();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleDelete = async () => {
    try {
      await removePatient(patient.id);
      router.push("/dashboard/patients");
    } catch {
      alert("No fue posible eliminar el paciente. Intenta nuevamente.");
    }
  };

  const handleExportProgress = () => {
    setIsExporting(true);
    try {
      const progressData = getPatientProgress(patient.id);
      generateProgressReportPDF(patient, progressData);
    } catch (error) {
      console.error("Error al generar PDF:", error);
      alert("Error al generar el PDF. Por favor intenta nuevamente.");
    } finally {
      setIsExporting(false);
    }
  };

  const bmi =
    patient.height && patient.weight
      ? (
          Number.parseFloat(patient.weight) /
          Math.pow(Number.parseFloat(patient.height) / 100, 2)
        ).toFixed(1)
      : null;

  return (
    <>
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/dashboard/patients")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver a Pacientes
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <Avatar className="h-16 w-16">
              <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold text-2xl">
                {patient.name.charAt(0).toUpperCase()}
              </div>
            </Avatar>

            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{patient.name}</h1>
                <Badge
                  variant={
                    patient.status === "active" ? "default" : "secondary"
                  }
                >
                  {patient.status === "active" ? "Activo" : "Inactivo"}
                </Badge>
              </div>

              <div className="space-y-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {patient.email}
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {patient.phone}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleExportProgress}
              disabled={isExporting}
            >
              <Download className="h-4 w-4 mr-2" />
              {isExporting ? "Generando..." : "Reporte PDF"}
            </Button>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(true)}>
              <Edit className="h-4 w-4 mr-2" />
              Editar
            </Button>
            <Button
              variant="destructive"
              onClick={() => setIsDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Eliminar
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4 mt-6">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Edad</p>
            <p className="text-2xl font-bold mt-1">{patient.age} años</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Altura</p>
            <p className="text-2xl font-bold mt-1">
              {patient.height || "-"} cm
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Peso</p>
            <p className="text-2xl font-bold mt-1">
              {patient.weight || "-"} kg
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">IMC</p>
            <p className="text-2xl font-bold mt-1">{bmi || "-"}</p>
          </div>
        </div>
      </div>

      <PatientDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        patient={patient}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente al
              paciente y todos sus datos asociados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
