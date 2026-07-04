const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// Replace flatSalary calculation:
code = code.replace(
  "const flatSalary = salary.mode === 'hourly' ? (config.weeklyPay * 52) : salary.annualSalary;",
  "const flatSalary = salary.mode === 'hourly' ? (analysis.baseWeeklyPay * 52) : salary.annualSalary;"
);

code = code.replace(
  "const r = config.weeklyPay / xVal;",
  "const r = salary.mode === 'hourly' ? (getWorth(xVal) / xVal) : (config.weeklyPay / xVal);"
);

// We need to export baseWeeklyPay and extWeeklyPay from analysis
code = code.replace(
  "const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;",
  "const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;\n    return {\n      baseEffectiveRate, extEffectiveRate, rateErosion, rateErosionPercent, weeklyHoursLost, yearlyHoursLost, periodHoursLost, weeklyStraightLoss, yearlyStraightLoss, periodStraightLoss, weeklyOvertimeLoss, yearlyOvertimeLoss, periodOvertimeLoss, baseWeeklyPay, extWeeklyPay\n    };\n  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);\n\n  // Remove old return"
);
// wait, the old return is already there:
code = code.replace(
  /return \{\n      baseEffectiveRate,\n      extEffectiveRate,\n      rateErosion,\n      rateErosionPercent,\n      weeklyHoursLost,\n      yearlyHoursLost,\n      periodHoursLost,\n      weeklyStraightLoss,\n      yearlyStraightLoss,\n      periodStraightLoss,\n      weeklyOvertimeLoss,\n      yearlyOvertimeLoss,\n      periodOvertimeLoss\n    \};\n  \}, \[config, periodWeeks, salary\.mode, shift\.standardWeeklyHours\]\);/s,
  `return {
      baseEffectiveRate, extEffectiveRate, rateErosion, rateErosionPercent, weeklyHoursLost, yearlyHoursLost, periodHoursLost, weeklyStraightLoss, yearlyStraightLoss, periodStraightLoss, weeklyOvertimeLoss, yearlyOvertimeLoss, periodOvertimeLoss, baseWeeklyPay, extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);`
);


fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
