const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const messyTarget = `    const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    return {
      baseEffectiveRate, extEffectiveRate, rateErosion, rateErosionPercent, weeklyHoursLost, yearlyHoursLost, periodHoursLost, weeklyStraightLoss, yearlyStraightLoss, periodStraightLoss, weeklyOvertimeLoss, yearlyOvertimeLoss, periodOvertimeLoss, baseWeeklyPay, extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);

  // Remove old return
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;
    return {
      baseEffectiveRate,
      extEffectiveRate,
      rateErosion,
      rateErosionPercent,
      weeklyHoursLost,
      yearlyHoursLost,
      periodHoursLost,
      weeklyStraightLoss,
      yearlyStraightLoss,
      periodStraightLoss,
      weeklyOvertimeLoss,
      yearlyOvertimeLoss,
      periodOvertimeLoss,
      baseWeeklyPay,
      extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);`;

const cleanReplacement = `    const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;

    return {
      baseEffectiveRate,
      extEffectiveRate,
      rateErosion,
      rateErosionPercent,
      weeklyHoursLost,
      yearlyHoursLost,
      periodHoursLost,
      weeklyStraightLoss,
      yearlyStraightLoss,
      periodStraightLoss,
      weeklyOvertimeLoss,
      yearlyOvertimeLoss,
      periodOvertimeLoss,
      baseWeeklyPay,
      extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);`;

code = code.replace(messyTarget, cleanReplacement);
fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
