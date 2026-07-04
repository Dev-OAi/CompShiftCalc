const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const useMemoStart = "  const activeChartData = useMemo(() => {\n    const { weeklyPay, baseHours, extendedHours, baseRate } = config;\n    const stdHours = shift.standardWeeklyHours || 40;";
const newUseMemoStart = `  const activeChartData = useMemo(() => {
    const { weeklyPay, baseHours, extendedHours, baseRate } = config;
    const stdHours = shift.standardWeeklyHours || 40;
    
    // Helper function used across multiple chart modes
    const getWorth = (h: number) => {
      if (h <= stdHours) {
        return h * baseRate;
      } else {
        return stdHours * baseRate + (h - stdHours) * baseRate * 1.5;
      }
    };`;
code = code.replace(useMemoStart, newUseMemoStart);

// Now inside erosion-curve:
const oldErosion = `      for (let h = minX; h <= maxX; h += 0.25) {
        curvePoints.push({ xVal: h, yVal: weeklyPay / h });
      }`;
const newErosion = `      for (let h = minX; h <= maxX; h += 0.25) {
        curvePoints.push({ xVal: h, yVal: salary.mode === 'hourly' ? (getWorth(h) / h) : (weeklyPay / h) });
      }`;
code = code.replace(oldErosion, newErosion);

// Inside worth-gap, getWorth is defined again. Let's remove it.
const worthGapGetWorth = `      // Standard compensation worth vs uncompensated hours
      const getWorth = (h: number) => {
        if (h <= stdHours) {
          return h * baseRate;
        } else {
          return stdHours * baseRate + (h - stdHours) * baseRate * 1.5;
        }
      };`;
code = code.replace(worthGapGetWorth, "");

// At the bottom of useMemo we need to make sure we return getWorth in erosion-curve too.
code = code.replace(
  "        gridCountX: 6\n      };\n    } else if (activeChart === 'worth-gap') {",
  "        gridCountX: 6,\n        getWorth\n      };\n    } else if (activeChart === 'worth-gap') {"
);

// We need to fix line 391. Since we added getWorth to activeChartData for erosion-curve, we can just use `activeChartData.getWorth(xVal)` instead of `getWorth(xVal)`
code = code.replace(
  "const r = salary.mode === 'hourly' ? (getWorth(xVal) / xVal) : (config.weeklyPay / xVal);",
  "const r = salary.mode === 'hourly' ? (activeChartData.getWorth!(xVal) / xVal) : (config.weeklyPay / xVal);"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
