const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const target = `      weeklyStraightLoss,
      yearlyStraightLoss,
      periodStraightLoss,
      weeklyOvertimeLoss,
      yearlyOvertimeLoss,
      periodOvertimeLoss,
    };
  }, [config, periodWeeks]);`;

const replacement = `      weeklyStraightLoss,
      yearlyStraightLoss,
      periodStraightLoss,
      weeklyOvertimeLoss,
      yearlyOvertimeLoss,
      periodOvertimeLoss,
      baseWeeklyPay,
      extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours, baseWeeklyPay, extWeeklyPay]);`;

code = code.replace(target, replacement);
fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
