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

export interface NutritionConfigInput {
  proteinPercentage: number;
  carbohydratePercentage: number;
  fatPercentage: number;
  waterMlPerKg: number;
  fiberGramsPer1000Kcal: number;
  energyAdjustmentType: "fixed" | "percentage";
  energyAdjustmentValue: number;
}

export type PatientInput = Omit<Patient, "id" | "createdAt">;
