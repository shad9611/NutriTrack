'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface Progress {
  id: string
  patientId: string
  date: string
  weight: string
  caloriesConsumed: string
  caloriesTarget: string
  satisfactionLevel: string
  notes: string
  createdAt: string
}

interface ProgressContextType {
  progress: Progress[]
  loading: boolean
  addProgress: (data: Omit<Progress, 'id' | 'createdAt'>) => void
  getPatientProgress: (patientId: string) => Progress[]
  deleteProgress: (id: string) => void
}

const ProgressContext = createContext<ProgressContextType | undefined>(undefined)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedProgress = localStorage.getItem('progress')
    if (storedProgress) {
      setProgress(JSON.parse(storedProgress))
    }
    setLoading(false)
  }, [])

  const saveProgress = (newProgress: Progress[]) => {
    setProgress(newProgress)
    localStorage.setItem('progress', JSON.stringify(newProgress))
  }

  const addProgress = (data: Omit<Progress, 'id' | 'createdAt'>) => {
    const newProgress: Progress = {
      ...data,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    }
    saveProgress([...progress, newProgress])
  }

  const getPatientProgress = (patientId: string) => {
    return progress.filter(p => p.patientId === patientId)
  }

  const deleteProgress = (id: string) => {
    const filteredProgress = progress.filter(p => p.id !== id)
    saveProgress(filteredProgress)
  }

  return (
    <ProgressContext.Provider value={{ progress, loading, addProgress, getPatientProgress, deleteProgress }}>
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  const context = useContext(ProgressContext)
  if (context === undefined) {
    throw new Error('useProgress must be used within a ProgressProvider')
  }
  return context
}
