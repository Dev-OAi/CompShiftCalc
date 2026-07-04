const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// We don't want to replace inside `chartCols = ...`
const [head, tail] = code.split(/const chartCols = colors \|\| \{ baseline: "#10b981", extended: "#f43f5e", trend1: "#0284c7", trend2: "#d97706" \};/);
if (!tail) {
    console.error('Could not find split point');
    process.exit(1);
}

let modifiedTail = tail;

modifiedTail = modifiedTail.replace(/stroke="#10b981"/g, 'stroke={chartCols.baseline}');
modifiedTail = modifiedTail.replace(/fill="#10b981"/g, 'fill={chartCols.baseline}');
modifiedTail = modifiedTail.replace(/stroke="#f43f5e"/g, 'stroke={chartCols.extended}');
modifiedTail = modifiedTail.replace(/fill="#f43f5e"/g, 'fill={chartCols.extended}');
modifiedTail = modifiedTail.replace(/stroke="#0284c7"/g, 'stroke={chartCols.trend1}');
modifiedTail = modifiedTail.replace(/fill="#0284c7"/g, 'fill={chartCols.trend1}');
modifiedTail = modifiedTail.replace(/stroke="#d97706"/g, 'stroke={chartCols.trend2}');
modifiedTail = modifiedTail.replace(/fill="#d97706"/g, 'fill={chartCols.trend2}');

modifiedTail = modifiedTail.replace(/'#10b981'/g, 'chartCols.baseline');
modifiedTail = modifiedTail.replace(/'#f43f5e'/g, 'chartCols.extended');
modifiedTail = modifiedTail.replace(/'#0284c7'/g, 'chartCols.trend1');
modifiedTail = modifiedTail.replace(/'#d97706'/g, 'chartCols.trend2');

code = head + 'const chartCols = colors || { baseline: "#10b981", extended: "#f43f5e", trend1: "#0284c7", trend2: "#d97706" };' + modifiedTail;

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
