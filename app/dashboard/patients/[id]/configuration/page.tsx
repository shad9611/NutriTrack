"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { Droplets, Flame, Leaf, Save, Wheat } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import { Separator } from "@/components/ui/separator";

import { PatientHeader } from "@/components/patients/patient-header";
import { PatientTabs } from "@/components/patients/patient-tabs";
import {
  PatientNutritionConfig,
  NutritionConfigInput,
  usePatients,
} from "@/lib/patients-context";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

interface ConfigurationForm {
  proteinPercentage: string;
  carbohydratePercentage: string;
  fatPercentage: string;
  waterMlPerKg: string;
  fiberGramsPer1000Kcal: string;
  energyAdjustmentType: "fixed" | "percentage";
  energyAdjustmentValue: string;
}

const DEFAULT_FORM: ConfigurationForm = {
  proteinPercentage: "20",
  carbohydratePercentage: "60",
  fatPercentage: "20",
  waterMlPerKg: "35",
  fiberGramsPer1000Kcal: "14",
  energyAdjustmentType: "fixed",
  energyAdjustmentValue: "0",
};

export default function PatientConfigurationPage() {
  const params = useParams();
  const patientId = Number(params.id);

  const { patients, getNutritionConfig, updateNutritionConfig } = usePatients();

  const patient = patients.find((item) => item.id === patientId);

  const [config, setConfig] = useState<PatientNutritionConfig | null>(null);

  const [form, setForm] = useState<ConfigurationForm>(DEFAULT_FORM);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!patientId) return;

    const loadConfiguration = async () => {
      try {
        setLoading(true);
        setError(null);

        const result = await getNutritionConfig(patientId);

        setConfig(result);

        setForm({
          proteinPercentage: String(result.proteinPercentage),
          carbohydratePercentage: String(result.carbohydratePercentage),
          fatPercentage: String(result.fatPercentage),
          waterMlPerKg: String(result.waterMlPerKg),
          fiberGramsPer1000Kcal: String(result.fiberGramsPer1000Kcal),
          energyAdjustmentType: result.energyAdjustmentType,
          energyAdjustmentValue: String(result.energyAdjustmentValue),
        });
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No fue posible cargar la configuración.",
        );
      } finally {
        setLoading(false);
      }
    };

    void loadConfiguration();
  }, [patientId, getNutritionConfig]);

  const macroTotal = useMemo(() => {
    return (
      Number(form.proteinPercentage || 0) +
      Number(form.carbohydratePercentage || 0) +
      Number(form.fatPercentage || 0)
    );
  }, [form.proteinPercentage, form.carbohydratePercentage, form.fatPercentage]);

  const isMacroValid = Math.abs(macroTotal - 100) < 0.01;

  const updateField = <K extends keyof ConfigurationForm>(
    field: K,
    value: ConfigurationForm[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!patientId || !isMacroValid) {
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const payload: NutritionConfigInput = {
        proteinPercentage: Number(form.proteinPercentage),
        carbohydratePercentage: Number(form.carbohydratePercentage),
        fatPercentage: Number(form.fatPercentage),
        waterMlPerKg: Number(form.waterMlPerKg),
        fiberGramsPer1000Kcal: Number(form.fiberGramsPer1000Kcal),
        energyAdjustmentType: form.energyAdjustmentType,
        energyAdjustmentValue: Number(form.energyAdjustmentValue),
      };

      console.log("PUT nutrition-config", {
        patientId,
        payload,
      });

      const result = await updateNutritionConfig(patientId, payload);

      console.log("PUT RESPONSE", result);

      setConfig(result);

      setForm({
        proteinPercentage: String(result.proteinPercentage),
        carbohydratePercentage: String(result.carbohydratePercentage),
        fatPercentage: String(result.fatPercentage),
        waterMlPerKg: String(result.waterMlPerKg),
        fiberGramsPer1000Kcal: String(result.fiberGramsPer1000Kcal),
        energyAdjustmentType: result.energyAdjustmentType,
        energyAdjustmentValue: String(result.energyAdjustmentValue),
      });
    } catch (saveError) {
      console.error("SAVE ERROR", saveError);

      setError(
        saveError instanceof Error
          ? saveError.message
          : "No fue posible guardar la configuración.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (!patient) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <p className="text-muted-foreground">Paciente no encontrado.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-full space-y-6 p-6">
        <PatientHeader patient={patient} />

        <PatientTabs patient={patient} />

        {/* Header */}
        <div className="pt-2">
          <p className="mb-1 text-sm font-medium text-nutri-navy/60">
            Configuración del paciente
          </p>

          <h1 className="text-3xl font-bold">Parámetros nutricionales</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Personaliza los parámetros utilizados para calcular la alimentación
            de {patient.name}.
          </p>
        </div>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <ConfigurationSkeleton />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* Main */}
            <div className="space-y-6">
              {/* Macronutrients */}
              <Card className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl">
                        Distribución de macronutrientes
                      </CardTitle>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Define la proporción de calorías destinada a cada
                        macronutriente.
                      </p>
                    </div>

                    <div
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        isMacroValid
                          ? "bg-nutri-cyan/30 text-nutri-navy"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {macroTotal.toFixed(0)}%
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-3">
                    <MacroInput
                      label="Proteína"
                      icon={<Leaf />}
                      value={form.proteinPercentage}
                      onChange={(value) =>
                        updateField("proteinPercentage", value)
                      }
                      suffix="%"
                    />

                    <MacroInput
                      label="Carbohidratos"
                      icon={<Wheat />}
                      value={form.carbohydratePercentage}
                      onChange={(value) =>
                        updateField("carbohydratePercentage", value)
                      }
                      suffix="%"
                    />

                    <MacroInput
                      label="Grasas"
                      icon={<Droplets />}
                      value={form.fatPercentage}
                      onChange={(value) => updateField("fatPercentage", value)}
                      suffix="%"
                    />
                  </div>

                  {/* Macro bar */}
                  <div className="space-y-2">
                    <div className="flex h-4 overflow-hidden rounded-full bg-muted">
                      <div
                        className="bg-nutri-cyan transition-all"
                        style={{
                          width: `${Number(form.proteinPercentage || 0)}%`,
                        }}
                      />

                      <div
                        className="bg-nutri-navy transition-all"
                        style={{
                          width: `${Number(form.carbohydratePercentage || 0)}%`,
                        }}
                      />

                      <div
                        className="bg-nutri-pink transition-all"
                        style={{
                          width: `${Number(form.fatPercentage || 0)}%`,
                        }}
                      />
                    </div>

                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{form.proteinPercentage}% proteína</span>

                      <span>{form.carbohydratePercentage}% carbohidratos</span>

                      <span>{form.fatPercentage}% grasas</span>
                    </div>

                    {!isMacroValid && (
                      <p className="text-xs font-medium text-destructive">
                        Los macronutrientes deben sumar exactamente 100%.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* References */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">
                    Referencias nutricionales
                  </CardTitle>

                  <p className="text-sm text-muted-foreground">
                    Valores utilizados para los cálculos diarios del paciente.
                  </p>
                </CardHeader>

                <CardContent>
                  <div className="grid gap-5 md:grid-cols-2">
                    <ReferenceInput
                      label="Agua"
                      description="Cantidad recomendada por kilogramo"
                      icon={<Droplets />}
                      value={form.waterMlPerKg}
                      suffix="ml / kg"
                      onChange={(value) => updateField("waterMlPerKg", value)}
                    />

                    <ReferenceInput
                      label="Fibra"
                      description="Referencia según consumo energético"
                      icon={<Leaf />}
                      value={form.fiberGramsPer1000Kcal}
                      suffix="g / 1000 kcal"
                      onChange={(value) =>
                        updateField("fiberGramsPer1000Kcal", value)
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Energy */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-nutri-pink/20 text-nutri-navy">
                      <Flame className="size-5" />
                    </div>

                    <div>
                      <CardTitle className="text-xl">
                        Ajuste energético
                      </CardTitle>

                      <p className="text-sm text-muted-foreground">
                        Ajusta el objetivo energético calculado.
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Tipo de ajuste</Label>

                      <Select
                        value={form.energyAdjustmentType}
                        onValueChange={(value: "fixed" | "percentage") =>
                          updateField("energyAdjustmentType", value)
                        }
                      >
                        <SelectTrigger className="h-11">
                          <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="fixed">Calorías fijas</SelectItem>

                          <SelectItem value="percentage">Porcentaje</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Valor</Label>

                      <div className="relative">
                        <Input
                          type="number"
                          step="0.1"
                          value={form.energyAdjustmentValue}
                          onChange={(event) =>
                            updateField(
                              "energyAdjustmentValue",
                              event.target.value,
                            )
                          }
                          className="h-11 pr-16"
                        />

                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          {form.energyAdjustmentType === "percentage"
                            ? "%"
                            : "kcal"}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex justify-end">
                <Button
                  size="lg"
                  disabled={saving || !isMacroValid}
                  className="min-w-44 gap-2"
                  onClick={handleSave}
                >
                  <Save className="size-4" />

                  {saving ? "Guardando..." : "Guardar cambios"}
                </Button>
              </div>
            </div>

            {/* Summary */}
            <aside>
              <Card className="overflow-hidden xl:sticky xl:top-6">
                <CardHeader className="bg-nutri-cream/70">
                  <CardTitle className="text-xl">Resumen</CardTitle>

                  <p className="text-sm text-muted-foreground">
                    Configuración actual del paciente.
                  </p>
                </CardHeader>

                <CardContent className="space-y-6 pt-6">
                  {/* Donut */}
                  <MacroDonut
                    protein={Number(form.proteinPercentage || 0)}
                    carbohydrates={Number(form.carbohydratePercentage || 0)}
                    fat={Number(form.fatPercentage || 0)}
                  />

                  <Separator />

                  <div className="space-y-4">
                    <SummaryRow
                      label="Proteína"
                      value={`${form.proteinPercentage}%`}
                      indicator="bg-nutri-cyan"
                    />

                    <SummaryRow
                      label="Carbohidratos"
                      value={`${form.carbohydratePercentage}%`}
                      indicator="bg-nutri-navy"
                    />

                    <SummaryRow
                      label="Grasas"
                      value={`${form.fatPercentage}%`}
                      indicator="bg-nutri-pink"
                    />
                  </div>

                  <Separator />

                  <div className="rounded-2xl bg-nutri-cyan/15 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Hidratación
                    </p>

                    <p className="mt-1 text-2xl font-bold text-nutri-navy">
                      {form.waterMlPerKg}
                      <span className="ml-1 text-sm font-medium">ml/kg</span>
                    </p>
                  </div>

                  <div className="rounded-2xl bg-nutri-pink/15 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Ajuste energético
                    </p>

                    <p className="mt-1 text-2xl font-bold text-nutri-navy">
                      {form.energyAdjustmentValue}
                      <span className="ml-1 text-sm font-medium">
                        {form.energyAdjustmentType === "percentage"
                          ? "%"
                          : "kcal"}
                      </span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function MacroInput({
  label,
  icon,
  value,
  suffix,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  suffix: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="rounded-2xl border bg-background/40 p-4">
      <div className="mb-3 flex items-center gap-2">
        <div className="text-nutri-navy">{icon}</div>

        <Label>{label}</Label>
      </div>

      <div className="relative">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 bg-card pr-9 text-lg font-semibold"
        />

        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
          {suffix}
        </span>
      </div>
    </div>
  );
}

function ReferenceInput({
  label,
  description,
  icon,
  value,
  suffix,
  onChange,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  value: string;
  suffix: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-4 rounded-2xl border bg-background/30 p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-nutri-cyan/20 text-nutri-navy">
        {icon}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <Label>{label}</Label>

          <p className="text-xs text-muted-foreground">{description}</p>
        </div>

        <div className="relative">
          <Input
            type="number"
            min="0"
            step="0.1"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-10 bg-card pr-24"
          />

          <span className="absolute right-3 top-1/2 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground">
            {suffix}
          </span>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  indicator,
}: {
  label: string;
  value: string;
  indicator: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className={`size-3 rounded-full ${indicator}`} />

        <span className="text-sm">{label}</span>
      </div>

      <span className="font-bold text-nutri-navy">{value}</span>
    </div>
  );
}

function MacroDonut({
  protein,
  carbohydrates,
  fat,
}: {
  protein: number;
  carbohydrates: number;
  fat: number;
}) {
  const proteinEnd = protein;
  const carbsEnd = protein + carbohydrates;

  return (
    <div className="flex justify-center">
      <div
        className="relative flex size-48 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(
            var(--nutri-cyan) 0% ${proteinEnd}%,
            var(--nutri-navy) ${proteinEnd}% ${carbsEnd}%,
            var(--nutri-pink) ${carbsEnd}% 100%
          )`,
        }}
      >
        <div className="flex size-32 flex-col items-center justify-center rounded-full bg-card">
          <span className="text-xs text-muted-foreground">Total</span>

          <span className="text-3xl font-bold text-nutri-navy">
            {protein + carbohydrates + fat}%
          </span>

          <span className="text-xs text-muted-foreground">distribución</span>
        </div>
      </div>
    </div>
  );
}

function ConfigurationSkeleton() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <Card>
          <CardContent className="h-72 animate-pulse" />
        </Card>

        <Card>
          <CardContent className="h-52 animate-pulse" />
        </Card>

        <Card>
          <CardContent className="h-52 animate-pulse" />
        </Card>
      </div>

      <Card>
        <CardContent className="h-[600px] animate-pulse" />
      </Card>
    </div>
  );
}
