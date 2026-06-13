"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export interface MealChange {
  date: string
  reason: string
  description: string
  modifiedBy: string
}

export interface MealHistory {
  id: string
  patientId: string
  patientName: string
  name: string
  time: string
  foods: string
  calories: string
  notes: string
  createdAt: string
  lastModified?: string
  changes: MealChange[]
}

interface MealHistoryContextType {
  mealHistory: MealHistory[]
  addMealToHistory: (meal: Omit<MealHistory, "id" | "createdAt" | "changes">) => void
  updateMealHistory: (
    id: string,
    updates: Partial<MealHistory>,
    changeReason: string,
    changeDescription: string,
  ) => void
  getMealsByPatient: (patientId: string) => MealHistory[]
  deleteMealHistory: (id: string) => void
}

const MealHistoryContext = createContext<MealHistoryContextType | undefined>(undefined)

export function MealHistoryProvider({ children }: { children: ReactNode }) {
  const [mealHistory, setMealHistory] = useState<MealHistory[]>([])

  useEffect(() => {
    const stored = localStorage.getItem("meal-history")
    if (stored) {
      setMealHistory(JSON.parse(stored))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("meal-history", JSON.stringify(mealHistory))
  }, [mealHistory])

  const addMealToHistory = (meal: Omit<MealHistory, "id" | "createdAt" | "changes">) => {
    const newMeal: MealHistory = {
      ...meal,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      changes: [],
    }
    setMealHistory([newMeal, ...mealHistory])
  }

  const updateMealHistory = (
    id: string,
    updates: Partial<MealHistory>,
    changeReason: string,
    changeDescription: string,
  ) => {
    setMealHistory(
      mealHistory.map((meal) => {
        if (meal.id === id) {
          const change: MealChange = {
            date: new Date().toISOString(),
            reason: changeReason,
            description: changeDescription,
            modifiedBy: "Usuario actual",
          }
          return {
            ...meal,
            ...updates,
            lastModified: new Date().toISOString(),
            changes: [...meal.changes, change],
          }
        }
        return meal
      }),
    )
  }

  const getMealsByPatient = (patientId: string) => {
    return mealHistory.filter((meal) => meal.patientId === patientId)
  }

  const deleteMealHistory = (id: string) => {
    setMealHistory(mealHistory.filter((meal) => meal.id !== id))
  }

  return (
    <MealHistoryContext.Provider
      value={{
        mealHistory,
        addMealToHistory,
        updateMealHistory,
        getMealsByPatient,
        deleteMealHistory,
      }}
    >
      {children}
    </MealHistoryContext.Provider>
  )
}

export function useMealHistory() {
  const context = useContext(MealHistoryContext)
  if (!context) {
    throw new Error("useMealHistory must be used within MealHistoryProvider")
  }
  return context
}
