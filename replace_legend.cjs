const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(/className="w-2 h-2 rounded-full bg-emerald-500"/g, 'className="w-2 h-2 rounded-full" style={{ backgroundColor: chartCols.baseline }}');
code = code.replace(/className="w-2 h-2 rounded-full bg-rose-500"/g, 'className="w-2 h-2 rounded-full" style={{ backgroundColor: chartCols.extended }}');
code = code.replace(/className="w-2.5 h-1 bg-emerald-500 rounded"/g, 'className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.baseline }}');
code = code.replace(/className="w-2.5 h-1 bg-rose-500 rounded"/g, 'className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.extended }}');
// Update the stroke for the "Time Worth" line to use chartCols.baseline and "OT Worth Loss" to use chartCols.extended. Wait, they are bg-colors in the legend.

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
