import type { Patient } from "@/contracts/patients";
import type {
  PatientApiResponse,
  PatientsListResponse,
} from "./patients.service";

export function toPatient(patient: PatientApiResponse): Patient {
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

export function getPatientsFromResponse(
  response: PatientsListResponse,
): PatientApiResponse[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response.items)) {
    return response.items;
  }

  throw new Error("La respuesta de pacientes no tiene un formato reconocido");
}
