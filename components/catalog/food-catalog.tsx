"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

interface FoodGroup {
  id: number;
  code: string;
  name: string;
  parentId: number | null;
  description: string | null;
  sortOrder: number;
}

interface Food {
  id: number;
  code: string;
  name: string;
  description: string | null;
  defaultUnit: string;
}

interface Nutrient {
  id: number;
  code: string;
  name: string;
  unit: string;
  nutrientType: string;
}

interface NutritionSource {
  id: number;
  code: string;
  name: string;
  version: string;
  notes: string | null;
}

interface FoodNutrientValue {
  nutrientId: number;
  amount: string;
  basisQuantity: string;
  basisUnit: string;
  sourceId: number;
}

interface FoodPortion {
  id?: number;
  code: string;
  name: string;
  quantity: string;
  unit: string;
  gramsEquivalent: string;
  isDefault: boolean;
}

interface FoodVariant {
  id: number;
  foodId: number;
  code: string;
  name: string;
  preparation: string | null;
  edibleState: string | null;
  nutrients: FoodNutrientValue[];
  portions: FoodPortion[];
}

interface FoodDetails extends Food {
  groups: FoodGroup[];
  variants: FoodVariant[];
}

interface PagedFoods {
  items: Food[];
  total: number;
  page: number;
  limit: number;
}

interface FoodForm {
  code: string;
  name: string;
  description: string;
  defaultUnit: string;
  groupIds: number[];
}

interface GroupForm {
  code: string;
  name: string;
  description: string;
  parentId: string;
  sortOrder: string;
}

interface VariantForm {
  code: string;
  name: string;
  preparation: string;
  edibleState: string;
}

const PAGE_SIZE = 20;
const EMPTY_FOOD_FORM: FoodForm = {
  code: "",
  name: "",
  description: "",
  defaultUnit: "g",
  groupIds: [],
};
const EMPTY_GROUP_FORM: GroupForm = {
  code: "",
  name: "",
  description: "",
  parentId: "",
  sortOrder: "0",
};
const EMPTY_VARIANT_FORM: VariantForm = {
  code: "",
  name: "",
  preparation: "",
  edibleState: "",
};

function toGrams(amount: number, unit: string): number | null {
  switch (unit.trim().toLowerCase()) {
    case "g":
    case "gram":
    case "grams":
    case "gramo":
    case "gramos":
      return amount;
    case "kg":
    case "kilogram":
    case "kilograms":
    case "kilogramo":
    case "kilogramos":
      return amount * 1000;
    case "mg":
    case "milligram":
    case "milligrams":
    case "miligramo":
    case "miligramos":
      return amount / 1000;
    default:
      return null;
  }
}

function amountPer100g(value: FoodNutrientValue): string {
  const basis = toGrams(Number(value.basisQuantity), value.basisUnit);
  if (!basis || !Number.isFinite(Number(value.amount))) return value.amount;
  return String(Number(((Number(value.amount) / basis) * 100).toFixed(6)));
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible comunicarse con el servidor.";
}

