const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

// The flat line is drawn like this:
code = code.replace(
  /<line\s+x1=\{paddingLeft\}\s+y1=\{scaleY\(config\.weeklyPay\)\}\s+x2=\{svgWidth - paddingRight\}\s+y2=\{scaleY\(config\.weeklyPay\)\}/g,
  `{salary.mode === 'hourly' ? (
    <polyline
      points={chartData.worthPoints.map(p => \`\${scaleX(p.xVal)},\${scaleY(p.xVal * config.baseRate)}\`).join(' ')}
  ) : (
    <line
      x1={paddingLeft}
      y1={scaleY(config.weeklyPay)}
      x2={svgWidth - paddingRight}
      y2={scaleY(config.weeklyPay)}`
);

// We need to close the tag correctly. The original was a self-closing <line ... />.
// This might be tricky with regex. Let's just use sed or string replacement carefully.
