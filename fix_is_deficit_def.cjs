const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  "const [activeChart, setActiveChart] = useState<'erosion-curve' | 'worth-gap' | 'cumulative-loss' | 'yearly-comp'>('erosion-curve');",
  "const [activeChart, setActiveChart] = useState<'erosion-curve' | 'worth-gap' | 'cumulative-loss' | 'yearly-comp'>('erosion-curve');\n  const isDeficit = analysis.weeklyStraightLoss > 0 || (analysis.weeklyStraightLoss === 0 && analysis.weeklyHoursLost > 0 && salary.mode === 'salaried');"
);

// We also need to fix `getWorth` not being found at 391
// At 391 it is: const r = salary.mode === 'hourly' ? (getWorth(xVal) / xVal) : (config.weeklyPay / xVal);
// but getWorth might not be available there.
fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