export function FoodCatalog() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [nutrients, setNutrients] = useState<Nutrient[]>([]);
  const [sources, setSources] = useState<NutritionSource[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [totalFoods, setTotalFoods] = useState(0);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodDetails | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [foodDialogOpen, setFoodDialogOpen] = useState(false);
  const [foodEditing, setFoodEditing] = useState<FoodDetails | null>(null);
  const [foodForm, setFoodForm] = useState<FoodForm>(EMPTY_FOOD_FORM);
  const [foodSaving, setFoodSaving] = useState(false);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [groupEditing, setGroupEditing] = useState<FoodGroup | null>(null);
  const [groupForm, setGroupForm] = useState<GroupForm>(EMPTY_GROUP_FORM);
  const [groupSaving, setGroupSaving] = useState(false);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [variantEditing, setVariantEditing] = useState<FoodVariant | null>(
    null,
  );
  const [variantForm, setVariantForm] =
    useState<VariantForm>(EMPTY_VARIANT_FORM);
  const [variantSaving, setVariantSaving] = useState(false);
  const [nutrientSourceId, setNutrientSourceId] = useState("");
  const [nutrientValues, setNutrientValues] = useState<Record<number, string>>(
    {},
  );
  const [nutrientSaving, setNutrientSaving] = useState(false);
  const [portionDraft, setPortionDraft] = useState<FoodPortion[]>([]);
  const [portionSaving, setPortionSaving] = useState(false);

  const selectedVariant = useMemo(
    () =>
      selectedFood?.variants.find(
        (variant) => String(variant.id) === selectedVariantId,
      ) ?? null,
    [selectedFood, selectedVariantId],
  );

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    void Promise.all([
      api.get<FoodGroup[]>("/food-groups"),
      api.get<Nutrient[]>("/nutrients"),
      api.get<NutritionSource[]>("/nutrition-sources"),
    ])
      .then(([nextGroups, nextNutrients, nextSources]) => {
        if (cancelled) return;
        setGroups(nextGroups);
        setNutrients(nextNutrients);
        setSources(nextSources);
        setNutrientSourceId(
          nextSources.length ? String(nextSources[0].id) : "",
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadingError(errorMessage(error));
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setLoadingError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (search.trim()) params.set("search", search.trim());
      if (groupFilter !== "all") params.set("groupId", groupFilter);
      void api
        .get<PagedFoods>(`/foods?${params.toString()}`)
        .then((result) => {
          if (cancelled) return;
          setFoods(result.items);
          setTotalFoods(result.total);
        })
        .catch((error: unknown) => {
          if (!cancelled) setLoadingError(errorMessage(error));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [authLoading, user, page, search, groupFilter]);

  useEffect(() => {
    if (!selectedVariant) {
      setNutrientValues({});
      setPortionDraft([]);
      return;
    }
    const nextValues: Record<number, string> = {};
    for (const value of selectedVariant.nutrients) {
      if (String(value.sourceId) === nutrientSourceId) {
        nextValues[value.nutrientId] = amountPer100g(value);
      }
    }
    setNutrientValues(nextValues);
    setPortionDraft(
      selectedVariant.portions.map((portion) => ({ ...portion })),
    );
  }, [selectedVariant, nutrientSourceId]);

  const refreshFoods = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (search.trim()) params.set("search", search.trim());
    if (groupFilter !== "all") params.set("groupId", groupFilter);
    const result = await api.get<PagedFoods>(`/foods?${params.toString()}`);
    setFoods(result.items);
    setTotalFoods(result.total);
  }, [groupFilter, page, search]);

  const loadFood = async (id: number, preferredVariantId?: number) => {
    try {
      const details = await api.get<FoodDetails>(`/foods/${id}`);
      setSelectedFood(details);
      setSelectedVariantId(
        String(
          details.variants.some((variant) => variant.id === preferredVariantId)
            ? preferredVariantId
            : (details.variants[0]?.id ?? ""),
        ),
      );
    } catch (error) {
      toast({
        title: "No se pudo cargar el alimento",
        description: errorMessage(error),
        variant: "destructive",
      });
    }
  };

  const openCreateFood = () => {
    setFoodEditing(null);
    setFoodForm(EMPTY_FOOD_FORM);
    setFoodDialogOpen(true);
  };

  const openEditFood = (food: FoodDetails) => {
    setFoodEditing(food);
    setFoodForm({
      code: food.code,
      name: food.name,
      description: food.description ?? "",
      defaultUnit: food.defaultUnit,
      groupIds: food.groups.map((group) => group.id),
    });
    setFoodDialogOpen(true);
  };

  const saveFood = async () => {
    if (!foodForm.code.trim() || !foodForm.name.trim()) {
      toast({
        title: "Completa los datos del alimento",
        description: "El código y el nombre son requeridos.",
        variant: "destructive",
      });
      return;
    }
    setFoodSaving(true);
    try {
      const payload = {
        code: foodForm.code.trim(),
        name: foodForm.name.trim(),
        description: foodForm.description.trim() || null,
        defaultUnit: foodForm.defaultUnit.trim() || "g",
        groupIds: foodForm.groupIds,
      };
      const saved = foodEditing
        ? await api.patch<Food>(`/foods/${foodEditing.id}`, payload)
        : await api.post<Food>("/foods", payload);
      setFoodDialogOpen(false);
      await refreshFoods();
      await loadFood(saved.id);
      toast({
        title: foodEditing ? "Alimento actualizado" : "Alimento creado",
        description: "La variante base está lista para configurar.",
      });
    } catch (error) {
      toast({
        title: "No se pudo guardar el alimento",
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setFoodSaving(false);
    }
  };

  const deactivateFood = async (food: FoodDetails) => {
    if (!window.confirm(`¿Desactivar "${food.name}" del catálogo?`)) return;
    try {
      await api.delete<void>(`/foods/${food.id}`);
      setSelectedFood(null);
      await refreshFoods();
      toast({ title: "Alimento desactivado" });
    } catch (error) {
      toast({
        title: "No se pudo desactivar el alimento",
        description: errorMessage(error),
        variant: "destructive",
      });
    }
  };

  const openCreateGroup = () => {
    setGroupEditing(null);
    setGroupForm(EMPTY_GROUP_FORM);
    setGroupDialogOpen(true);
  };

  const openEditGroup = (group: FoodGroup) => {
    setGroupEditing(group);
    setGroupForm({
      code: group.code,
      name: group.name,
      description: group.description ?? "",
      parentId: group.parentId == null ? "" : String(group.parentId),
      sortOrder: String(group.sortOrder),
    });
    setGroupDialogOpen(true);
  };

  const saveGroup = async () => {
    if (!groupForm.code.trim() || !groupForm.name.trim()) {
      toast({
        title: "Completa los datos del grupo",
        description: "El código y el nombre son requeridos.",
        variant: "destructive",
      });
      return;
    }
    setGroupSaving(true);
    try {
      const payload = {
        code: groupForm.code.trim(),
        name: groupForm.name.trim(),
        description: groupForm.description.trim() || null,
        parentId: groupForm.parentId ? Number(groupForm.parentId) : null,
        sortOrder: Number(groupForm.sortOrder) || 0,
      };
      if (groupEditing) {
        await api.patch<FoodGroup>(`/food-groups/${groupEditing.id}`, payload);
      } else {
        await api.post<FoodGroup>("/food-groups", payload);
      }
      setGroups(await api.get<FoodGroup[]>("/food-groups"));
      setGroupDialogOpen(false);
      await refreshFoods();
      if (selectedFood) await loadFood(selectedFood.id, selectedVariant?.id);
      toast({ title: groupEditing ? "Grupo actualizado" : "Grupo creado" });
    } catch (error) {
      toast({
        title: "No se pudo guardar el grupo",
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setGroupSaving(false);
    }
  };

  const deactivateGroup = async (group: FoodGroup) => {
    if (!window.confirm(`¿Desactivar el grupo "${group.name}"?`)) return;
    try {
      await api.delete<void>(`/food-groups/${group.id}`);
      setGroups(await api.get<FoodGroup[]>("/food-groups"));
      if (groupFilter === String(group.id)) setGroupFilter("all");
      await refreshFoods();
      if (selectedFood) await loadFood(selectedFood.id, selectedVariant?.id);
      toast({ title: "Grupo desactivado" });
    } catch (error) {
      toast({
        title: "No se pudo desactivar el grupo",
        description: errorMessage(error),
        variant: "destructive",
      });
    }
  };

  const openVariantDialog = (variant?: FoodVariant) => {
    setVariantEditing(variant ?? null);
    setVariantForm(
      variant
        ? {
            code: variant.code,
            name: variant.name,
            preparation: variant.preparation ?? "",
            edibleState: variant.edibleState ?? "",
          }
        : EMPTY_VARIANT_FORM,
    );
    setVariantDialogOpen(true);
  };

  const saveVariant = async () => {
    if (!selectedFood || !variantForm.code.trim() || !variantForm.name.trim()) {
      toast({
        title: "Completa los datos de la variante",
        description: "El código y el nombre son requeridos.",
        variant: "destructive",
      });
      return;
    }
    setVariantSaving(true);
    try {
      const payload = {
        code: variantForm.code.trim(),
        name: variantForm.name.trim(),
        preparation: variantForm.preparation.trim() || null,
        edibleState: variantForm.edibleState.trim() || null,
      };
      const saved = variantEditing
        ? await api.patch<FoodVariant>(
            `/food-variants/${variantEditing.id}`,
            payload,
          )
        : await api.post<FoodVariant>(
            `/foods/${selectedFood.id}/variants`,
            payload,
          );
      setVariantDialogOpen(false);
      await loadFood(selectedFood.id, saved.id);
      toast({
        title: variantEditing ? "Variante actualizada" : "Variante creada",
      });
    } catch (error) {
      toast({
        title: "No se pudo guardar la variante",
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setVariantSaving(false);
    }
  };

  const deactivateVariant = async (variant: FoodVariant) => {
    if (!window.confirm(`¿Desactivar la variante "${variant.name}"?`)) return;
    try {
      await api.delete<void>(`/food-variants/${variant.id}`);
      if (selectedFood) await loadFood(selectedFood.id);
      toast({ title: "Variante desactivada" });
    } catch (error) {
      toast({
        title: "No se pudo desactivar la variante",
        description: errorMessage(error),
        variant: "destructive",
      });
    }
  };

  const saveNutrients = async () => {
    if (!selectedVariant || !nutrientSourceId) return;
    const entries = Object.entries(nutrientValues)
      .filter(([, amount]) => amount.trim() !== "")
      .map(([nutrientId, amount]) => ({
        nutrientId: Number(nutrientId),
        amount: Number(amount),
      }));
    if (
      entries.some(
        (entry) => !Number.isFinite(entry.amount) || entry.amount < 0,
      )
    ) {
      toast({
        title: "Revisa los valores nutricionales",
        description: "Cada valor debe ser un número igual o mayor que cero.",
        variant: "destructive",
      });
      return;
    }
    setNutrientSaving(true);
    try {
      await api.put(`/food-variants/${selectedVariant.id}/nutrients`, {
        sourceId: Number(nutrientSourceId),
        basisQuantity: 100,
        basisUnit: "g",
        nutrients: entries,
      });
      if (selectedFood) await loadFood(selectedFood.id, selectedVariant.id);
      toast({ title: "Composición nutricional guardada" });
    } catch (error) {
      toast({
        title: "No se pudo guardar la composición",
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setNutrientSaving(false);
    }
  };

  const savePortions = async () => {
    if (!selectedVariant) return;
    if (
      portionDraft.some(
        (portion) =>
          !portion.code.trim() ||
          !portion.name.trim() ||
          !Number.isFinite(Number(portion.quantity)) ||
          Number(portion.quantity) <= 0 ||
          !Number.isFinite(Number(portion.gramsEquivalent)) ||
          Number(portion.gramsEquivalent) <= 0,
      )
    ) {
      toast({
        title: "Revisa las porciones",
        description: "Completa código, nombre, cantidad y gramos equivalentes.",
        variant: "destructive",
      });
      return;
    }
    setPortionSaving(true);
    try {
      await api.put(`/food-variants/${selectedVariant.id}/portions`, {
        portions: portionDraft.map((portion) => ({
          ...(portion.id ? { id: portion.id } : {}),
          code: portion.code.trim(),
          name: portion.name.trim(),
          quantity: Number(portion.quantity),
          unit: portion.unit.trim() || "pieza",
          gramsEquivalent: Number(portion.gramsEquivalent),
          isDefault: portion.isDefault,
        })),
      });
      if (selectedFood) await loadFood(selectedFood.id, selectedVariant.id);
      toast({ title: "Porciones guardadas" });
    } catch (error) {
      toast({
        title: "No se pudieron guardar las porciones",
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setPortionSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const maxPage = Math.max(1, Math.ceil(totalFoods / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Catálogo nutricional
          </h1>
          <p className="mt-1 text-muted-foreground">
            Administra alimentos, grupos, variantes, porciones y nutrientes.
          </p>
        </div>
        <Button onClick={openCreateFood}>
          <Plus className="mr-2 size-4" />
          Nuevo alimento
        </Button>
      </div>

      {loadingError && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
        >
          {loadingError}
        </p>
      )}
      {sources.some((source) =>
        source.notes?.toLowerCase().includes("sintéticos"),
      ) && (
        <p className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
          Este catálogo incluye una fuente de demostración sintética. Sus
          valores son ilustrativos y no deben usarse para atención clínica.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(300px,.8fr)_minmax(0,1.2fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Alimentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por nombre, código o descripción"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <Select
                value={groupFilter}
                onValueChange={(value) => {
                  setGroupFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar por grupo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los grupos</SelectItem>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={String(group.id)}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="max-h-[560px] space-y-2 overflow-y-auto">
                {loading ? (
                  <p
                    role="status"
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    Cargando alimentos...
                  </p>
                ) : foods.length ? (
                  foods.map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => void loadFood(food.id)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 ${
                        selectedFood?.id === food.id
                          ? "border-primary bg-primary/5"
                          : ""
                      }`}
                    >
                      <span className="block font-medium">{food.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {food.code} · Unidad: {food.defaultUnit}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No hay alimentos con estos filtros.
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>{totalFoods} resultados</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-8"
                    disabled={page <= 1}
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <span>
                    {page} / {maxPage}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-8"
                    disabled={page >= maxPage}
                    onClick={() =>
                      setPage((current) => Math.min(maxPage, current + 1))
                    }
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Grupos de alimentos</CardTitle>
              <Button size="sm" variant="outline" onClick={openCreateGroup}>
                <Plus className="mr-1 size-4" />
                Agregar
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center gap-2 rounded-md border px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{group.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {group.code}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar grupo ${group.name}`}
                    onClick={() => openEditGroup(group)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Desactivar grupo ${group.name}`}
                    onClick={() => void deactivateGroup(group)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {!groups.length && (
                <p className="text-sm text-muted-foreground">
                  No hay grupos activos.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {selectedFood ? (
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div className="min-w-0">
                  <CardTitle>{selectedFood.name}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedFood.code} · {selectedFood.defaultUnit}
                  </p>
                  {selectedFood.description && (
                    <p className="mt-2 text-sm">{selectedFood.description}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedFood.groups.map((group) => (
                      <Badge key={group.id} variant="secondary">
                        {group.name}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Editar alimento"
                    onClick={() => openEditFood(selectedFood)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Desactivar alimento"
                    onClick={() => void deactivateFood(selectedFood)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">Variantes</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openVariantDialog()}
                >
                  <Plus className="mr-1 size-4" />
                  Agregar variante
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  value={selectedVariantId}
                  onValueChange={setSelectedVariantId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar variante" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedFood.variants.map((variant) => (
                      <SelectItem key={variant.id} value={String(variant.id)}>
                        {variant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedVariant && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
                    <div>
                      <p className="text-sm font-medium">
                        {selectedVariant.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedVariant.code}
                        {selectedVariant.preparation
                          ? ` · ${selectedVariant.preparation}`
                          : ""}
                        {selectedVariant.edibleState
                          ? ` · ${selectedVariant.edibleState}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Editar variante"
                        onClick={() => openVariantDialog(selectedVariant)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Desactivar variante"
                        onClick={() => void deactivateVariant(selectedVariant)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                )}
                {!selectedFood.variants.length && (
                  <p className="text-sm text-muted-foreground">
                    Agrega una variante para registrar su composición
                    nutricional.
                  </p>
                )}
              </CardContent>
            </Card>

            {selectedVariant && (
              <>
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">
                          Composición nutricional
                        </CardTitle>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Cantidades por 100 g comestibles. Fibra y azúcares en
                          g/100 g equivalen al porcentaje en peso.
                        </p>
                      </div>
                      <Select
                        value={nutrientSourceId}
                        onValueChange={setNutrientSourceId}
                      >
                        <SelectTrigger className="w-full sm:w-64">
                          <SelectValue placeholder="Fuente de datos" />
                        </SelectTrigger>
                        <SelectContent>
                          {sources.map((source) => (
                            <SelectItem
                              key={source.id}
                              value={String(source.id)}
                            >
                              {source.name} · {source.version}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {sources.length === 0 || nutrients.length === 0 ? (
                      <p className="rounded-md border border-amber-500/30 p-3 text-sm">
                        No hay fuentes o nutrientes configurados. Ejecuta la
                        semilla del catálogo o registra una fuente antes de
                        capturar valores.
                      </p>
                    ) : (
                      <>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {nutrients.map((nutrient) => {
                            const amount = nutrientValues[nutrient.id] ?? "";
                            const percentageNutrient =
                              nutrient.code === "fiber_g" ||
                              nutrient.code === "sugars_g";
                            return (
                              <div key={nutrient.id} className="space-y-1.5">
                                <Label htmlFor={`nutrient-${nutrient.id}`}>
                                  {nutrient.name} ({nutrient.unit})
                                </Label>
                                <div className="relative">
                                  <Input
                                    id={`nutrient-${nutrient.id}`}
                                    type="number"
                                    min="0"
                                    step="0.000001"
                                    value={amount}
                                    onChange={(event) =>
                                      setNutrientValues((current) => ({
                                        ...current,
                                        [nutrient.id]: event.target.value,
                                      }))
                                    }
                                    placeholder="Sin dato"
                                    className={
                                      percentageNutrient ? "pr-12" : ""
                                    }
                                  />
                                  {percentageNutrient && amount !== "" && (
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                      {Number(amount).toFixed(2)}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-end">
                          <Button
                            onClick={() => void saveNutrients()}
                            disabled={nutrientSaving || !nutrientSourceId}
                          >
                            {nutrientSaving ? (
                              <LoaderCircle className="mr-2 size-4 animate-spin" />
                            ) : (
                              <Save className="mr-2 size-4" />
                            )}
                            Guardar composición
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Porciones y equivalencias de peso
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Cada porción define una cantidad y su equivalente en
                      gramos. Las porciones quitadas se desactivan y se
                      conservan en planes anteriores.
                    </p>
                    {portionDraft.map((portion, index) => (
                      <div
                        key={portion.id ?? `new-${index}`}
                        className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_1fr_90px_90px_100px_32px]"
                      >
                        <Input
                          aria-label="Código de porción"
                          placeholder="Código"
                          value={portion.code}
                          onChange={(event) =>
                            setPortionDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, code: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                        <Input
                          aria-label="Nombre de porción"
                          placeholder="Nombre"
                          value={portion.name}
                          onChange={(event) =>
                            setPortionDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, name: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                        <Input
                          aria-label="Cantidad de porción"
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={portion.quantity}
                          onChange={(event) =>
                            setPortionDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, quantity: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                        <Input
                          aria-label="Gramos equivalentes"
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={portion.gramsEquivalent}
                          onChange={(event) =>
                            setPortionDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? {
                                      ...item,
                                      gramsEquivalent: event.target.value,
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                        <label className="flex items-center gap-2 text-xs">
                          <Checkbox
                            checked={portion.isDefault}
                            onCheckedChange={(checked) =>
                              setPortionDraft((current) =>
                                current.map((item, itemIndex) => ({
                                  ...item,
                                  isDefault:
                                    itemIndex === index && checked === true,
                                })),
                              )
                            }
                          />
                          Predeterminada
                        </label>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Quitar porción"
                          onClick={() =>
                            setPortionDraft((current) =>
                              current.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <Input
                          className="sm:col-span-2"
                          aria-label="Unidad de la porción"
                          placeholder="Unidad (pieza, taza...)"
                          value={portion.unit}
                          onChange={(event) =>
                            setPortionDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, unit: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                      </div>
                    ))}
                    <div className="flex flex-wrap justify-between gap-2">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setPortionDraft((current) => [
                            ...current,
                            {
                              code: "",
                              name: "",
                              quantity: "1",
                              unit: "pieza",
                              gramsEquivalent: "100",
                              isDefault: current.length === 0,
                            },
                          ])
                        }
                      >
                        <Plus className="mr-2 size-4" />
                        Agregar porción
                      </Button>
                      <Button
                        onClick={() => void savePortions()}
                        disabled={portionSaving}
                      >
                        {portionSaving ? (
                          <LoaderCircle className="mr-2 size-4 animate-spin" />
                        ) : (
                          <Save className="mr-2 size-4" />
                        )}
                        Guardar porciones
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        ) : (
          <Card className="flex min-h-64 items-center justify-center">
            <CardContent className="pt-6 text-center text-sm text-muted-foreground">
              Selecciona un alimento para editar sus datos y configuración.
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={foodDialogOpen} onOpenChange={setFoodDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {foodEditing ? "Editar alimento" : "Nuevo alimento"}
            </DialogTitle>
            <DialogDescription>
              Captura la identidad y los grupos del alimento. Después configura
              las variantes, nutrientes y porciones.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="food-code">Código *</Label>
                <Input
                  id="food-code"
                  value={foodForm.code}
                  onChange={(event) =>
                    setFoodForm((current) => ({
                      ...current,
                      code: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-name">Nombre *</Label>
                <Input
                  id="food-name"
                  value={foodForm.name}
                  onChange={(event) =>
                    setFoodForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-unit">Unidad base</Label>
                <Input
                  id="food-unit"
                  value={foodForm.defaultUnit}
                  onChange={(event) =>
                    setFoodForm((current) => ({
                      ...current,
                      defaultUnit: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-description">Descripción</Label>
                <Input
                  id="food-description"
                  value={foodForm.description}
                  onChange={(event) =>
                    setFoodForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Grupos</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {groups.map((group) => (
                  <label
                    key={group.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={foodForm.groupIds.includes(group.id)}
                      onCheckedChange={(checked) =>
                        setFoodForm((current) => ({
                          ...current,
                          groupIds:
                            checked === true
                              ? [...current.groupIds, group.id]
                              : current.groupIds.filter(
                                  (id) => id !== group.id,
                                ),
                        }))
                      }
                    />
                    {group.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setFoodDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={() => void saveFood()} disabled={foodSaving}>
                {foodSaving && (
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                )}
                Guardar alimento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {groupEditing ? "Editar grupo" : "Nuevo grupo"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="group-code">Código *</Label>
                <Input
                  id="group-code"
                  value={groupForm.code}
                  onChange={(event) =>
                    setGroupForm((current) => ({
                      ...current,
                      code: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-name">Nombre *</Label>
                <Input
                  id="group-name"
                  value={groupForm.name}
                  onChange={(event) =>
                    setGroupForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="group-parent">Grupo superior</Label>
              <Select
                value={groupForm.parentId || "none"}
                onValueChange={(value) =>
                  setGroupForm((current) => ({
                    ...current,
                    parentId: value === "none" ? "" : value,
                  }))
                }
              >
                <SelectTrigger id="group-parent">
                  <SelectValue placeholder="Sin grupo superior" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin grupo superior</SelectItem>
                  {groups
                    .filter((group) => group.id !== groupEditing?.id)
                    .map((group) => (
                      <SelectItem key={group.id} value={String(group.id)}>
                        {group.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="group-sort">Orden</Label>
                <Input
                  id="group-sort"
                  type="number"
                  min="0"
                  value={groupForm.sortOrder}
                  onChange={(event) =>
                    setGroupForm((current) => ({
                      ...current,
                      sortOrder: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-description">Descripción</Label>
                <Input
                  id="group-description"
                  value={groupForm.description}
                  onChange={(event) =>
                    setGroupForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setGroupDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={() => void saveGroup()} disabled={groupSaving}>
                {groupSaving && (
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                )}
                Guardar grupo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={variantDialogOpen} onOpenChange={setVariantDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {variantEditing ? "Editar variante" : "Nueva variante"}
            </DialogTitle>
            <DialogDescription>
              Por ejemplo, crudo/cocido o con/sin cáscara. Cada variante tiene
              su propia composición.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="variant-code">Código *</Label>
                <Input
                  id="variant-code"
                  value={variantForm.code}
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      code: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="variant-name">Nombre *</Label>
                <Input
                  id="variant-name"
                  value={variantForm.name}
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="variant-preparation">Preparación</Label>
                <Input
                  id="variant-preparation"
                  value={variantForm.preparation}
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      preparation: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="variant-state">Estado comestible</Label>
                <Input
                  id="variant-state"
                  value={variantForm.edibleState}
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      edibleState: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setVariantDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => void saveVariant()}
                disabled={variantSaving}
              >
                {variantSaving && (
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                )}
                Guardar variante
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
