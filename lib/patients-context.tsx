"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export interface Patient {
  id: number
  name: string
  email: string
  phone: string
  age: string
  gender: string
  height: string
  weight: string
  objective: string
  medicalHistory: string
  allergies: string
  status: "active" | "inactive"
  createdAt: string
  activeDietPlan?: boolean
}

type PatientInput = Omit<Patient, "id" | "createdAt">

interface PatientsContextType {
  patients: Patient[]
  loading: boolean
  error: string | null
  addPatient: (data: PatientInput) => Promise<void>
  updatePatient: (id: number, data: Partial<Patient>) => Promise<void>
  deletePatient: (id: number) => Promise<void>
}

const PatientsContext = createContext<PatientsContextType | undefined>(undefined)
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1"

type ApiResponse<T> = { success: true; data: T } | { success: false; message?: string | string[] }

function toPatient(patient: Omit<Patient, "age" | "height" | "weight"> & { age: number; height: string | null; weight: string | null }): Patient {
  return {
    ...patient,
    age: String(patient.age),
    height: patient.height ?? "",
    weight: patient.weight ?? "",
  }
}

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  })
  if (response.status === 204) return undefined as T
  const body = (await response.json().catch(() => undefined)) as ApiResponse<T> | undefined

  if (!response.ok || !body || !body.success) {
    const message = body && "message" in body ? body.message : "No fue posible comunicarse con el servidor"
    throw new Error(Array.isArray(message) ? message.join(", ") : message)
  }
  return body.data
}

export function PatientsProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadPatients = async () => {
      try {
        const result = await apiRequest<{ items: Array<Parameters<typeof toPatient>[0]> }>("/patients?limit=100")
        setPatients(result.items.map(toPatient))
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "No fue posible cargar los pacientes")
      } finally {
        setLoading(false)
      }
    }
    void loadPatients()
  }, [])

  const addPatient = async (data: PatientInput) => {
    setError(null)
    try {
      const patient = await apiRequest<Parameters<typeof toPatient>[0]>("/patients", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          height: data.height || undefined,
          weight: data.weight || undefined,
        }),
      })
      setPatients((current) => [toPatient(patient), ...current])
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "No fue posible crear el paciente"
      setError(message)
      throw requestError
    }
  }

  const updatePatient = async (id: number, data: Partial<Patient>) => {
    setError(null)
    try {
      const patient = await apiRequest<Parameters<typeof toPatient>[0]>(`/patients/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...data,
          height: data.height || undefined,
          weight: data.weight || undefined,
        }),
      })
      setPatients((current) => current.map((item) => (item.id === id ? toPatient(patient) : item)))
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "No fue posible actualizar el paciente"
      setError(message)
      throw requestError
    }
  }

  const deletePatient = async (id: number) => {
    setError(null)
    try {
      await apiRequest<void>(`/patients/${id}`, { method: "DELETE" })
      setPatients((current) => current.filter((patient) => patient.id !== id))
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "No fue posible eliminar el paciente"
      setError(message)
      throw requestError
    }
  }

  return (
    <PatientsContext.Provider value={{ patients, loading, error, addPatient, updatePatient, deletePatient }}>
      {children}
    </PatientsContext.Provider>
  )
}

export function usePatients() {
  const context = useContext(PatientsContext)
  if (context === undefined) {
    throw new Error("usePatients must be used within a PatientsProvider")
  }
  return context
}
