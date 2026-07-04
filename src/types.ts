export interface ShiftConfig {
  shiftIn: string; // "07:45"
  shiftOut: string; // "17:15"
  mealBreak: number; // minutes, e.g. 30
  workDaysPerWeek: number; // default 5
  standardDailyHours: number; // default 8
  standardWeeklyHours: number; // default 40
}

export interface TaxBracket {
  threshold: number; // income up to this amount
  rate: number; // percentage, e.g. 0.15
}

export interface Deduction {
  id: string;
  name: string;
  value: number; // percentage or flat amount
  type: 'percent' | 'flat';
  preTax: boolean;
}

export interface TaxConfig {
  region: string; // "US-Fed", "UK", "Canada", "Custom"
  brackets: TaxBracket[];
  deductions: Deduction[];
  standardDeduction: number;
}

export interface SalaryConfig {
  mode: 'hourly' | 'salaried';
  hourlyRate: number; // e.g. 25
  annualSalary: number; // e.g. 52000
}

export interface ChartColors {
  baseline: string;
  extended: string;
  trend1: string;
  trend2: string;
}

export interface ScenarioTemplate {
  id: string;
  name: string;
  salary: SalaryConfig;
  shift: ShiftConfig;
  tax: TaxConfig;
  createdAt: string;
}

export interface CalculationResult {
  rawDailyHours: number;
  paidDailyHours: number;
  paidWeeklyHours: number;
  extraWeeklyHours: number;
  totalHoursOverPeriod: number; // e.g., 13 weeks
  totalExtraHoursOverPeriod: number;
  
  // Gross earnings
  hourlyRate: number;
  grossDaily: number;
  grossWeekly: number;
  grossMonthly: number;
  grossAnnual: number;
  
  // Salary analysis
  effectiveHourlyRate: number; // for salaried mode
  hourlyValueDrop: number;
  straightTimeLoss: number;
  overtimeValueLoss: number;

  // Taxes & Deductions
  totalTaxAnnual: number;
  totalDeductionsAnnual: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  netDaily: number;
}

export interface MarketBenchmark {
  role: string;
  percentile25: number;
  median: number;
  percentile75: number;
  growthTrend: number; // percentage, e.g. +3.4%
}
