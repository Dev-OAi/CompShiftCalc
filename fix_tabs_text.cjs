const fs = require('fs');
let code = fs.readFileSync('src/components/WageErosionAnalyzer.tsx', 'utf8');

code = code.replace(
  ">\\s*Rate Erosion\\s*</button>",
  ">{salary.mode === 'hourly' ? 'Rate Curve' : 'Rate Erosion'}</button>"
);
code = code.replace(
  ">\\s*Cumul\\. Loss\\s*</button>",
  ">{isDeficit ? 'Cumul. Loss' : 'Cumul. Gain'}</button>"
);

fs.writeFileSync('src/components/WageErosionAnalyzer.tsx', code);
