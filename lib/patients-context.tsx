"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { api } from "./api";
import { useAuth } from "./auth-context";

export interface Patient {
  id: number;
  name: string;
  email: string;
  phone: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  objective: string;
  medicalHistory: string;
  allergies: string;
  status: "active" | "inactive";
  createdAt: string;
  activeDietPlan?: boolean;
}

export interface PatientNutritionConfig {
  id: number;
  patientId: number;
  proteinPercentage: number;
  carbohydratePercentage: number;
  fatPercentage: number;
  waterMlPerKg: number;
  fiberGramsPer1000Kcal: number;
  energyAdjustmentType: "fixed" | "percentage";
  energyAdjustmentValue: number;
  createdAt: string;
  updatedAt: string;
}

interface PatientResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  height: string | null;
  weight: string | null;
  objective: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  status: "active" | "inactive";
  createdAt: string;
  activeDietPlan?: boolean;
}

type PatientsListResponse =
  | PatientResponse[]
  | {
      items: PatientResponse[];
    };

export interface NutritionConfigInput {
  proteinPercentage: number;
  carbohydratePercentage: number;
  fatPercentage: number;
  waterMlPerKg: number;
  fiberGramsPer1000Kcal: number;
  energyAdjustmentType: "fixed" | "percentage";
  energyAdjustmentValue: number;
}

type PatientInput = Omit<Patient, "id" | "createdAt">;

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

function toPatient(patient: PatientResponse): Patient {
  return {
    ...patient,
    age: String(patient.age),
    height: patient.height ?? "",
    weight: patient.weight ?? "",
    objective: patient.objective ?? "",
    medicalHistory: patient.medicalHistory ?? "",
    allergies: patient.allergies ?? "",
  };
}

function getPatientsFromResponse(response: PatientsListResponse): PatientResponse[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response.items)) {
    return response.items;
  }

  throw new Error("La respuesta de pacientes no tiene un formato reconocido");
}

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

    let cancelled = false;
    setLoading(true);
    setError(null);

    void api
      .get<PatientsListResponse>("/patients")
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
  }, [authLoading, user?.id]);

  const createPatient = async (data: PatientInput) => {
    setError(null);

    try {
      const patient = await api.post<PatientResponse>("/patients", {
        ...data,
        height: data.height || undefined,
        weight: data.weight || undefined,
      });
      console.log(patient)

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
      const patient = await api.patch<PatientResponse>(`/patients/${id}`, {
        ...data,
        height: data.height || undefined,
        weight: data.weight || undefined,
      });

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
      await api.delete<void>(`/patients/${id}`);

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
    return api.get<PatientNutritionConfig>(
      `/patients/${patientId}/nutrition-config`,
    );
  };

  const updateNutritionConfig = async (
    patientId: number,
    data: NutritionConfigInput,
  ): Promise<PatientNutritionConfig> => {
    return api.put<PatientNutritionConfig>(
      `/patients/${patientId}/nutrition-config`,
      data,
    );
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
