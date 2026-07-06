import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CalculationResult, SalaryConfig, ShiftConfig, TaxConfig } from '../types';

export function exportCalculationToPDF(
  title: string,
  salary: SalaryConfig,
  shift: ShiftConfig,
  tax: TaxConfig,
  results: CalculationResult,
  comparisonScenario?: {
    name: string;
    salary: SalaryConfig;
    shift: ShiftConfig;
    tax: TaxConfig;
    results: CalculationResult;
  },
  chartImage?: string | null
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Color Palette - Slate / Indigo Professional
  const primaryColor: [number, number, number] = [15, 23, 42]; // dark slate #0f172a
  const accentColor: [number, number, number] = [79, 70, 229]; // indigo #4f46e5
  const lightGrey: [number, number, number] = [248, 250, 252]; // off-white #f8fafc
  const borderGrey = [226, 232, 240]; // border #e2e8f0
  const textGrey = [100, 116, 139]; // text slate #64748b

  // Page dimensions
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let currentY = 15;

  const drawHeader = () => {
    // Top Accent line
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(0, 0, pageWidth, 5, 'F');
    
    // Title
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Shift & Salary Compensation Report', 15, 18);
    
    // Subtitle
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textGrey[0], textGrey[1], textGrey[2]);
    doc.text(`Generated on: ${new Date().toLocaleDateString()} | Region: ${tax.region}`, 15, 24);

    // Divider line
    doc.setDrawColor(borderGrey[0], borderGrey[1], borderGrey[2]);
    doc.setLineWidth(0.5);
    doc.line(15, 28, pageWidth - 15, 28);
    currentY = 35;
  };

  drawHeader();

  // Helper for Section Titles
  const drawSectionTitle = (text: string) => {
    // If getting close to page bottom, add page
    if (currentY > pageHeight - 30) {
      doc.addPage();
      drawHeader();
    }
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(text, 15, currentY);
    
    // Underline
    doc.setDrawColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setLineWidth(0.8);
    doc.line(15, currentY + 2, 45, currentY + 2);
    currentY += 8;
  };

  // Section 1: Core Configuration
  drawSectionTitle('1. Compensation & Shift Parameters');
  
  // Format times nicely
  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hr = parseInt(h);
    const ampm = hr >= 12 ? 'PM' : 'AM';
    const displayHr = hr % 12 === 0 ? 12 : hr % 12;
    return `${displayHr}:${m} ${ampm}`;
  };

  // Setup table data
  const configHeaders = [['Parameter', 'Active Settings', 'Simulation Settings (if active)']];
  const configBody = [
    ['Pay Structure Mode', salary.mode === 'salaried' ? 'Salaried (Fixed)' : 'Hourly Rate', comparisonScenario ? (comparisonScenario.salary.mode === 'salaried' ? 'Salaried (Fixed)' : 'Hourly Rate') : '-'],
    ['Base Salary / Rate', salary.mode === 'salaried' ? `$${salary.annualSalary.toLocaleString()}/yr` : `$${salary.hourlyRate.toFixed(2)}/hr`, comparisonScenario ? (comparisonScenario.salary.mode === 'salaried' ? `$${comparisonScenario.salary.annualSalary.toLocaleString()}/yr` : `$${comparisonScenario.salary.hourlyRate.toFixed(2)}/hr`) : '-'],
    ['Daily Shift Timing', `${formatTime(shift.shiftIn)} - ${formatTime(shift.shiftOut)}`, comparisonScenario ? `${formatTime(comparisonScenario.shift.shiftIn)} - ${formatTime(comparisonScenario.shift.shiftOut)}` : '-'],
    ['Meal Break Duration', `${shift.mealBreak} minutes (unpaid)`, comparisonScenario ? `${comparisonScenario.shift.mealBreak} minutes (unpaid)` : '-'],
    ['Paid Daily Hours', `${results.paidDailyHours.toFixed(2)} hours`, comparisonScenario ? `${comparisonScenario.results.paidDailyHours.toFixed(2)} hours` : '-'],
    ['Paid Weekly Hours', `${results.paidWeeklyHours.toFixed(2)} hours`, comparisonScenario ? `${comparisonScenario.results.paidWeeklyHours.toFixed(2)} hours` : '-'],
    ['Uncompensated / OT weekly', `${results.extraWeeklyHours.toFixed(2)} hours`, comparisonScenario ? `${comparisonScenario.results.extraWeeklyHours.toFixed(2)} hours` : '-'],
  ];

  autoTable(doc, {
    startY: currentY,
    head: configHeaders,
    body: configBody,
    theme: 'striped',
    headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: lightGrey },
    margin: { left: 15, right: 15 },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // Section 2: Earnings Report
  drawSectionTitle('2. Take-Home Earnings Breakdown');

  const earningsHeaders = [['Period', 'Gross Pay', 'Estimated Taxes', 'Estimated Deductions', 'Net Take-Home']];
  const earningsBody = [
    [
      'Daily', 
      `$${results.grossDaily.toFixed(2)}`, 
      `$${(results.totalTaxAnnual / 52 / (shift.workDaysPerWeek)).toFixed(2)}`,
      `$${(results.totalDeductionsAnnual / 52 / (shift.workDaysPerWeek)).toFixed(2)}`,
      `$${results.netDaily.toFixed(2)}`
    ],
    [
      'Weekly', 
      `$${results.grossWeekly.toFixed(2)}`, 
      `$${(results.totalTaxAnnual / 52).toFixed(2)}`,
      `$${(results.totalDeductionsAnnual / 52).toFixed(2)}`,
      `$${results.netWeekly.toFixed(2)}`
    ],
    [
      'Monthly', 
      `$${results.grossMonthly.toFixed(2)}`, 
      `$${(results.totalTaxAnnual / 12).toFixed(2)}`,
      `$${(results.totalDeductionsAnnual / 12).toFixed(2)}`,
      `$${results.netMonthly.toFixed(2)}`
    ],
    [
      'Annual', 
      `$${results.grossAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}`, 
      `$${results.totalTaxAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}`,
      `$${results.totalDeductionsAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}`,
      `$${results.netAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}`
    ]
  ];

  autoTable(doc, {
    startY: currentY,
    head: earningsHeaders,
    body: earningsBody,
    theme: 'striped',
    headStyles: { fillColor: accentColor, textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: lightGrey },
    margin: { left: 15, right: 15 },
    styles: { fontSize: 9, cellPadding: 3.5 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // Render Multi-Angle Compensation Chart
  if (chartImage) {
    const chartHeightVal = (pageWidth - 30) * 0.4375;
    if (currentY + chartHeightVal + 15 > pageHeight - 15) {
      doc.addPage();
      drawHeader();
    }
    
    drawSectionTitle('Multi-Angle Compensation Visual Analysis');
    try {
      doc.addImage(chartImage, 'PNG', 15, currentY, pageWidth - 30, chartHeightVal);
      currentY += chartHeightVal + 12;
    } catch (e) {
      console.error("Failed to add chart image to PDF", e);
    }
  }

  // Section 3: Extra uncompensated hours (Gain/Loss Analysis) if Salaried
  if (salary.mode === 'salaried' && results.extraWeeklyHours > 0) {
    drawSectionTitle('3. Salaried Deficit & Uncompensated Work Analysis');
    
    // Draw an alert box background
    doc.setFillColor(254, 242, 242); // light red
    doc.setDrawColor(252, 165, 165); // border red
    doc.setLineWidth(0.3);
    doc.rect(15, currentY, pageWidth - 30, 45, 'FD');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(153, 27, 27); // deep red
    doc.text('Key Deficit Diagnostics:', 20, currentY + 6);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(185, 28, 28);

    doc.text(`• Standard Base Hourly Value: $${results.hourlyRate.toFixed(2)}/hour (calculated from standard ${shift.standardWeeklyHours}h/wk)`, 22, currentY + 13);
    doc.text(`• Effective Hourly Value: $${results.effectiveHourlyRate.toFixed(2)}/hour (due to working ${results.paidWeeklyHours.toFixed(1)}h/wk)`, 22, currentY + 19);
    doc.text(`• Hourly Earning Power Loss: $${results.hourlyValueDrop.toFixed(2)} per hour (-${((results.hourlyValueDrop / results.hourlyRate) * 100).toFixed(1)}% drop)`, 22, currentY + 25);
    doc.text(`• Cumulative Extra Work (3-Month Period): ${results.totalExtraHoursOverPeriod.toFixed(1)} hours of uncompensated labor`, 22, currentY + 31);
    doc.text(`• Total Value Loss (Straight-Time): $${results.straightTimeLoss.toFixed(2)} (at base rate)`, 22, currentY + 37);
    doc.text(`• Total Value Loss (Overtime 1.5x): $${results.overtimeValueLoss.toFixed(2)} (at competitive market rates)`, 22, currentY + 42);

    currentY += 52;
  }

  // Section 4: Scenario Comparison (If simulation is active)
  if (comparisonScenario) {
    drawSectionTitle('4. Projected Earnings Scenario Impact');

    const compHeaders = [['Financial Metric', 'Baseline Scenario', 'Simulation Scenario', 'Projected Net Variance']];
    
    const varAnnual = comparisonScenario.results.netAnnual - results.netAnnual;
    const varMonthly = comparisonScenario.results.netMonthly - results.netMonthly;
    const varWeekly = comparisonScenario.results.netWeekly - results.netWeekly;
    
    const formatVariance = (val: number) => {
      const sign = val >= 0 ? '+' : '';
      return `${sign}$${val.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    };

    const compBody = [
      ['Gross Annual Earnings', `$${results.grossAnnual.toLocaleString()}`, `$${comparisonScenario.results.grossAnnual.toLocaleString()}`, formatVariance(comparisonScenario.results.grossAnnual - results.grossAnnual)],
      ['Tax Liability (Annual)', `$${results.totalTaxAnnual.toLocaleString()}`, `$${comparisonScenario.results.totalTaxAnnual.toLocaleString()}`, formatVariance(results.totalTaxAnnual - comparisonScenario.results.totalTaxAnnual)],
      ['Deductions / Ins. (Annual)', `$${results.totalDeductionsAnnual.toLocaleString()}`, `$${comparisonScenario.results.totalDeductionsAnnual.toLocaleString()}`, formatVariance(results.totalDeductionsAnnual - comparisonScenario.results.totalDeductionsAnnual)],
      ['Net Take-Home (Annual)', `$${results.netAnnual.toLocaleString()}`, `$${comparisonScenario.results.netAnnual.toLocaleString()}`, formatVariance(varAnnual)],
      ['Net Take-Home (Monthly)', `$${results.netMonthly.toFixed(2)}`, `$${comparisonScenario.results.netMonthly.toFixed(2)}`, formatVariance(varMonthly)],
      ['Net Take-Home (Weekly)', `$${results.netWeekly.toFixed(2)}`, `$${comparisonScenario.results.netWeekly.toFixed(2)}`, formatVariance(varWeekly)],
    ];

    autoTable(doc, {
      startY: currentY,
      head: compHeaders,
      body: compBody,
      theme: 'striped',
      headStyles: { fillColor: [51, 65, 85] as [number, number, number], textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: lightGrey },
      margin: { left: 15, right: 15 },
      styles: { fontSize: 9, cellPadding: 3.5 },
      columnStyles: {
        3: { fontStyle: 'bold', textColor: (varAnnual >= 0 ? [21, 128, 61] : [185, 28, 28]) as [number, number, number] } // green vs red
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;
  }

  // Footer / Disclosure
  if (currentY > pageHeight - 25) {
    doc.addPage();
    drawHeader();
  }
  
  doc.setFont('Helvetica', 'oblique');
  doc.setFontSize(8);
  doc.setTextColor(textGrey[0], textGrey[1], textGrey[2]);
  doc.text('Disclaimer: This report is a client-side simulation for informational planning purposes. All tax brackets and deductions represent estimations. Verify final filings with a certified CPA or tax lawyer.', 15, pageHeight - 12);

  // Save PDF
  const filename = `Compensation_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
