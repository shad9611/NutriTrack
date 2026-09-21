export const enum GENDER {
    Female = '0',
    Male = '1'
}

export const EMPTY_DATA = {
  name: "",
  age: "",
  height: "",
  weight: "",
  activity: "1.375",
  gender: GENDER.Female
} as const;

export const INPUT_LIMITS = {
  age: 100,
  weight: 300,
  height: 250,
} as const;

export const ACTIVITY_LEVELS = [
    { value: '1.2', label: 'Sedentario'},
    { value: '1.375', label: 'Ligera'},
    { value: '1.55', label: 'Moderada'},
    { value: '1.725', label: 'Intensa'},
    { value: '1.9', label: 'Muy intensa'},
]

export const GENDER_OPTIONS = [
    { value: GENDER.Female, label: 'Mujer' },
    { value: GENDER.Male, label: 'Hombre' }
]
