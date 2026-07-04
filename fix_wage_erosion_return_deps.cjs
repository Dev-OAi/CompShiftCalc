const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  "}, [config, periodWeeks, salary.mode, shift.standardWeeklyHours, baseWeeklyPay, extWeeklyPay]);",
  "}, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
