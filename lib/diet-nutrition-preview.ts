export interface CatalogNutrient {
  sourceId: number
  sourceCode?: string
  sourceName?: string
  nutrientCode?: string
  nutrientUnit?: string
  amount?: string | number
  basisQuantity?: string | number
  basisUnit?: string
}

export interface PreviewItem {
  quantity: string
  quantityGrams?: string
  unit: "g" | "portion" | "exchange"
  nutritionSourceId?: number
  nutrients?: CatalogNutrient[]
}

const units = {
  energy_kcal: "kcal",
  protein_g: "g",
  carbohydrate_g: "g",
  fat_g: "g",
  fiber_g: "g",
  sugars_g: "g",
  water_ml: "ml",
} as const

export type PreviewNutrient = keyof typeof units
export type NutritionPreview = Record<PreviewNutrient, number | null>

const massFactors: Record<string, number> = { g: 1, kg: 1000, mg: 0.001 }

export function calculateNutritionPreview(
  items: PreviewItem[],
  hasLegacyFoods = false,
): NutritionPreview {
  const codes = Object.keys(units) as PreviewNutrient[]
  const result = Object.fromEntries(codes.map((code) => [code, null])) as NutritionPreview
  if (!items.length || hasLegacyFoods) return result

  for (const code of codes) {
    let total = 0
    let complete = true
    for (const item of items) {
      const quantity = Number(item.unit === "g" ? item.quantity : item.quantityGrams)
      const sources = new Set(item.nutrients?.map((value) => value.sourceId))
      const sourceId = item.nutritionSourceId ?? (sources.size === 1 ? [...sources][0] : undefined)
      const matches = item.nutrients?.filter((value) =>
        value.sourceId === sourceId && value.nutrientCode === code &&
        value.nutrientUnit?.toLowerCase() === units[code],
      ) ?? []
      const value = matches[0]
      const factor = massFactors[value?.basisUnit?.toLowerCase() ?? ""]
      const basis = Number(value?.basisQuantity)
      const amount = Number(value?.amount)
      if (!Number.isFinite(quantity) || quantity <= 0 ||
        matches.length !== 1 || !factor || !Number.isFinite(basis) || basis <= 0 ||
        value?.amount == null || !Number.isFinite(amount) || amount < 0) {
        complete = false
        break
      }
      total += quantity / (basis * factor) * amount
    }
    if (complete && Number.isFinite(total)) result[code] = Number(total.toFixed(3))
  }
  return result
}
