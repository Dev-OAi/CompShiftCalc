import { SalaryConfig, ShiftConfig, TaxConfig, CalculationResult, TaxBracket, MarketBenchmark } from '../types';

// Convert HH:MM to decimal hours
export function parseTimeToHours(timeString: string): number {
  if (!timeString) return 0;
  const [hoursStr, minutesStr] = timeString.split(':');
  const hours = parseInt(hoursStr, 10) || 0;
  const minutes = parseInt(minutesStr, 10) || 0;
  return hours + minutes / 60;
}

// Convert decimal hours to HH:MM format
export function formatHoursToTime(hoursDec: number): string {
  const hours = Math.floor(hoursDec);
  const minutes = Math.round((hoursDec - hours) * 60);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// Convert "HH:MM" 24-hour format string to "h:mm AM/PM" format
export function formatTimeTo12Hour(timeStr: string): string {
  if (!timeStr) return '';
  const [hoursStr, minutesStr] = timeStr.split(':');
  let hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10) || 0;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const minutesFormatted = minutes.toString().padStart(2, '0');
  return `${hours}:${minutesFormatted} ${ampm}`;
}

export const REGION_PRESETS: Record<string, TaxConfig> = {
  'US-Fed': {
    region: 'United States (Federal 2026)',
    standardDeduction: 15000,
    brackets: [
      { threshold: 11600, rate: 0.10 },
      { threshold: 47150, rate: 0.12 },
      { threshold: 100525, rate: 0.22 },
      { threshold: 191950, rate: 0.24 },
      { threshold: 243725, rate: 0.32 },
      { threshold: 609350, rate: 0.35 },
      { threshold: Infinity, rate: 0.37 }
    ],
    deductions: [
      { id: 'ss', name: 'Social Security (FICA)', value: 6.2, type: 'percent', preTax: false },
      { id: 'med', name: 'Medicare', value: 1.45, type: 'percent', preTax: false },
      { id: 'health', name: 'Standard Health Ins.', value: 1500, type: 'flat', preTax: true }
    ]
  },
  'UK': {
    region: 'United Kingdom (PAYE 2026/27)',
    standardDeduction: 12570, // Personal Allowance
    brackets: [
      { threshold: 50270, rate: 0.20 },
      { threshold: 125140, rate: 0.40 },
      { threshold: Infinity, rate: 0.45 }
    ],
    deductions: [
      { id: 'ni', name: 'National Insurance', value: 8.0, type: 'percent', preTax: false },
      { id: 'pension', name: 'Auto-Enrolment Pension', value: 5.0, type: 'percent', preTax: true }
    ]
  },
  'Canada': {
    region: 'Canada (Federal 2026)',
    standardDeduction: 15705, // Basic Personal Amount
    brackets: [
      { threshold: 55867, rate: 0.15 },
      { threshold: 111733, rate: 0.205 },
      { threshold: 173205, rate: 0.26 },
      { threshold: 246752, rate: 0.29 },
      { threshold: Infinity, rate: 0.33 }
    ],
    deductions: [
      { id: 'cpp', name: 'CPP (Canada Pension Plan)', value: 5.95, type: 'percent', preTax: false },
      { id: 'ei', name: 'EI (Employment Insurance)', value: 1.66, type: 'percent', preTax: false }
    ]
  },
  'Custom': {
    region: 'Custom Settings',
    standardDeduction: 0,
    brackets: [
      { threshold: 50000, rate: 0.15 },
      { threshold: Infinity, rate: 0.25 }
    ],
    deductions: [
      { id: 'custom-tax', name: 'Local Flat Tax', value: 3.0, type: 'percent', preTax: false }
    ]
  }
};

