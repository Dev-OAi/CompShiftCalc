const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  "{activeChart === 'cumulative-loss' && \"Demonstrates the cumulative unpaid labor deficit building up over time.\"}",
  "{activeChart === 'cumulative-loss' && (isDeficit ? \"Demonstrates the cumulative unpaid labor deficit building up over time.\" : \"Demonstrates the cumulative extra earnings gained over time.\")}"
);
code = code.replace(
  "{activeChart === 'cumulative-loss' && \\`Cumulative Loss Timeline (\\${periodWeeks} Weeks)\\`}",
  "{activeChart === 'cumulative-loss' && \\`Cumulative \\${isDeficit ? 'Loss' : 'Gain'} Timeline (\\${periodWeeks} Weeks)\\`}"
);
code = code.replace(
  "> Straight-Time Loss",
  ">{isDeficit ? 'Straight-Time Loss' : 'Straight-Time Gain'}"
);
code = code.replace(
  "> OT Worth Loss",
  ">{isDeficit ? 'OT Worth Loss' : 'OT Premium Gain'}"
);
code = code.replace(
  "OT Value Lost: \\${hoveredPoint.rate.toFixed(0)}",
  "{isDeficit ? 'OT Value Lost' : 'OT Value Gained'}: \\${Math.abs(hoveredPoint.rate).toFixed(0)}"
);
code = code.replace(
  "Straight-Value Loss: \\${(hoveredPoint.hours * analysis.weeklyStraightLoss).toFixed(0)}",
  "{isDeficit ? 'Straight-Value Loss' : 'Straight-Value Gained'}: \\${Math.abs(hoveredPoint.hours * analysis.weeklyStraightLoss).toFixed(0)}"
);
code = code.replace(
  "Loss of {analysis.weeklyHoursLost.toFixed(1)} hrs/wk unpaid",
  "{isDeficit ? 'Loss of ' : 'Gaining '}{Math.abs(analysis.weeklyHoursLost).toFixed(1)} hrs/wk {isDeficit ? 'unpaid' : 'extra'}"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
