"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";
import { useAuth } from "./auth-context";

export interface Progress {
  id: number;
  patientId: number;
  date: string;
  weight: number;
  calories: number | null;
  targetCalories: number | null;
  satisfaction: number | null;
  notes: string;
  createdAt: string;
}

interface ProgressResponse {
  id: number;
  patientId: number;
  recordDate: string;
  weight: number | string;
  caloriesConsumed: number | null;
  caloriesTarget: number | null;
  satisfactionLevel: number | null;
  notes: string | null;
  createdAt: string;
}

export interface CreateProgressDto {
  patientId: number;
  date: string;
  weight: number;
  calories?: number | null;
  targetCalories?: number | null;
  satisfaction?: number | null;
  notes?: string;
}

interface ProgressContextType {
  progress: Progress[];
  progressRecords: Progress[];
  loading: boolean;
  error: string | null;
  addProgress: (data: CreateProgressDto) => Promise<Progress>;
  updateProgress: (
    id: number,
    data: Partial<CreateProgressDto>,
  ) => Promise<Progress>;
  getPatientProgress: (patientId: number | string) => Progress[];
  deleteProgress: (id: number) => Promise<void>;
}

const ProgressContext = createContext<ProgressContextType | undefined>(
  undefined,
);

function toProgress(record: ProgressResponse): Progress {
  return {
    id: record.id,
    patientId: record.patientId,
    date: String(record.recordDate),
    weight: Number(record.weight),
    calories: record.caloriesConsumed,
    targetCalories: record.caloriesTarget,
    satisfaction: record.satisfactionLevel,
    notes: record.notes ?? "",
    createdAt: String(record.createdAt),
  };
}

function toProgressPayload(data: Partial<CreateProgressDto>) {
  const payload: Record<string, unknown> = {};

  if (data.patientId !== undefined) payload.patientId = data.patientId;
  if (data.date !== undefined) payload.recordDate = data.date;
  if (data.weight !== undefined) payload.weight = data.weight;
  if (data.calories !== undefined) {
    payload.caloriesConsumed = data.calories;
  }
  if (data.targetCalories !== undefined) {
    payload.caloriesTarget = data.targetCalories;
  }
  if (data.satisfaction !== undefined) {
    payload.satisfactionLevel = data.satisfaction;
  }
  if (data.notes !== undefined) payload.notes = data.notes;

  return payload;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible comunicarse con el servidor";
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [progress, setProgress] = useState<Progress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    const result = await api.get<ProgressResponse[]>("/progress_records");
    setProgress(result.map(toProgress));
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setProgress([]);
      setError(null);
      setLoading(false);
      return;
    }
    if (user.role === "client") {
      setProgress([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void loadProgress()
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(loadError));
        console.error("Error al cargar el progreso:", loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, loadProgress]);

  const addProgress = async (
    data: CreateProgressDto,
  ): Promise<Progress> => {
    setError(null);
    try {
      const created = await api.post<ProgressResponse>(
        "/progress_records",
        toProgressPayload(data),
      );
      const newProgress = toProgress(created);
      setProgress((current) => [...current, newProgress]);
      return newProgress;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  const updateProgress = async (
    id: number,
    data: Partial<CreateProgressDto>,
  ): Promise<Progress> => {
    setError(null);
    try {
      const updated = await api.patch<ProgressResponse>(
        `/progress_records/${id}`,
        toProgressPayload(data),
      );
      const updatedProgress = toProgress(updated);
      setProgress((current) =>
        current.map((record) =>
          record.id === id ? updatedProgress : record,
        ),
      );
      return updatedProgress;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  const getPatientProgress = (
    patientId: number | string,
  ): Progress[] =>
    progress
      .filter((record) => String(record.patientId) === String(patientId))
      .slice()
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime(),
      );

  const deleteProgress = async (id: number): Promise<void> => {
    setError(null);
    try {
      await api.delete<void>(`/progress_records/${id}`);
      setProgress((current) =>
        current.filter((record) => record.id !== id),
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  return (
    <ProgressContext.Provider
      value={{
        progress,
        progressRecords: progress,
        loading,
        error,
        addProgress,
        updateProgress,
        getPatientProgress,
        deleteProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error("useProgress must be used within a ProgressProvider");
  }
  return context;
}
