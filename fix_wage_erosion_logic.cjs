const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// The block inside the analysis useMemo needs to be completely rewritten for hourly employees.
code = code.replace(
`  // Calculations for erosion metrics
  const analysis = useMemo(() => {
    const { baseRate, weeklyPay, baseHours, extendedHours } = config;
    
    const baseEffectiveRate = weeklyPay / baseHours;
    const extEffectiveRate = weeklyPay / extendedHours;
    const rateErosion = baseEffectiveRate - extEffectiveRate;
    const rateErosionPercent = baseEffectiveRate > 0 ? (rateErosion / baseEffectiveRate) * 100 : 0;
    
    const weeklyHoursLost = extendedHours - baseHours;
    const yearlyHoursLost = weeklyHoursLost * 52;
    const periodHoursLost = weeklyHoursLost * periodWeeks; 

    // Financial lost value of unpaid work
    const weeklyStraightLoss = weeklyHoursLost * baseRate;
    const yearlyStraightLoss = weeklyStraightLoss * 52;
    const periodStraightLoss = weeklyStraightLoss * periodWeeks;

    const weeklyOvertimeLoss = weeklyHoursLost * baseRate * 1.5;
    const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;`,
`  // Calculations for erosion metrics
  const analysis = useMemo(() => {
    const { baseRate, baseHours, extendedHours } = config;
    const isHourly = salary.mode === 'hourly';
    
    const standardWeeklyHours = shift.standardWeeklyHours || 40;
    
    const baseWeeklyPay = isHourly ? 
      (Math.min(baseHours, standardWeeklyHours) * baseRate + Math.max(0, baseHours - standardWeeklyHours) * baseRate * 1.5) 
      : config.weeklyPay;
      
    const extWeeklyPay = isHourly ? 
      (Math.min(extendedHours, standardWeeklyHours) * baseRate + Math.max(0, extendedHours - standardWeeklyHours) * baseRate * 1.5) 
      : config.weeklyPay;
    
    const baseEffectiveRate = baseWeeklyPay / baseHours;
    const extEffectiveRate = extWeeklyPay / extendedHours;
    const rateErosion = baseEffectiveRate - extEffectiveRate;
    const rateErosionPercent = baseEffectiveRate > 0 ? (rateErosion / baseEffectiveRate) * 100 : 0;
    
    const weeklyHoursLost = extendedHours - baseHours;
    const yearlyHoursLost = weeklyHoursLost * 52;
    const periodHoursLost = weeklyHoursLost * periodWeeks; 

    // Financial lost value of unpaid work (or gained value for hourly)
    const weeklyStraightLoss = isHourly ? (baseWeeklyPay - extWeeklyPay) : (weeklyHoursLost * baseRate);
    const yearlyStraightLoss = weeklyStraightLoss * 52;
    const periodStraightLoss = weeklyStraightLoss * periodWeeks;

    const weeklyOvertimeLoss = isHourly ? (baseWeeklyPay - extWeeklyPay) : (weeklyHoursLost * baseRate * 1.5);
    const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;`
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
