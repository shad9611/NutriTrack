"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface Meal {
  time: string
  name: string
  foods: string
  calories: string
  notes: string
}

interface Diet {
  id: string
  name: string
  patientId: string
  startDate: string
  endDate: string
  calories: string
  objective: string
  notes: string
  status: "active" | "completed"
  meals: Meal[]
  createdAt: string
  templateId?: string
}

interface DietsContextType {
  diets: Diet[]
  loading: boolean
  addDiet: (data: Omit<Diet, "id" | "createdAt">) => void
  updateDiet: (id: string, data: Partial<Diet>) => void
  deleteDiet: (id: string) => void
  getCatalogDiets: () => Diet[]
  getDietsByPatient: (patientId: string) => Diet[]
  assignDietToPatient: (templateId: string, patientId: string) => void
}

const DietsContext = createContext<DietsContextType | undefined>(undefined)

export function DietsProvider({ children }: { children: ReactNode }) {
  const [diets, setDiets] = useState<Diet[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedDiets = localStorage.getItem("diets")
    if (storedDiets) {
      setDiets(JSON.parse(storedDiets))
    }
    setLoading(false)
  }, [])

  const saveDiets = (newDiets: Diet[]) => {
    setDiets(newDiets)
    localStorage.setItem("diets", JSON.stringify(newDiets))
  }

  const addDiet = (data: Omit<Diet, "id" | "createdAt">) => {
    const newDiet: Diet = {
      ...data,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }
    saveDiets([...diets, newDiet])
  }

  const updateDiet = (id: string, data: Partial<Diet>) => {
    const updatedDiets = diets.map((d) => (d.id === id ? { ...d, ...data } : d))
    saveDiets(updatedDiets)
  }

  const deleteDiet = (id: string) => {
    const filteredDiets = diets.filter((d) => d.id !== id)
    saveDiets(filteredDiets)
  }

  const getCatalogDiets = () => diets.filter((d) => !d.patientId)

  const getDietsByPatient = (patientId: string) => diets.filter((d) => d.patientId === patientId)

  const assignDietToPatient = (templateId: string, patientId: string) => {
    const template = diets.find((d) => d.id === templateId)
    if (!template) return
    const assignedDiet: Diet = {
      ...template,
      id: Date.now().toString(),
      patientId,
      templateId: template.id,
      status: "active",
      createdAt: new Date().toISOString(),
    }
    saveDiets([...diets, assignedDiet])
  }

  return (
    <DietsContext.Provider
      value={{
        diets,
        loading,
        addDiet,
        updateDiet,
        deleteDiet,
        getCatalogDiets,
        getDietsByPatient,
        assignDietToPatient,
      }}
    >
      {children}
    </DietsContext.Provider>
  )
}

export function useDiets() {
  const context = useContext(DietsContext)
  if (context === undefined) {
    throw new Error("useDiets must be used within a DietsProvider")
  }
  return context
}
