/** Salary-page inflation adjustment. The ratio matches the homepage CPI formula. */

export interface SalaryAdjustment {
  originalSalary: number
  adjustedSalary: number
  /** (endIndex - startIndex) / startIndex, a ratio rather than a percent. */
  inflationRate: number
  purchasingPowerLoss: number
  yearsDifference: number
  currency: string
  fromYear: number
  toYear: number
  requiredAnnualGrowthRate: number
  compoundAnnualInflationRate: number
  salaryIncreaseNeeded: number
}

export function adjustSalary(input: {
  salary: number
  startIndex: number
  endIndex: number
  fromYear: number
  toYear: number
  currency: string
}): SalaryAdjustment {
  const inflationRate = (input.endIndex - input.startIndex) / input.startIndex
  const adjustedSalary = input.salary * (1 + inflationRate)
  const purchasingPowerLoss = ((adjustedSalary - input.salary) / input.salary) * 100
  const yearsDifference = input.toYear - input.fromYear
  const compoundAnnualInflationRate = Math.pow(input.endIndex / input.startIndex, 1 / yearsDifference) - 1
  const requiredAnnualGrowthRate = compoundAnnualInflationRate * 100
  const salaryIncreaseNeeded = adjustedSalary - input.salary

  return {
    originalSalary: input.salary,
    adjustedSalary,
    inflationRate,
    purchasingPowerLoss,
    yearsDifference,
    currency: input.currency,
    fromYear: input.fromYear,
    toYear: input.toYear,
    requiredAnnualGrowthRate,
    compoundAnnualInflationRate,
    salaryIncreaseNeeded,
  }
}

/** Salary page display: whole currency units. */
export function formatSalaryCurrency(amount: number, currencyCode: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatSignedPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`
}
