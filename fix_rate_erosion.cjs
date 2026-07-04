const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  "Effective Hourly Rate Drop",
  "{analysis.rateErosion > 0 ? 'Effective Hourly Rate Drop' : 'Effective Hourly Rate Increase'}"
);
code = code.replace(
  "{analysis.rateErosion > 0 ? 'bg-red-50/50 border-red-100 text-red-700' : 'bg-emerald-50/50 border-emerald-100 text-emerald-700'}",
  "{analysis.rateErosion > 0 ? 'bg-red-50/50 border-red-100 text-red-700' : (analysis.rateErosion === 0 ? 'bg-zinc-50 border-zinc-100 text-zinc-700' : 'bg-emerald-50/50 border-emerald-100 text-emerald-700')}"
);
code = code.replace(
  "{analysis.rateErosion > 0 ? 'text-red-500' : 'text-[{chartCols.baseline}]'}",
  "{analysis.rateErosion > 0 ? 'text-red-500' : (analysis.rateErosion === 0 ? 'text-zinc-500' : 'text-[{chartCols.baseline}]')}"
);
code = code.replace(
  "{analysis.rateErosion > 0 ? 'text-red-500/80' : 'text-[{chartCols.baseline}]/80'}",
  "{analysis.rateErosion > 0 ? 'text-red-500/80' : (analysis.rateErosion === 0 ? 'text-zinc-500/80' : 'text-[{chartCols.baseline}]/80')}"
);
code = code.replace(
  "Drop of {analysis.rateErosionPercent.toFixed(1)}% vs contract rate",
  "{analysis.rateErosion > 0 ? 'Drop' : 'Increase'} of {Math.abs(analysis.rateErosionPercent).toFixed(1)}% vs contract rate"
);
code = code.replace(
  "text-[{chartCols.baseline}]",
  "text-emerald-600"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
