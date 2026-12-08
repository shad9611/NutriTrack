import { api } from "@/lib/api";
import type {
  NutritionConfigInput,
  PatientInput,
  PatientNutritionConfig,
} from "@/contracts/patients";

export interface PatientApiResponse {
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

export interface PatientWriteInput {
  name: string;
  email: string;
  phone: string;
  age: string | number;
  gender: string;
  height?: string | number | null;
  weight?: string | number | null;
  objective?: string | null;
  medicalHistory?: string | null;
  allergies?: string | null;
  status?: "active" | "inactive";
  activeDietPlan?: boolean;
}

export type PatientsListResponse =
  | PatientApiResponse[]
  | {
      items: PatientApiResponse[];
    };

export const patientsService = {
  list(): Promise<PatientsListResponse> {
    return api.get<PatientsListResponse>("/patients");
  },

  create(
    input: PatientInput,
  ): Promise<PatientApiResponse> {
    return api.post<PatientApiResponse>("/patients", {
      ...input,
      height: input.height || undefined,
      weight: input.weight || undefined,
    });
  },

  update(
    id: number,
    input: Partial<PatientWriteInput>,
  ): Promise<PatientApiResponse> {
    return api.patch<PatientApiResponse>(`/patients/${id}`, {
      ...input,
      height: input.height || undefined,
      weight: input.weight || undefined,
    });
  },

  async remove(id: number): Promise<void> {
    await api.delete<void>(`/patients/${id}`);
  },

  getNutritionConfig(patientId: number): Promise<PatientNutritionConfig> {
    return api.get<PatientNutritionConfig>(
      `/patients/${patientId}/nutrition-config`,
    );
  },

  updateNutritionConfig(
    patientId: number,
    input: NutritionConfigInput,
  ): Promise<PatientNutritionConfig> {
    return api.put<PatientNutritionConfig>(
      `/patients/${patientId}/nutrition-config`,
      input,
    );
  },
};
