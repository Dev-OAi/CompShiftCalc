const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const gapTarget = `                    {/* Gap vertical dotted line */}
                    <line
                      x1={scaleX(config.extendedHours)}
                      y1={scaleY(config.weeklyPay)}
                      x2={scaleX(config.extendedHours)}
                      y2={scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.extendedHours) : 0)}`;

const gapReplacement = `                    {/* Gap vertical dotted line */}
                    <line
                      x1={scaleX(config.extendedHours)}
                      y1={scaleY(salary.mode === 'hourly' ? (config.extendedHours * config.baseRate) : config.weeklyPay)}
                      x2={scaleX(config.extendedHours)}
                      y2={scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.extendedHours) : 0)}`;

code = code.replace(gapTarget, gapReplacement);

// Also the point for Flat Actual Salary
const ptTarget = `                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(config.weeklyPay)}`;

const ptReplacement = `                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(salary.mode === 'hourly' ? (config.extendedHours * config.baseRate) : config.weeklyPay)}`;

code = code.replace(ptTarget, ptReplacement);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
