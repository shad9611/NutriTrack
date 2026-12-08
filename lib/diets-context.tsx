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

export interface DietMeal {
  id?: string;
  time: string;
  name: string;
  foods: string;
  calories: string;
  notes: string;
}

export interface Diet {
  id: string;
  name: string;
  patientId: string;
  startDate: string;
  endDate: string;
  calories: string;
  objective: string;
  notes: string;
  status: "draft" | "active" | "completed";
  meals: DietMeal[];
  createdAt: string;
  templateId?: string;
}

export type DietInput = Omit<Diet, "id" | "createdAt">;

export interface DietPlanItemInput {
  foodVariantId: number;
  quantity: number;
  unit: "g" | "portion" | "exchange";
  foodPortionId?: number;
  exchangeItemId?: number;
  nutritionSourceId?: number;
  notes?: string;
  sortOrder: number;
}

export interface DietPlanMealInput {
  id?: number;
  name: string;
  mealTime: string;
  displayOrder: number;
  notes: string | null;
  legacyFoods?: string;
  items: DietPlanItemInput[];
}

export type DietPlanInput = Pick<
  Diet,
  | "name"
  | "patientId"
  | "startDate"
  | "endDate"
  | "calories"
  | "objective"
  | "notes"
>;

interface DietMealResponse {
  id: number;
  dietId: number;
  mealTime: string;
  name: string;
  foods: string;
  calories: number;
  notes: string | null;
  displayOrder: number;
}

interface DietResponse {
  id: number;
  patientId: number | null;
  templateId: number | null;
  name: string;
  startDate: string;
  endDate: string | null;
  calories: number;
  objective: string | null;
  notes: string | null;
  status: "draft" | "active" | "completed";
  createdAt: string;
  dietMeals: DietMealResponse[];
}

interface DietPlanItemResponse {
  id: number;
  foodVariantId: number;
  foodName: string;
  foodVariantName: string;
  quantity: string;
  unit: string;
  quantityGrams: string;
  notes: string | null;
  sortOrder: number;
  foodGroups: { id: number; name: string }[];
}

interface DietPlanMealResponse extends DietMealResponse {
  items: DietPlanItemResponse[];
}

interface DietEditorResponse extends Omit<DietResponse, "dietMeals"> {
  meals: DietPlanMealResponse[];
}

interface DietsContextType {
  diets: Diet[];
  loading: boolean;
  error: string | null;
  addDiet: (data: DietInput) => Promise<Diet>;
  saveDietPlan: (
    id: string | undefined,
    data: DietPlanInput,
    meals: DietPlanMealInput[],
  ) => Promise<Diet>;
  updateDiet: (id: string, data: Partial<Diet>) => Promise<void>;
  deleteDiet: (id: string) => Promise<void>;
  getCatalogDiets: () => Diet[];
  getDietsByPatient: (patientId: string | number) => Diet[];
  assignDietToPatient: (
    templateId: string,
    patientId: string | number,
  ) => Promise<Diet | undefined>;
}

const DietsContext = createContext<DietsContextType | undefined>(undefined);

function toMeal(meal: DietMealResponse): DietMeal {
  let foods = meal.foods;
  try {
    const storedItems: unknown = JSON.parse(meal.foods);
    if (Array.isArray(storedItems)) {
      foods = storedItems
        .map(
          (item: {
            foodName?: string;
            foodVariantId?: number;
            quantity?: number;
            unit?: string;
          }) => {
            const foodName =
              item.foodName ??
              (item.foodVariantId ? `Variante ${item.foodVariantId}` : "");
            return foodName
              ? `${foodName} · ${item.quantity ?? ""} ${item.unit ?? ""}`.trim()
              : "";
          },
        )
        .filter(Boolean)
        .join("\n");
    }
  } catch {
    // Legacy meal descriptions are plain text rather than serialized catalog items.
  }
  return {
    id: String(meal.id),
    time: meal.mealTime,
    name: meal.name,
    foods,
    calories: String(meal.calories),
    notes: meal.notes ?? "",
  };
}

