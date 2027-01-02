export interface CatalogFood {
  id: number
  code: string
  name: string
  description: string | null
  defaultUnit: string
  foodType?: "ingredient" | "prepared"
  specifications?: string | null
}

export interface CatalogGroup { id: number; name: string; parentId?: number | null }
export interface CatalogValue {
  nutrientCode: string
  nutrientUnit: string
  amount: string
  basisQuantity: string
  basisUnit: string
  sourceId: number
  sourceName: string
  sourceCode?: string
}
export interface CatalogVariant {
  id: number
  name: string
  preparation?: string | null
  preparationInstructions?: string | null
  edibleState?: string | null
  nutrients: CatalogValue[]
  portions: { id: number; code: string; name: string; gramsEquivalent: string; isDefault: boolean }[]
}
export interface CatalogFoodDetails extends CatalogFood {
  groups: CatalogGroup[]
  variants: CatalogVariant[]
}

export const nutrientFields = [
  { key: "energyKcal", code: "energy_kcal", label: "Energía (kcal)", max: 99999999 },
  { key: "proteinG", code: "protein_g", label: "Proteínas (g)", max: 100 },
  { key: "carbohydrateG", code: "carbohydrate_g", label: "Carbohidratos (g)", max: 100 },
  { key: "fatG", code: "fat_g", label: "Lípidos (g)", max: 100 },
] as const

export function compositionPer100g(values: CatalogValue[]) {
  const source = values.find((value) => value.sourceCode === "manual")?.sourceId ?? values[0]?.sourceId
  const selected = values.filter((value) => value.sourceId === source)
  return Object.fromEntries(nutrientFields.map(({ key, code }) => {
    const value = selected.find((item) => item.nutrientCode === code)
    if (!value) return [key, ""]
    const factor = value.basisUnit === "g" ? 1 : value.basisUnit === "kg" ? 1000 : value.basisUnit === "mg" ? 0.001 : 0
    const basis = Number(value.basisQuantity) * factor
    return [key, basis > 0 ? String(Number((Number(value.amount) * 100 / basis).toFixed(6))) : ""]
  })) as Record<typeof nutrientFields[number]["key"], string>
}
