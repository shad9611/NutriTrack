import test from "node:test"
import assert from "node:assert/strict"
import { calculateNutritionPreview } from "../lib/diet-nutrition-preview.ts"

const nutrient = (amount, basisQuantity = 100, basisUnit = "g", sourceId = 1) => ({
  sourceId, nutrientCode: "energy_kcal", nutrientUnit: "kcal", amount, basisQuantity, basisUnit,
})

test("scales catalog energy by mass and combines foods", () => {
  const result = calculateNutritionPreview([
    { quantity: "150", unit: "g", nutrients: [nutrient(80)] },
    { quantity: "250", unit: "g", nutrients: [nutrient(80, 1, "kg")] },
  ])
  assert.equal(result.energy_kcal, 140)
  assert.equal(result.protein_g, null)
})

test("does not invent totals for missing, ambiguous or incompatible data", () => {
  const item = { quantity: "100", unit: "g", nutrients: [nutrient(80), nutrient(90, 100, "g", 2)] }
  assert.equal(calculateNutritionPreview([item]).energy_kcal, null)
  assert.equal(calculateNutritionPreview([{ ...item, nutritionSourceId: 2 }]).energy_kcal, 90)
  assert.equal(calculateNutritionPreview([{ ...item, unit: "portion" }]).energy_kcal, null)
  assert.equal(calculateNutritionPreview([{ ...item, nutrients: [nutrient(80, 100, "ml")] }]).energy_kcal, null)
  assert.equal(calculateNutritionPreview([item], true).energy_kcal, null)
})

test("uses the recorded gram equivalent for a portion", () => {
  const result = calculateNutritionPreview([
    { quantity: "2", quantityGrams: "150", unit: "portion", nutrients: [nutrient(80)] },
  ])
  assert.equal(result.energy_kcal, 120)
})
