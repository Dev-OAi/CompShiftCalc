const fs = require('fs');
let code = fs.readFileSync('src/utils/calculator.ts', 'utf8');

code = code.replace(
`  // 3. Salaried Analysis (Gain/Loss)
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
  }`,
`  // 3. Salaried Analysis (Gain/Loss)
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
  }`
);

fs.writeFileSync('src/utils/calculator.ts', code);
