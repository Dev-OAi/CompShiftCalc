const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const target = `                    {/* Flat Actual Salary Line */}
                    <line
                      x1={scaleX(activeChartData.minX)}
                      y1={scaleY(config.weeklyPay)}
                      x2={scaleX(activeChartData.maxX)}
                      y2={scaleY(config.weeklyPay)}
                      stroke={chartCols.trend1}
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                      className="opacity-90"
                    />`;

const replacement = `                    {/* Flat Actual Salary Line (or Straight Time if hourly) */}
                    {salary.mode === 'hourly' ? (
                      <path
                        d={activeChartData.curvePoints
                          ?.map((p, idx) => \`\${idx === 0 ? 'M' : 'L'} \${scaleX(p.xVal).toFixed(1)} \${scaleY(p.xVal * config.baseRate).toFixed(1)}\`)
                          .join(' ')}
                        fill="none"
                        stroke={chartCols.trend1}
                        strokeWidth="2.5"
                        strokeDasharray="4 4"
                        className="opacity-90"
                      />
                    ) : (
                      <line
                        x1={scaleX(activeChartData.minX)}
                        y1={scaleY(config.weeklyPay)}
                        x2={scaleX(activeChartData.maxX)}
                        y2={scaleY(config.weeklyPay)}
                        stroke={chartCols.trend1}
                        strokeWidth="2.5"
                        strokeDasharray="4 4"
                        className="opacity-90"
                      />
                    )}`;

code = code.replace(target, replacement);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
