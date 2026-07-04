const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  "const [activeChart, setActiveChart] = useState<'erosion-curve' | 'worth-gap' | 'cumulative-loss' | 'yearly-comp'>('erosion-curve');\n  const isDeficit = analysis.weeklyStraightLoss > 0 || (analysis.weeklyStraightLoss === 0 && analysis.weeklyHoursLost > 0 && salary.mode === 'salaried');",
  "const [activeChart, setActiveChart] = useState<'erosion-curve' | 'worth-gap' | 'cumulative-loss' | 'yearly-comp'>('erosion-curve');"
);

code = code.replace(
  "const activeChartData = useMemo(() => {",
  "const isDeficit = analysis.weeklyStraightLoss > 0 || (analysis.weeklyStraightLoss === 0 && analysis.weeklyHoursLost > 0 && salary.mode === 'salaried');\n\n  const activeChartData = useMemo(() => {"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
