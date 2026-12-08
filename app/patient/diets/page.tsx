"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { generateDietPDF } from "@/lib/pdf-generator";

interface PatientDiet {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
  calories: number;
  objective: string | null;
  notes: string | null;
  status: "active" | "completed";
  dietMeals: {
    mealTime: string;
    name: string;
    foods: string;
    calories: number;
    notes: string | null;
  }[];
  patient: {
    name: string;
    email: string;
    phone: string;
    age: number;
    gender: string;
    height: number | null;
    weight: number | null;
  };
}

export default function PatientDietsPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [diets, setDiets] = useState<PatientDiet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "client") {
      router.replace("/dashboard");
      return;
    }

    let cancelled = false;
    void api
      .get<PatientDiet[]>("/patients/me/diets")
      .then((result) => {
        if (!cancelled) setDiets(result);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No fue posible cargar tus dietas.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, router, user]);

  const downloadDiet = (diet: PatientDiet) => {
    generateDietPDF(
      {
        name: diet.name,
        startDate: diet.startDate,
        endDate: diet.endDate ?? "",
        calories: String(diet.calories),
        objective: diet.objective ?? "",
        notes: diet.notes ?? "",
        meals: diet.dietMeals.map((meal) => ({
          time: meal.mealTime,
          name: meal.name,
          foods: meal.foods,
          calories: String(meal.calories),
          notes: meal.notes ?? "",
        })),
      },
      {
        name: diet.patient.name,
        email: diet.patient.email,
        phone: diet.patient.phone,
        age: String(diet.patient.age),
        gender: diet.patient.gender,
        height: diet.patient.height === null ? "" : String(diet.patient.height),
        weight: diet.patient.weight === null ? "" : String(diet.patient.weight),
      },
    );
  };

  const signOut = () => {
    logout();
    router.replace("/login");
  };

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Mis dietas</h1>
            <p className="text-sm text-muted-foreground">
              Consulta y descarga las dietas que te asignaron.
            </p>
          </div>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="mr-2 size-4" />
            Cerrar sesión
          </Button>
        </header>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {loading ? (
          <p className="text-muted-foreground">Cargando tus dietas...</p>
        ) : diets.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Aún no tienes dietas publicadas.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {diets.map((diet) => (
              <Card key={diet.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Utensils className="mt-1 size-5 text-primary" />
                    <div>
                      <CardTitle>{diet.name}</CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {diet.calories} kcal · Inicio{" "}
                        {new Date(diet.startDate).toLocaleDateString("es-MX")}
                      </p>
                    </div>
                  </div>
                  <Button onClick={() => downloadDiet(diet)}>
                    <Download className="mr-2 size-4" />
                    Descargar PDF
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {diet.objective && (
                    <p className="text-sm">{diet.objective}</p>
                  )}
                  {diet.dietMeals.map((meal, index) => (
                    <section key={`${diet.id}-${index}`} className="rounded-md border p-3">
                      <h2 className="font-medium">
                        {meal.name} · {meal.mealTime}
                      </h2>
                      <p className="whitespace-pre-line text-sm text-muted-foreground">
                        {meal.foods}
                      </p>
                    </section>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
