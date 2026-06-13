"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface Patient {
  id: string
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

interface PatientsContextType {
  patients: Patient[]
  loading: boolean
  addPatient: (data: Omit<Patient, "id" | "createdAt">) => void
  updatePatient: (id: string, data: Partial<Patient>) => void
  deletePatient: (id: string) => void
}

const PatientsContext = createContext<PatientsContextType | undefined>(undefined)

export function PatientsProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedPatients = localStorage.getItem("patients")
    if (storedPatients) {
      setPatients(JSON.parse(storedPatients))
    }
    setLoading(false)
  }, [])

  const savePatients = (newPatients: Patient[]) => {
    setPatients(newPatients)
    localStorage.setItem("patients", JSON.stringify(newPatients))
  }

  const addPatient = (data: Omit<Patient, "id" | "createdAt">) => {
    const newPatient: Patient = {
      ...data,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }
    savePatients([...patients, newPatient])
  }

  const updatePatient = (id: string, data: Partial<Patient>) => {
    const updatedPatients = patients.map((p) => (p.id === id ? { ...p, ...data } : p))
    savePatients(updatedPatients)
  }

  const deletePatient = (id: string) => {
    const filteredPatients = patients.filter((p) => p.id !== id)
    savePatients(filteredPatients)
  }

  return (
    <PatientsContext.Provider value={{ patients, loading, addPatient, updatePatient, deletePatient }}>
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
