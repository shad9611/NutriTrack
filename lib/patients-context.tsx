"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useAuth } from "./auth-context";
import type {
  NutritionConfigInput,
  Patient,
  PatientInput,
  PatientNutritionConfig,
} from "@/contracts/patients";
import { getPatientsFromResponse, toPatient } from "@/services/patients.mapper";
import { patientsService } from "@/services/patients.service";

export type {
  NutritionConfigInput,
  PatientNutritionConfig,
  Patient,
  PatientInput,
} from "@/contracts/patients";

interface PatientsContextType {
  patients: Patient[];
  loading: boolean;
  error: string | null;
  createPatient: (data: PatientInput) => Promise<void>;
  editPatient: (id: number, data: Partial<Patient>) => Promise<void>;
  removePatient: (id: number) => Promise<void>;
  getNutritionConfig: (patientId: number) => Promise<PatientNutritionConfig>;
  updateNutritionConfig: (
    patientId: number,
    data: NutritionConfigInput,
  ) => Promise<PatientNutritionConfig>;
}

const PatientsContext = createContext<PatientsContextType | undefined>(
  undefined,
);

export function PatientsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setPatients([]);
      setError(null);
      setLoading(false);
      return;
    }
    if (user.role === "client") {
      setPatients([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void patientsService
      .list()
      .then((result) => {
        if (!cancelled) {
          setPatients(getPatientsFromResponse(result).map(toPatient));
        }
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No fue posible cargar los pacientes",
        );
        console.error("Error al cargar los pacientes:", loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const createPatient = async (data: PatientInput) => {
    setError(null);

    try {
      const patient = await patientsService.create(data);
      setPatients((current) => [toPatient(patient), ...current]);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "No fue posible crear el paciente";

      setError(message);
      throw requestError;
    }
  };

  const editPatient = async (id: number, data: Partial<Patient>) => {
    setError(null);

    try {
      const patient = await patientsService.update(id, data);

      setPatients((current) =>
        current.map((item) => (item.id === id ? toPatient(patient) : item)),
      );
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "No fue posible actualizar el paciente";

      setError(message);
      throw requestError;
    }
  };

  const removePatient = async (id: number) => {
    setError(null);

    try {
      await patientsService.remove(id);

      setPatients((current) => current.filter((patient) => patient.id !== id));
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "No fue posible eliminar el paciente";

      setError(message);
      throw requestError;
    }
  };

  const getNutritionConfig = async (
    patientId: number,
  ): Promise<PatientNutritionConfig> => {
    return patientsService.getNutritionConfig(patientId);
  };

  const updateNutritionConfig = async (
    patientId: number,
    data: NutritionConfigInput,
  ): Promise<PatientNutritionConfig> => {
    return patientsService.updateNutritionConfig(patientId, data);
  };

  return (
    <PatientsContext.Provider
      value={{
        patients,
        loading,
        error,
        createPatient,
        editPatient,
        removePatient,
        getNutritionConfig,
        updateNutritionConfig,
      }}
    >
      {children}
    </PatientsContext.Provider>
  );
}

export function usePatients() {
  const context = useContext(PatientsContext);

  if (context === undefined) {
    throw new Error("usePatients must be used within a PatientsProvider");
  }

  return context;
}