export function calculateEarnings(
  salary: SalaryConfig,
  shift: ShiftConfig,
  tax: TaxConfig,
  overtimeMultiplier: number = 1.5,
  periodWeeks: number = 13 // 3 months default
): CalculationResult {
  // 1. Shift calculation
  const inHours = parseTimeToHours(shift.shiftIn);
  const outHours = parseTimeToHours(shift.shiftOut);
  
  let rawDailyHours = outHours - inHours;
  if (rawDailyHours < 0) {
    // Over midnight shift handling
    rawDailyHours += 24;
  }
  
  const mealHours = shift.mealBreak / 60;
  const paidDailyHours = Math.max(0, rawDailyHours - mealHours);
  const paidWeeklyHours = paidDailyHours * shift.workDaysPerWeek;
  
  const extraWeeklyHours = Math.max(0, paidWeeklyHours - shift.standardWeeklyHours);
  const totalHoursOverPeriod = paidWeeklyHours * periodWeeks;
  const totalExtraHoursOverPeriod = extraWeeklyHours * periodWeeks;

  // 2. Gross calculation
  let hourlyRate = 0;
  let grossAnnual = 0;

  if (salary.mode === 'hourly') {
    hourlyRate = salary.hourlyRate;
    // Overtime pay calculation
    const regularWeeklyHours = Math.min(paidWeeklyHours, shift.standardWeeklyHours);
    const otWeeklyHours = Math.max(0, paidWeeklyHours - shift.standardWeeklyHours);
    
    const weeklyGross = (regularWeeklyHours * hourlyRate) + (otWeeklyHours * hourlyRate * overtimeMultiplier);
    grossAnnual = weeklyGross * 52;
  } else {
    // Salaried mode
    grossAnnual = salary.annualSalary;
    // Baseline rate assumes standard work week (e.g. 40 hours)
    hourlyRate = grossAnnual / (shift.standardWeeklyHours * 52);
  }

  const grossWeekly = grossAnnual / 52;
  const grossMonthly = grossAnnual / 12;
  const grossDaily = grossWeekly / shift.workDaysPerWeek;

  // 3. Salaried Analysis (Gain/Loss)
  let effectiveHourlyRate = hourlyRate;
  let hourlyValueDrop = 0;
  let straightTimeLoss = 0;
  let overtimeValueLoss = 0;

  if (salary.mode === 'salaried') {
    // For fixed salary, working more hours drops your effective rate
    effectiveHourlyRate = paidWeeklyHours > 0 ? (grossAnnual / (paidWeeklyHours * 52)) : 0;
    hourlyValueDrop = Math.max(0, hourlyRate - effectiveHourlyRate);
    straightTimeLoss = totalExtraHoursOverPeriod * hourlyRate;
    overtimeValueLoss = totalExtraHoursOverPeriod * hourlyRate * overtimeMultiplier;
  } else {
    // For hourly, you gain money by working extra hours!
    effectiveHourlyRate = paidWeeklyHours > 0 ? (grossAnnual / (paidWeeklyHours * 52)) : 0;
    hourlyValueDrop = hourlyRate - effectiveHourlyRate; // will be negative if OT
    straightTimeLoss = -(totalExtraHoursOverPeriod * hourlyRate);
    overtimeValueLoss = -(totalExtraHoursOverPeriod * hourlyRate * overtimeMultiplier);
  }

  // 4. Taxes & Deductions
  // Pre-tax deductions and standard deduction reduce taxable income
  let preTaxDeductionsSum = 0;
  let postTaxDeductionsSum = 0;

  // Calculate deductions
  tax.deductions.forEach(d => {
    let deductionAmount = 0;
    if (d.type === 'percent') {
      deductionAmount = (d.value / 100) * grossAnnual;
    } else {
      deductionAmount = d.value;
    }

    if (d.preTax) {
      preTaxDeductionsSum += deductionAmount;
    } else {
      postTaxDeductionsSum += deductionAmount;
    }
  });

  const taxableIncome = Math.max(0, grossAnnual - tax.standardDeduction - preTaxDeductionsSum);

  // Progressive Tax Bracket Calculation
  let totalTaxAnnual = 0;
  let previousThreshold = 0;

  for (let i = 0; i < tax.brackets.length; i++) {
    const bracket = tax.brackets[i];
    const currentThreshold = bracket.threshold;
    const rate = bracket.rate;

    if (taxableIncome > previousThreshold) {
      const taxableInThisBracket = Math.min(taxableIncome - previousThreshold, currentThreshold - previousThreshold);
      totalTaxAnnual += taxableInThisBracket * rate;
    }
    previousThreshold = currentThreshold;
  }

  const totalDeductionsAnnual = preTaxDeductionsSum + postTaxDeductionsSum;
  const netAnnual = Math.max(0, grossAnnual - totalTaxAnnual - totalDeductionsAnnual);
  const netMonthly = netAnnual / 12;
  const netWeekly = netAnnual / 52;
  const netDaily = netWeekly / shift.workDaysPerWeek;

  return {
    rawDailyHours,
    paidDailyHours,
    paidWeeklyHours,
    extraWeeklyHours,
    totalHoursOverPeriod,
    totalExtraHoursOverPeriod,
    hourlyRate,
    grossDaily,
    grossWeekly,
    grossMonthly,
    grossAnnual,
    effectiveHourlyRate,
    hourlyValueDrop,
    straightTimeLoss,
    overtimeValueLoss,
    totalTaxAnnual,
    totalDeductionsAnnual,
    netAnnual,
    netMonthly,
    netWeekly,
    netDaily
  };
}

// Pre-configured Market Benchmarks for comparison
export const MARKET_BENCHMARKS: MarketBenchmark[] = [
  { role: 'General Services & Support', percentile25: 16.50, median: 21.00, percentile75: 28.50, growthTrend: 2.8 },
  { role: 'Retail & Hospitality Lead', percentile25: 15.00, median: 19.50, percentile75: 25.00, growthTrend: 1.5 },
  { role: 'Healthcare Assistant / Tech', percentile25: 22.00, median: 28.00, percentile75: 38.00, growthTrend: 4.2 },
  { role: 'Administrative / Office Manager', percentile25: 19.00, median: 25.00, percentile75: 32.50, growthTrend: 3.1 },
  { role: 'Software Support Engineer', percentile25: 28.00, median: 38.00, percentile75: 52.00, growthTrend: 5.6 },
  { role: 'Logistics & Warehouse Manager', percentile25: 20.00, median: 26.50, percentile75: 35.00, growthTrend: 3.8 }
];
