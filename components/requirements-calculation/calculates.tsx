"use client";

import { useMemo, useState } from "react";
import { Calculator, Droplets, Scale, UserRound } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import {
  EMPTY_DATA,
  ACTIVITY_LEVELS,
  INPUT_LIMITS,
  GENDER,
  GENDER_OPTIONS,
} from "./utils/constants";

const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const metric = (label: string, value: string | number, unit: string) => (
  <div className="rounded-lg border bg-muted/30 p-3">
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <p className="mt-1 text-lg font-semibold tabular-nums">
      {value}{" "}
      <span className="text-xs font-normal text-muted-foreground">{unit}</span>
    </p>
  </div>
);

export default function RequirementsCalculationsByMens() {
  const [data, setData] = useState(EMPTY_DATA);
  const [errors, setErrors] = useState<
    Partial<Record<keyof typeof data, string>>
  >({});
  const results = useMemo(() => {
    const age = Number(data.age) || 0;
    const height = Number(data.height) || 0;
    const weight = Number(data.weight) || 0;
    const activity = Number(data.activity) || 1;
    const gender = data.gender;
    const bmi = height ? weight / (height / 100) ** 2 : 0;
    // Harris-Benedict revisada para hombres.
    const maleBasal = 88.362 + 13.397 * weight + 4.799 * height - 5.677 * age;
    const femaleBasal = 655.1 + 9.56 * weight + 1.85 * height - 4.68 * age;
    const basal = gender === GENDER.Female ? femaleBasal : maleBasal;
    const total = basal * activity;
    return {
      bmi,
      basal,
      total,
      eta: total * 0.06,
      protein: (total * 0.2) / 4,
      fat: (total * 0.2) / 9,
      carbs: (total * 0.6) / 4,
      water: total,
      fiber: (total / 1000) * 14,
      minWeight: 18.5 * (height / 100) ** 2,
      maxWeight: 24.9 * (height / 100) ** 2,
    };
  }, [data]);
  const classification =
    results.bmi < 18.5
      ? "Bajo peso"
      : results.bmi < 25
        ? "Normal"
        : results.bmi < 30
          ? "Sobrepeso"
          : results.bmi < 35
            ? "Obesidad I"
            : results.bmi < 40
              ? "Obesidad II"
              : "Obesidad III";
  const set = (key: keyof typeof data, value: string) => {
    const limit = INPUT_LIMITS[key as keyof typeof INPUT_LIMITS];

    if (limit !== undefined && value !== "") {
      const numericValue = Number(value);

      if (numericValue < 0) {
        setErrors((current) => ({
          ...current,
          [key]: "El valor no puede ser negativo.",
        }));

        return;
      }

      if (numericValue > limit) {
        setErrors((current) => ({
          ...current,
          [key]: `El valor máximo permitido es ${limit}${
            key === "weight" ? " kg" : key === "height" ? " cm" : " años"
          }.`,
        }));

        setData((current) => ({
          ...current,
          [key]: String(limit),
        }));

        return;
      }
    }

    setErrors((current) => ({
      ...current,
      [key]: undefined,
    }));

    setData((current) => ({
      ...current,
      [key]: value,
    }));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary p-2.5 text-primary-foreground">
            <Calculator className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Requerimiento energético
            </h1>
            <p className="text-sm text-muted-foreground">
              Cálculo nutricional para pacientes hombres
            </p>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserRound className="size-4" /> Datos del paciente
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {/* Inputs */}
            {(
              [
                ["name", "Nombre"],
                ["age", "Edad"],
                ["height", "Talla (cm)"],
                ["weight", "Peso (kg)"],
              ] as const
            ).map(([key, label]) => (
              <div className="min-w-0 space-y-2" key={key}>
                <Label htmlFor={key}>{label}</Label>

                <Input
                  id={key}
                  type={key === "name" ? "text" : "number"}
                  placeholder={key === "name" ? "Nombre del paciente" : "---"}
                  value={data[key]}
                  min={key === "name" ? undefined : 0}
                  max={INPUT_LIMITS[key as keyof typeof INPUT_LIMITS]}
                  onChange={(event) => set(key, event.target.value)}
                  aria-invalid={!!errors[key]}
                />

                {errors[key] && (
                  <p className="text-sm text-destructive">{errors[key]}</p>
                )}
              </div>
            ))}

            {/* Actividad */}
            <div className="min-w-0 space-y-2">
              <Label>Actividad</Label>

              <Select
                value={data.activity}
                onValueChange={(value) => set("activity", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>

                <SelectContent>
                  {ACTIVITY_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Género */}
            <div className="min-w-0 space-y-2">
              <Label>Género</Label>

              <Select
                value={data.gender}
                onValueChange={(value) => set("gender", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>

                <SelectContent>
                  {GENDER_OPTIONS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Resultado energético</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {metric("IMC", round(results.bmi, 1), classification)}
              {metric("Metabolismo basal", round(results.basal), "kcal")}
              {metric("Gasto energético total", round(results.total), "kcal")}
              {metric("Efecto térmico (6%)", round(results.eta), "kcal")}
              {metric("Fibra sugerida", round(results.fiber, 1), "g")}
              {metric("Agua estimada", round(results.water), "ml")}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Scale className="size-4" /> Rango de peso saludable
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">IMC 18.5–24.9</span>
                <span className="font-medium">
                  {round(results.minWeight, 1)}–{round(results.maxWeight, 1)} kg
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-2/3 rounded-full bg-primary" />
              </div>
              <p className="text-xs text-muted-foreground">
                Clasificación actual: {classification}
              </p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Droplets className="size-4" /> Distribución energética
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            {[
              ["Proteínas", 20, results.protein, 4],
              ["Lípidos", 20, results.fat, 9],
              ["Hidratos de carbono", 60, results.carbs, 4],
            ].map(([name, percentage, grams, kcal]) => (
              <div key={String(name)} className="rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{name}</p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {percentage}%
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {round(Number(grams), 1)}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    g
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {round(Number(grams) * Number(kcal))} kcal/día
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
