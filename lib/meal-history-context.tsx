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

export interface MealChange {
  date: string;
  reason: string;
  description: string;
  modifiedBy: string;
}

export interface MealHistory {
  id: string;
  patientId: string;
  patientName: string;
  name: string;
  time: string;
  foods: string;
  calories: string;
  notes: string;
  createdAt: string;
  lastModified?: string;
  changes: MealChange[];
}

interface MealChangeResponse {
  id: number;
  reason: string;
  description: string | null;
  modifiedBy: string | null;
  createdAt: string;
}

interface MealHistoryResponse {
  id: number;
  patientId: number;
  name: string;
  mealTime: string;
  foods: string;
  calories: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  mealHistoryChanges?: MealChangeResponse[];
}

type NewMealHistory = Omit<
  MealHistory,
  "id" | "createdAt" | "changes"
>;

interface MealHistoryContextType {
  mealHistory: MealHistory[];
  loading: boolean;
  error: string | null;
  addMealToHistory: (meal: NewMealHistory) => Promise<MealHistory>;
  updateMealHistory: (
    id: string,
    updates: Partial<MealHistory>,
    changeReason: string,
    changeDescription: string,
  ) => Promise<void>;
  getMealsByPatient: (patientId: string | number) => MealHistory[];
  deleteMealHistory: (id: string) => Promise<void>;
}

const MealHistoryContext = createContext<
  MealHistoryContextType | undefined
>(undefined);

function toChange(change: MealChangeResponse): MealChange {
  return {
    date: String(change.createdAt),
    reason: change.reason,
    description: change.description ?? "",
    modifiedBy: change.modifiedBy ?? "No especificado",
  };
}

function toMealHistory(
  meal: MealHistoryResponse,
  patientName = "",
): MealHistory {
  return {
    id: String(meal.id),
    patientId: String(meal.patientId),
    patientName,
    name: meal.name,
    time: meal.mealTime,
    foods: meal.foods,
    calories: String(meal.calories),
    notes: meal.notes ?? "",
    createdAt: String(meal.createdAt),
    ...(meal.updatedAt !== meal.createdAt
      ? { lastModified: String(meal.updatedAt) }
      : {}),
    changes: (meal.mealHistoryChanges ?? []).map(toChange),
  };
}

function toMealHistoryPayload(
  meal: Partial<MealHistory>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  if (meal.patientId !== undefined) {
    payload.patientId = Number(meal.patientId);
  }
  if (meal.name !== undefined) payload.name = meal.name;
  if (meal.time !== undefined) payload.mealTime = meal.time;
  if (meal.foods !== undefined) payload.foods = meal.foods;
  if (meal.calories !== undefined) payload.calories = Number(meal.calories);
  if (meal.notes !== undefined) payload.notes = meal.notes || null;

  return payload;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible comunicarse con el servidor";
}

export function MealHistoryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();
  const [mealHistory, setMealHistory] = useState<MealHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMealHistory = useCallback(async () => {
    const result = await api.get<MealHistoryResponse[]>("/meal_history");
    setMealHistory(result.map((meal) => toMealHistory(meal)));
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setMealHistory([]);
      setError(null);
      setLoading(false);
      return;
    }
    if (user.role === "client") {
      setMealHistory([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void loadMealHistory()
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(loadError));
        console.error("Error al cargar el historial de comidas:", loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, loadMealHistory]);

  const addMealToHistory = async (
    meal: NewMealHistory,
  ): Promise<MealHistory> => {
    setError(null);
    try {
      const created = await api.post<MealHistoryResponse>(
        "/meal_history",
        toMealHistoryPayload(meal),
      );
      const newMeal = toMealHistory(created, meal.patientName);
      setMealHistory((current) => [newMeal, ...current]);
      return newMeal;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  const updateMealHistory = async (
    id: string,
    updates: Partial<MealHistory>,
    changeReason: string,
    changeDescription: string,
  ): Promise<void> => {
    setError(null);
    try {
      const updated = await api.patch<MealHistoryResponse>(
        `/meal_history/${id}`,
        toMealHistoryPayload(updates),
      );
      const currentMeal = mealHistory.find((meal) => meal.id === id);
      const updatedMeal = toMealHistory(
        updated,
        updates.patientName ?? currentMeal?.patientName,
      );
      setMealHistory((current) =>
        current.map((meal) => (meal.id === id ? updatedMeal : meal)),
      );

      const savedChange = await api.post<MealChangeResponse>(
        `/meal-history/${id}/changes`,
        {
          reason: changeReason,
          description: changeDescription,
        },
      );
      updatedMeal.lastModified = savedChange.createdAt;
      updatedMeal.changes = [
        ...(currentMeal?.changes ?? updatedMeal.changes),
        toChange(savedChange),
      ];
      setMealHistory((current) =>
        current.map((meal) => (meal.id === id ? updatedMeal : meal)),
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  const getMealsByPatient = (patientId: string | number) =>
    mealHistory.filter((meal) => meal.patientId === String(patientId));

  const deleteMealHistory = async (id: string): Promise<void> => {
    setError(null);
    try {
      await api.delete<void>(`/meal_history/${id}`);
      setMealHistory((current) =>
        current.filter((meal) => meal.id !== id),
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  return (
    <MealHistoryContext.Provider
      value={{
        mealHistory,
        loading,
        error,
        addMealToHistory,
        updateMealHistory,
        getMealsByPatient,
        deleteMealHistory,
      }}
    >
      {children}
    </MealHistoryContext.Provider>
  );
}

export function useMealHistory() {
  const context = useContext(MealHistoryContext);
  if (!context) {
    throw new Error("useMealHistory must be used within MealHistoryProvider");
  }
  return context;
}
