const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// erosion-curve
code = code.replace(
  "Erosion: -${(config.baseRate - hoveredPoint.rate).toFixed(2)}/hr",
  "{salary.mode === 'hourly' ? 'Premium' : 'Erosion'}: {salary.mode === 'hourly' ? '+' : '-'}${Math.abs(config.baseRate - hoveredPoint.rate).toFixed(2)}/hr"
);
code = code.replace(
  "Salary Kept Constant: ${fCur0(config.weeklyPay)}/wk",
  "{salary.mode === 'hourly' ? 'Base Standard Pay' : 'Salary Kept Constant'}: ${salary.mode === 'hourly' ? fCur0(hoveredPoint.hours * config.baseRate) : fCur0(config.weeklyPay)}/wk"
);

// worth-gap
code = code.replace(
  "Unpaid Deficit: -${fCur(hoveredPoint.rate - config.weeklyPay)}/wk",
  "{salary.mode === 'hourly' ? 'OT Premium' : 'Unpaid Deficit'}: {salary.mode === 'hourly' ? '+' : '-'}${fCur(Math.abs(hoveredPoint.rate - (salary.mode === 'hourly' ? hoveredPoint.hours * config.baseRate : config.weeklyPay)))}/wk"
);
code = code.replace(
  "Actual Paid: ${config.weeklyPay.toFixed(2)}/wk",
  "{salary.mode === 'hourly' ? 'Straight Time' : 'Actual Paid'}: ${salary.mode === 'hourly' ? (hoveredPoint.hours * config.baseRate).toFixed(2) : config.weeklyPay.toFixed(2)}/wk"
);

// yearly-comp
code = code.replace(
  "Actual Paid: ${Math.round(activeChartData.flatSalary).toLocaleString()}/yr",
  "{salary.mode === 'hourly' ? 'Base Annual Equivalent' : 'Actual Paid'}: ${Math.round(activeChartData.flatSalary).toLocaleString()}/yr"
);
code = code.replace(
  "Worth Gap: -${fCur0(hoveredPoint.rate - activeChartData.flatSalary)}/yr",
  "{salary.mode === 'hourly' ? 'Extra Premium' : 'Worth Gap'}: {salary.mode === 'hourly' ? '+' : '-'}${fCur0(Math.abs(hoveredPoint.rate - activeChartData.flatSalary))}/yr"
);


fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