function toPlanMeal(meal: DietPlanMealResponse): DietMeal {
  return {
    id: String(meal.id),
    time: meal.mealTime,
    name: meal.name,
    foods: meal.items
      .map(
        (item) =>
          `${item.foodName} · ${item.quantity} ${item.unit}${
            item.foodGroups.length
              ? ` (${item.foodGroups.map((group) => group.name).join(", ")})`
              : ""
          }`,
      )
      .join("\n"),
    calories: String(meal.calories),
    notes: meal.notes ?? "",
  };
}

function toDiet(diet: DietResponse): Diet {
  return {
    id: String(diet.id),
    name: diet.name,
    patientId: diet.patientId == null ? "" : String(diet.patientId),
    startDate: String(diet.startDate).slice(0, 10),
    endDate: diet.endDate ? String(diet.endDate).slice(0, 10) : "",
    calories: String(diet.calories),
    objective: diet.objective ?? "",
    notes: diet.notes ?? "",
    status: diet.status,
    meals: (diet.dietMeals ?? []).map(toMeal),
    createdAt: String(diet.createdAt),
    ...(diet.templateId != null
      ? { templateId: String(diet.templateId) }
      : {}),
  };
}

function toDietPayload(data: Partial<Diet>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  if (data.patientId !== undefined) {
    payload.patientId = data.patientId ? Number(data.patientId) : null;
  }
  if (data.templateId !== undefined) {
    payload.templateId = data.templateId ? Number(data.templateId) : null;
  }
  if (data.name !== undefined) payload.name = data.name;
  if (data.startDate !== undefined) payload.startDate = data.startDate;
  if (data.endDate !== undefined) payload.endDate = data.endDate || null;
  if (data.calories !== undefined) payload.calories = Number(data.calories);
  if (data.objective !== undefined) payload.objective = data.objective || null;
  if (data.notes !== undefined) payload.notes = data.notes || null;
  if (data.status !== undefined) payload.status = data.status;

  return payload;
}

function toDietMealPayload(
  meal: DietMeal,
  dietId: number,
  displayOrder: number,
): Omit<DietMealResponse, "id"> {
  return {
    dietId,
    mealTime: meal.time,
    name: meal.name,
    foods: meal.foods,
    calories: Number(meal.calories),
    notes: meal.notes || null,
    displayOrder,
  };
}

function completeMeals(meals: DietMeal[] = []): DietMeal[] {
  return meals.filter(
    (meal) =>
      meal.name.trim() && meal.foods.trim() && meal.calories.trim(),
  );
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible comunicarse con el servidor";
}

