const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

const regex = /const yearlyOvertimeLoss = weeklyOvertimeLoss \* 52;.*?const periodOvertimeLoss = weeklyOvertimeLoss \* periodWeeks;/s;
code = code.replace(regex, `const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;`);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
