const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// Insert const isDeficit after analysis
code = code.replace(
  "const [activeChart, setActiveChart] = useState<'effective-rate' | 'worth-gap'>('effective-rate');",
  "const [activeChart, setActiveChart] = useState<'effective-rate' | 'worth-gap'>('effective-rate');\n  const isDeficit = analysis.weeklyStraightLoss > 0 || (analysis.weeklyStraightLoss === 0 && analysis.weeklyHoursLost > 0 && salary.mode === 'salaried');"
);

// Replace analysis.weeklyHoursLost > 0 with isDeficit in specific places (not where it strictly means hours were added)
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'bg-red-50\/50/g, "isDeficit ? 'bg-red-50/50");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'text-red-500'/g, "isDeficit ? 'text-red-500'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'text-red-400'/g, "isDeficit ? 'text-red-400'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'text-red-600'/g, "isDeficit ? 'text-red-600'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'bg-gradient-to-tr from-rose-50\/40/g, "isDeficit ? 'bg-gradient-to-tr from-rose-50/40");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'bg-red-50 border-red-200'/g, "isDeficit ? 'bg-red-50 border-red-200'");

code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'Deficit' : 'Surplus'/g, "isDeficit ? 'Deficit' : 'Surplus'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'Eroded Rate \(Extra Hour\)' : 'Improved Rate \(Less Hours\)'/g, "isDeficit ? 'Eroded Rate (Extra Hours)' : 'Improved Rate / Extra Pay'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'Unpaid Work Time Lost' : 'Work Time Saved'/g, "isDeficit ? 'Unpaid Work Time Lost' : 'Extra Compensated Time'");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'gifting your employer' : 'reclaiming'/g, "isDeficit ? 'gifting your employer' : (salary.mode === 'hourly' ? 'earning extra pay for' : 'reclaiming')");
code = code.replace(/analysis\.weeklyHoursLost > 0 \? 'Loss of '/g, "isDeficit ? 'Loss of '");

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