export function DietsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [diets, setDiets] = useState<Diet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDiets = useCallback(async () => {
    const result = await api.get<DietResponse[]>("/diets");
    setDiets(result.map(toDiet));
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setDiets([]);
      setError(null);
      setLoading(false);
      return;
    }
    if (user.role === "client") {
      setDiets([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void loadDiets()
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(loadError));
        console.error("Error al cargar las dietas:", loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, loadDiets]);

  const addDiet = async (data: DietInput): Promise<Diet> => {
    setError(null);
    try {
      const created = await api.post<DietResponse>(
        "/diets",
        toDietPayload(data),
      );
      const createdMeals: DietMeal[] = [];

      for (const [index, meal] of completeMeals(data.meals).entries()) {
        const savedMeal = await api.post<DietMealResponse>(
          "/diet_meals",
          toDietMealPayload(meal, created.id, index),
        );
        createdMeals.push(toMeal(savedMeal));
      }

      const newDiet = { ...toDiet(created), meals: createdMeals };
      setDiets((current) => [newDiet, ...current]);
      return newDiet;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      await loadDiets().catch((refreshError: unknown) => {
        console.error("Error al sincronizar las dietas:", refreshError);
      });
      throw requestError;
    }
  };

  const saveDietPlan = async (
    id: string | undefined,
    data: DietPlanInput,
    meals: DietPlanMealInput[],
  ): Promise<Diet> => {
    setError(null);
    try {
      const saved = id
        ? await api.patch<DietResponse>(
            `/diets/${id}`,
            toDietPayload(data),
          )
        : await api.post<DietResponse>("/diets", toDietPayload(data));
      let editor: DietEditorResponse;
      try {
        editor = await api.put<DietEditorResponse>(
          `/diets/${saved.id}/meals`,
          { meals },
        );
      } catch (planError) {
        if (!id) {
          try {
            await api.delete<void>(`/diets/${saved.id}`);
          } catch (cleanupError) {
            console.error(
              `No fue posible eliminar el borrador ${saved.id} después de fallar el guardado de comidas:`,
              cleanupError,
            );
          }
        }
        throw planError;
      }
      const plan: Diet = {
        ...toDiet({ ...editor, dietMeals: [] }),
        meals: editor.meals.map(toPlanMeal),
      };
      setDiets((current) =>
        id
          ? current.map((diet) => (diet.id === String(saved.id) ? plan : diet))
          : [plan, ...current],
      );
      return plan;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      await loadDiets().catch((refreshError: unknown) => {
        console.error("Error al sincronizar las dietas:", refreshError);
      });
      throw requestError;
    }
  };

  const updateDiet = async (
    id: string,
    data: Partial<Diet>,
  ): Promise<void> => {
    setError(null);
    try {
      const updated = await api.patch<DietResponse>(
        `/diets/${id}`,
        toDietPayload(data),
      );
      const currentDiet = diets.find((diet) => diet.id === id);
      const currentMeals = currentDiet?.meals ?? [];
      const nextMeals = completeMeals(data.meals ?? currentMeals);
      const nextMealIds = new Set(
        nextMeals.flatMap((meal) => (meal.id ? [meal.id] : [])),
      );

      for (const meal of currentMeals) {
        if (meal.id && !nextMealIds.has(meal.id)) {
          await api.delete<void>(`/diet_meals/${meal.id}`);
        }
      }

      const savedMeals: DietMeal[] = [];
      for (const [index, meal] of nextMeals.entries()) {
        const payload = toDietMealPayload(meal, updated.id, index);
        const savedMeal = meal.id
          ? await api.patch<DietMealResponse>(
              `/diet_meals/${meal.id}`,
              payload,
            )
          : await api.post<DietMealResponse>("/diet_meals", payload);
        savedMeals.push(toMeal(savedMeal));
      }

      const updatedDiet = { ...toDiet(updated), meals: savedMeals };
      setDiets((current) =>
        current.map((diet) => (diet.id === id ? updatedDiet : diet)),
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      await loadDiets().catch((refreshError: unknown) => {
        console.error("Error al sincronizar las dietas:", refreshError);
      });
      throw requestError;
    }
  };

  const deleteDiet = async (id: string): Promise<void> => {
    setError(null);
    try {
      await api.delete<void>(`/diets/${id}`);
      setDiets((current) => current.filter((diet) => diet.id !== id));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  };

  const getCatalogDiets = () => diets.filter((diet) => !diet.patientId);

  const getDietsByPatient = (patientId: string | number) =>
    diets.filter((diet) => diet.patientId === String(patientId));

  const assignDietToPatient = async (
    templateId: string,
    patientId: string | number,
  ): Promise<Diet | undefined> => {
    const template = diets.find((diet) => diet.id === templateId);
    if (!template) return undefined;

    return addDiet({
      ...template,
      patientId: String(patientId),
      templateId: template.id,
      status: "active",
    });
  };

  return (
    <DietsContext.Provider
      value={{
        diets,
        loading,
        error,
        addDiet,
        saveDietPlan,
        updateDiet,
        deleteDiet,
        getCatalogDiets,
        getDietsByPatient,
        assignDietToPatient,
      }}
    >
      {children}
    </DietsContext.Provider>
  );
}

export function useDiets() {
  const context = useContext(DietsContext);
  if (!context) {
    throw new Error("useDiets must be used within a DietsProvider");
  }
  return context;
}
