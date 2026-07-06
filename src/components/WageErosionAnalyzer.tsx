import { useState, useRef, useMemo, useEffect, MouseEvent, TouchEvent } from 'react';
import { Clock, TrendingDown, DollarSign, Info, ArrowRightLeft, Sparkles, Percent, Layers } from 'lucide-react';
import { CalculationResult, SalaryConfig, ShiftConfig } from '../types';
import { formatTimeTo12Hour } from '../utils/calculator';

interface WageErosionAnalyzerProps {
  salary: SalaryConfig;
  shift: ShiftConfig;
  baseResults: CalculationResult;
  simulationActive: boolean;
  simSalary: SalaryConfig;
  simShift: ShiftConfig;
  simResults: CalculationResult;
  periodWeeks: number;
  onApplyScenario: (hoursMode: boolean) => void;
  onToggleSimulation: () => void;
  onUpdateSalary?: (type: 'annual' | 'hourly', value: number) => void;
  onUpdateSimSalary?: (type: 'annual' | 'hourly', value: number) => void;
  colors?: import('../types').ChartColors;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export default function WageErosionAnalyzer({
  salary,
  shift,
  baseResults,
  simulationActive,
  simSalary,
  simShift,
  simResults,
  periodWeeks,
  onApplyScenario,
  onToggleSimulation,
  onUpdateSalary,
  onUpdateSimSalary,
  colors,
  isSidebarOpen,
  onToggleSidebar,
}: WageErosionAnalyzerProps) {
  const [useAppInputs, setUseAppInputs] = useState(true);
  const chartCols = colors || { baseline: "#10b981", extended: "#f43f5e", trend1: "#0284c7", trend2: "#d97706" };

  const [activeChart, setActiveChart] = useState<'erosion-curve' | 'worth-gap' | 'cumulative-loss' | 'yearly-comp'>('erosion-curve');
  
  // Local states for custom analyzer input overrides (used if "Custom Simulation" is toggled)
  const [localRate, setLocalRate] = useState(salary.hourlyRate || 20);
  const [localBaseIn, setLocalBaseIn] = useState(shift.shiftIn || '08:30');
  const [localBaseOut, setLocalBaseOut] = useState(shift.shiftOut || '17:15'); // 5:15 PM
  const [localExtOut, setLocalExtOut] = useState('18:15');   // 6:15 PM
  const [localBreak, setLocalBreak] = useState(shift.mealBreak !== undefined ? shift.mealBreak : 30);
  const [localDays, setLocalDays] = useState(shift.workDaysPerWeek !== undefined ? shift.workDaysPerWeek : 5);

  // Sync with prop changes (e.g. from global custom defaults settings)
  useEffect(() => {
    setLocalRate(salary.hourlyRate || 20);
    setLocalBaseIn(shift.shiftIn || '08:30');
    setLocalBaseOut(shift.shiftOut || '17:15');
    setLocalBreak(shift.mealBreak !== undefined ? shift.mealBreak : 30);
    setLocalDays(shift.workDaysPerWeek !== undefined ? shift.workDaysPerWeek : 5);
  }, [salary.hourlyRate, shift.shiftIn, shift.shiftOut, shift.mealBreak, shift.workDaysPerWeek]);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const containerRef = useRef<SVGSVGElement | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{
    hours: number;
    rate: number;
    x: number;
    y: number;
  } | null>(null);

  // Expose function on window for parent App component to retrieve the SVG as a base64 PNG image
  useEffect(() => {
    (window as any).__getChartImage = async () => {
      if (!containerRef.current) return null;
      try {
        const svgElement = containerRef.current;
        const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
        
        clonedSvg.setAttribute('width', '800');
        clonedSvg.setAttribute('height', '350');
        
        const rectSvg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rectSvg.setAttribute('width', '100%');
        rectSvg.setAttribute('height', '100%');
        rectSvg.setAttribute('fill', '#f9fafb');
        clonedSvg.insertBefore(rectSvg, clonedSvg.firstChild);

        const svgString = new XMLSerializer().serializeToString(clonedSvg);
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const winURL = window.URL || (window as any).webkitURL;
        const blobURL = winURL.createObjectURL(svgBlob);
        
        return new Promise<string | null>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1600;
            canvas.height = 700;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#f9fafb';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              const dataUrl = canvas.toDataURL('image/png');
              winURL.revokeObjectURL(blobURL);
              resolve(dataUrl);
            } else {
              winURL.revokeObjectURL(blobURL);
              resolve(null);
            }
          };
          img.onerror = () => {
            winURL.revokeObjectURL(blobURL);
            resolve(null);
          };
          img.src = blobURL;
        });
      } catch (e) {
        console.error("Failed to generate SVG image", e);
        return null;
      }
    };
    return () => {
      delete (window as any).__getChartImage;
    };
  }, [activeChart, colors, salary, shift, baseResults, simSalary, simShift, simResults, simulationActive, periodWeeks, isMobile]);

  // Parse time input to hours
  const parseLocalTime = (t: string) => {
    const [hStr, mStr] = t.split(':');
    const h = parseInt(hStr, 10) || 0;
    const m = parseInt(mStr, 10) || 0;
    return h + m / 60;
  };

  // Resolve inputs based on toggle
  const config = useMemo(() => {
    if (useAppInputs) {
      const baseIn = parseLocalTime(shift.shiftIn);
      const baseOut = parseLocalTime(shift.shiftOut);
      let baseDaily = baseOut - baseIn;
      if (baseDaily < 0) baseDaily += 24;
      const basePaidDaily = Math.max(0, baseDaily - shift.mealBreak / 60);
      const basePaidWeekly = basePaidDaily * shift.workDaysPerWeek;

      const simIn = parseLocalTime(simShift.shiftIn);
      const simOut = parseLocalTime(simShift.shiftOut);
      let simDaily = simOut - simIn;
      if (simDaily < 0) simDaily += 24;
      const simPaidDaily = Math.max(0, simDaily - simShift.mealBreak / 60);
      const simPaidWeekly = simPaidDaily * simShift.workDaysPerWeek;

      // Determine contract base hourly rate
      const baseRate = salary.mode === 'hourly' ? salary.hourlyRate : salary.annualSalary / (shift.standardWeeklyHours * 52);
      const weeklyPay = salary.mode === 'hourly' ? (Math.min(basePaidWeekly, shift.standardWeeklyHours) * baseRate) : (salary.annualSalary / 52);

      return {
        baseRate,
        weeklyPay,
        baseHours: basePaidWeekly > 0 ? basePaidWeekly : 40,
        extendedHours: simPaidWeekly > 0 && simulationActive ? simPaidWeekly : basePaidWeekly + 5, // fallback if simulation not active
        workDays: shift.workDaysPerWeek,
        shiftInStr: shift.shiftIn,
        baseOutStr: shift.shiftOut,
        extOutStr: simulationActive ? simShift.shiftOut : '18:15',
        mealBreak: shift.mealBreak,
      };
    } else {
      const baseIn = parseLocalTime(localBaseIn);
      const baseOut = parseLocalTime(localBaseOut);
      let baseDaily = baseOut - baseIn;
      if (baseDaily < 0) baseDaily += 24;
      const basePaidDaily = Math.max(0, baseDaily - localBreak / 60);
      const basePaidWeekly = basePaidDaily * localDays;

      const extIn = parseLocalTime(localBaseIn);
      const extOut = parseLocalTime(localExtOut);
      let extDaily = extOut - extIn;
      if (extDaily < 0) extDaily += 24;
      const extPaidDaily = Math.max(0, extDaily - localBreak / 60);
      const extPaidWeekly = extPaidDaily * localDays;

      const weeklyPay = basePaidWeekly * localRate;

      return {
        baseRate: localRate,
        weeklyPay,
        baseHours: basePaidWeekly,
        extendedHours: extPaidWeekly,
        workDays: localDays,
        shiftInStr: localBaseIn,
        baseOutStr: localBaseOut,
        extOutStr: localExtOut,
        mealBreak: localBreak,
      };
    }
  }, [
    useAppInputs,
    salary,
    shift,
    simSalary,
    simShift,
    simulationActive,
    localRate,
    localBaseIn,
    localBaseOut,
    localExtOut,
    localBreak,
    localDays,
  ]);

  // Calculations for erosion metrics
  const analysis = useMemo(() => {
    const { baseRate, baseHours, extendedHours } = config;
    const isHourly = salary.mode === 'hourly';
    
    const standardWeeklyHours = shift.standardWeeklyHours || 40;
    
    const baseWeeklyPay = isHourly ? 
      (Math.min(baseHours, standardWeeklyHours) * baseRate + Math.max(0, baseHours - standardWeeklyHours) * baseRate * 1.5) 
      : config.weeklyPay;
      
    const extWeeklyPay = isHourly ? 
      (Math.min(extendedHours, standardWeeklyHours) * baseRate + Math.max(0, extendedHours - standardWeeklyHours) * baseRate * 1.5) 
      : config.weeklyPay;
    
    const baseEffectiveRate = baseWeeklyPay / baseHours;
    const extEffectiveRate = extWeeklyPay / extendedHours;
    const rateErosion = baseEffectiveRate - extEffectiveRate;
    const rateErosionPercent = baseEffectiveRate > 0 ? (rateErosion / baseEffectiveRate) * 100 : 0;
    
    const weeklyHoursLost = extendedHours - baseHours;
    const yearlyHoursLost = weeklyHoursLost * 52;
    const periodHoursLost = weeklyHoursLost * periodWeeks; 

    // Financial lost value of unpaid work (or gained value for hourly)
    const weeklyStraightLoss = isHourly ? (baseWeeklyPay - extWeeklyPay) : (weeklyHoursLost * baseRate);
    const yearlyStraightLoss = weeklyStraightLoss * 52;
    const periodStraightLoss = weeklyStraightLoss * periodWeeks;

    const weeklyOvertimeLoss = isHourly ? (baseWeeklyPay - extWeeklyPay) : (weeklyHoursLost * baseRate * 1.5);
    const yearlyOvertimeLoss = weeklyOvertimeLoss * 52;
    const periodOvertimeLoss = weeklyOvertimeLoss * periodWeeks;

    return {
      baseEffectiveRate,
      extEffectiveRate,
      rateErosion,
      rateErosionPercent,
      weeklyHoursLost,
      yearlyHoursLost,
      periodHoursLost,
      weeklyStraightLoss,
      yearlyStraightLoss,
      periodStraightLoss,
      weeklyOvertimeLoss,
      yearlyOvertimeLoss,
      periodOvertimeLoss,
      baseWeeklyPay,
      extWeeklyPay
    };
  }, [config, periodWeeks, salary.mode, shift.standardWeeklyHours]);

  // --- SVG Multi-Chart Configuration ---
  const isDeficit = analysis.weeklyStraightLoss > 0 || (analysis.weeklyStraightLoss === 0 && analysis.weeklyHoursLost > 0 && salary.mode === 'salaried');

  const activeChartData = useMemo(() => {
    const { weeklyPay, baseHours, extendedHours, baseRate } = config;
    const stdHours = shift.standardWeeklyHours || 40;
    
    // Helper function used across multiple chart modes
    const getWorth = (h: number) => {
      if (h <= stdHours) {
        return h * baseRate;
      } else {
        return stdHours * baseRate + (h - stdHours) * baseRate * 1.5;
      }
    };

    if (activeChart === 'erosion-curve') {
      const minX = Math.max(20, Math.floor(Math.min(baseHours, extendedHours) - 4));
      const maxX = Math.min(65, Math.ceil(Math.max(baseHours, extendedHours) + 6));
      
      const curvePoints: Array<{ xVal: number; yVal: number }> = [];
      for (let h = minX; h <= maxX; h += 0.25) {
        curvePoints.push({ xVal: h, yVal: salary.mode === 'hourly' ? (getWorth(h) / h) : (weeklyPay / h) });
      }

      const rates = curvePoints.map(p => p.yVal);
      rates.push(baseRate);
      const minY = Math.max(5, Math.floor(Math.min(...rates) * 0.9));
      const maxY = Math.ceil(Math.max(...rates) * 1.1);

      return {
        minX,
        maxX,
        minY,
        maxY,
        curvePoints,
        xLabel: 'Total Worked Hours / Week',
        yLabel: 'Effective Hourly Rate ($/hr)',
        xFormat: (v: number) => `${v.toFixed(0)}h`,
        yFormat: (v: number) => `$${v.toFixed(0)}`,
        gridCountY: 5,
        gridCountX: 6,
        getWorth,
      };
    } else if (activeChart === 'worth-gap') {
      const minX = Math.max(20, Math.floor(Math.min(baseHours, extendedHours) - 4));
      const maxX = Math.min(65, Math.ceil(Math.max(baseHours, extendedHours) + 6));



      const minY = 0;
      const maxY = Math.ceil(Math.max(getWorth(maxX), weeklyPay) * 1.1);

      const worthPoints: Array<{ xVal: number; yVal: number }> = [];
      for (let h = minX; h <= maxX; h += 1) {
        worthPoints.push({ xVal: h, yVal: getWorth(h) });
      }

      return {
        minX,
        maxX,
        minY,
        maxY,
        curvePoints: worthPoints,
        xLabel: 'Total Worked Hours / Week',
        yLabel: 'Weekly Value ($/week)',
        xFormat: (v: number) => `${v.toFixed(0)}h`,
        yFormat: (v: number) => `$${v.toFixed(0)}`,
        gridCountY: 5,
        gridCountX: 6,
        getWorth,
      };
    } else if (activeChart === 'yearly-comp') {
      const minX = Math.max(20, Math.floor(Math.min(baseHours, extendedHours) - 4));
      const maxX = Math.min(65, Math.ceil(Math.max(baseHours, extendedHours) + 6));
      
      const getYearlyWorth = (h: number) => {
        const regularHours = Math.min(h, stdHours);
        const otHours = Math.max(0, h - stdHours);
        const weeklyWorth = (regularHours * baseRate) + (otHours * baseRate * 1.5);
        return weeklyWorth * 52;
      };

      const curvePoints: Array<{ xVal: number; yVal: number }> = [];
      for (let h = minX; h <= maxX; h += 0.5) {
        curvePoints.push({ xVal: h, yVal: getYearlyWorth(h) });
      }

      const flatSalary = salary.mode === 'hourly' ? (analysis.baseWeeklyPay * 52) : salary.annualSalary;
      const minY = Math.max(0, Math.floor(Math.min(...curvePoints.map(p => p.yVal), flatSalary) * 0.85));
      const maxY = Math.ceil(Math.max(...curvePoints.map(p => p.yVal), flatSalary) * 1.12);

      return {
        minX,
        maxX,
        minY,
        maxY,
        curvePoints,
        xLabel: 'Total Worked Hours / Week',
        yLabel: 'Equivalent Yearly Compensation ($/yr)',
        xFormat: (v: number) => `${v.toFixed(0)}h`,
        yFormat: (v: number) => `$${Math.round(v / 1000)}k`,
        gridCountY: 5,
        gridCountX: 6,
        getWorth: () => 0,
        getYearlyWorth,
        flatSalary
      };
    } else {
      // cumulative-loss
      const numWeeks = periodWeeks || 13;
      const minX = 0;
      const maxX = numWeeks;

      const minY = 0;
      const maxY = Math.ceil(Math.max(numWeeks * analysis.weeklyOvertimeLoss, numWeeks * analysis.weeklyStraightLoss, 100) * 1.15);

      const straightPoints: Array<{ xVal: number; yVal: number }> = [];
      const overtimePoints: Array<{ xVal: number; yVal: number }> = [];
      for (let w = 0; w <= numWeeks; w++) {
        straightPoints.push({ xVal: w, yVal: w * analysis.weeklyStraightLoss });
        overtimePoints.push({ xVal: w, yVal: w * analysis.weeklyOvertimeLoss });
      }

      return {
        minX,
        maxX,
        minY,
        maxY,
        straightPoints,
        overtimePoints,
        xLabel: `Timeline Horizon (${numWeeks} Weeks)`,
        yLabel: 'Cumulative Unpaid Deficit ($)',
        xFormat: (v: number) => `Wk ${v.toFixed(0)}`,
        yFormat: (v: number) => `$${v.toFixed(0)}`,
        gridCountY: 5,
        gridCountX: Math.min(numWeeks + 1, 8),
        getWorth: () => 0,
      };
    }
  }, [config, activeChart, periodWeeks, analysis, shift.standardWeeklyHours, salary.mode, salary.annualSalary]);

  // Dimensions
  const svgWidth = isMobile ? 400 : 800;
  const svgHeight = isMobile ? 250 : 350;
  const paddingLeft = isMobile ? 55 : 70;
  const paddingRight = isMobile ? 15 : 25;
  const paddingTop = isMobile ? 25 : 30;
  const paddingBottom = isMobile ? 35 : 45;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // Scale functions
  const scaleX = (val: number) => {
    const range = activeChartData.maxX - activeChartData.minX;
    return paddingLeft + ((val - activeChartData.minX) / (range || 1)) * chartWidth;
  };

  const scaleY = (val: number) => {
    const range = activeChartData.maxY - activeChartData.minY;
    return paddingTop + (1 - (val - activeChartData.minY) / (range || 1)) * chartHeight;
  };

  const scaleXInverse = (pixelX: number) => {
    const range = activeChartData.maxX - activeChartData.minX;
    const ratio = (pixelX - paddingLeft) / chartWidth;
    return activeChartData.minX + ratio * range;
  };

  const scaleYInverse = (pixelY: number) => {
    const range = activeChartData.maxY - activeChartData.minY;
    const ratio = 1 - (pixelY - paddingTop) / chartHeight;
    return activeChartData.minY + ratio * range;
  };

  // Handle interactive hover over SVG
  const handleMouseMove = (e: MouseEvent<SVGSVGElement> | TouchEvent<SVGSVGElement>) => {
    if (!containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    let clientX = 0;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
    } else {
      clientX = e.clientX;
    }

    const xInSvg = ((clientX - rect.left) / rect.width) * svgWidth;
    
    // Check if within graph bounds
    if (xInSvg >= paddingLeft && xInSvg <= svgWidth - paddingRight) {
      const xVal = scaleXInverse(xInSvg);
      
      if (activeChart === 'erosion-curve') {
        const r = salary.mode === 'hourly' ? (activeChartData.getWorth!(xVal) / xVal) : (config.weeklyPay / xVal);
        setHoveredPoint({
          hours: xVal,
          rate: r,
          x: scaleX(xVal),
          y: scaleY(r),
        });
      } else if (activeChart === 'worth-gap') {
        const worthVal = activeChartData.getWorth ? activeChartData.getWorth(xVal) : 0;
        setHoveredPoint({
          hours: xVal,
          rate: worthVal,
          x: scaleX(xVal),
          y: scaleY(worthVal),
        });
      } else if (activeChart === 'yearly-comp') {
        const yearlyWorth = activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(xVal) : 0;
        setHoveredPoint({
          hours: xVal,
          rate: yearlyWorth,
          x: scaleX(xVal),
          y: scaleY(yearlyWorth),
        });
      } else if (activeChart === 'cumulative-loss') {
        const roundedWeek = Math.min(activeChartData.maxX, Math.max(0, Math.round(xVal)));
        const lossVal = roundedWeek * analysis.weeklyOvertimeLoss;
        setHoveredPoint({
          hours: roundedWeek,
          rate: lossVal,
          x: scaleX(roundedWeek),
          y: scaleY(lossVal),
        });
      }
    } else {
      setHoveredPoint(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  // Format helpers
  const fCur = (val: number) => `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fCur0 = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  return (
    <div id="wage-erosion-analyzer" className="premium-card rounded-none p-3.5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-150 pb-2.5 gap-2">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-amber-50 rounded-none text-amber-600">
            <TrendingDown className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-zinc-900 dark:text-zinc-900 text-xs flex items-center gap-1.5 leading-none">
              Wage Erosion & Unpaid Labor Analyzer
            </h3>
            <p className="text-[10px] text-zinc-550 mt-1">Quantifying real rate erosion, time loss, and uncompensated value</p>
          </div>
        </div>

      </div>

      {/* Fast Setup Help Indicator for First Use */}
      {useAppInputs && !simulationActive && (
        <div className="bg-amber-50/60 border border-amber-200/50 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-amber-800">Analyze {formatTimeTo12Hour(config.shiftInStr)} - {formatTimeTo12Hour(config.baseOutStr)} vs Custom Hours:</span> 
            <p className="mt-1 text-zinc-650 leading-relaxed">
              Click the button below to enable the dual scenario builder, which maps <strong>{formatTimeTo12Hour(config.shiftInStr)} to {formatTimeTo12Hour(config.baseOutStr)}</strong> (Baseline) directly against an extra hour <strong>({formatTimeTo12Hour(config.shiftInStr)} to {formatTimeTo12Hour(config.extOutStr)})</strong> with salary kept constant.
            </p>
            <button
              onClick={() => {
                onToggleSimulation();
                onApplyScenario(salary.mode === 'hourly');
              }}
              className="mt-2 text-[10px] bg-amber-500 hover:bg-amber-600 text-zinc-950 px-2.5 py-1.5 rounded-lg font-bold cursor-pointer transition-all inline-flex items-center gap-1 shadow-2xs"
            >
              <ArrowRightLeft className="w-3 h-3" /> Initialize Comparison Scenario
            </button>
          </div>
        </div>
      )}

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4.5">
        {/* Baseline Rate */}
        <div className="bg-zinc-50 border border-zinc-150 p-2.5 rounded-none">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Baseline Earning Rate</span>
          <div className="text-xl font-bold text-zinc-800 mt-1">{fCur(analysis.baseEffectiveRate)}/hr</div>
          <p className="text-[12px] text-zinc-400 mt-0.5">Based on {config.baseHours.toFixed(1)} hrs/wk</p>
        </div>

        {/* Extended Rate */}
        <div className="bg-zinc-50 border border-zinc-150 p-2.5 rounded-none">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            {isDeficit ? 'Eroded Rate (Extra Hours)' : 'Improved Rate / Extra Pay'}
          </span>
          <div className={`text-xl font-bold mt-1 ${analysis.extEffectiveRate >= analysis.baseEffectiveRate ? 'text-emerald-600' : 'text-rose-600'}`}>
            {fCur(analysis.extEffectiveRate)}/hr
          </div>
          <p className="text-[12px] text-zinc-400 mt-0.5">Based on {config.extendedHours.toFixed(1)} hrs/wk</p>
        </div>

        {/* Earning Power Drop/Gain */}
        <div className={`border p-2.5 rounded-none col-span-1 ${analysis.rateErosion > 0 ? 'bg-red-50/50 border-red-100 text-red-700' : (analysis.rateErosion === 0 ? 'bg-zinc-50 border-zinc-100 text-zinc-700' : 'bg-emerald-50/50 border-emerald-100 text-emerald-700')}`}>
          <span className={`text-[11px] font-bold uppercase tracking-wider block ${analysis.rateErosion > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
            {analysis.rateErosion > 0 ? 'Rate Erosion Impact' : 'Earning Rate Gain'}
          </span>
          <div className="text-xl font-extrabold mt-1">
            {analysis.rateErosion > 0 ? `-${fCur(analysis.rateErosion)}/hr` : `+${fCur(Math.abs(analysis.rateErosion))}/hr`}
          </div>
          <p className={`text-[12px] font-medium mt-0.5 ${analysis.rateErosion > 0 ? 'text-red-500/80' : 'text-emerald-600/80'}`}>
            {analysis.rateErosion > 0 
              ? `-${analysis.rateErosionPercent.toFixed(1)}% Earning Loss` 
              : `+${Math.abs(analysis.rateErosionPercent).toFixed(1)}% Earning Gain`}
          </p>
        </div>

        {/* Extra Uncompensated Time */}
        <div className={`border p-2.5 rounded-none ${isDeficit ? 'bg-red-50/50 border-red-150 text-red-700' : 'bg-emerald-50/50 border-emerald-150 text-emerald-700'}`}>
          <span className={`text-[11px] font-bold uppercase tracking-wider block ${isDeficit ? 'text-red-500' : 'text-emerald-600'}`}>
            {isDeficit ? 'Unpaid Work Time Lost' : 'Extra Compensated Time'}
          </span>
          <div className="text-xl font-bold mt-1">
            {analysis.weeklyHoursLost > 0 ? `+${analysis.weeklyHoursLost.toFixed(1)} hrs/wk` : `${analysis.weeklyHoursLost.toFixed(1)} hrs/wk`}
          </div>
          <p className={`text-[12px] mt-0.5 ${isDeficit ? 'text-red-400' : 'text-emerald-500'}`}>
            {analysis.weeklyHoursLost > 0 
              ? `+${analysis.yearlyHoursLost.toFixed(0)} hrs/yr uncompensated` 
              : `${Math.abs(analysis.yearlyHoursLost).toFixed(0)} hrs/yr saved`}
          </p>
        </div>
      </div>

      {/* Detailed Value Erosion Audit */}
      <div className={`border rounded-none p-3.5 space-y-3.5 ${isDeficit ? 'bg-gradient-to-tr from-rose-50/40 via-red-50/10 to-transparent border-red-100' : 'bg-gradient-to-tr from-emerald-50/40 via-green-50/10 to-transparent border-emerald-100'}`}>
        <h4 className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wider">
          {analysis.weeklyHoursLost > 0 ? (
            <>
              <Info className="w-4 h-4 text-red-500" /> Value Breakdown of Uncompensated Time Lost
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-emerald-500" /> Value Breakdown of Reclaimed Time Saved
            </>
          )}
        </h4>
        
        <p className="text-xs text-zinc-650 leading-relaxed">
          When you change hours (going from <strong>{formatTimeTo12Hour(config.shiftInStr)} to {formatTimeTo12Hour(config.baseOutStr)}</strong> to <strong>{formatTimeTo12Hour(config.shiftInStr)} to {formatTimeTo12Hour(config.extOutStr)}</strong> with a {config.mealBreak}-minute lunch) while salary remains fixed, you are {isDeficit ? 'gifting your employer' : (salary.mode === 'hourly' ? 'earning extra pay for' : 'reclaiming')} <strong>{Math.abs(analysis.weeklyHoursLost).toFixed(1)} hours of work per week</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1.5">
          <div className={`${isDeficit ? 'bg-red-50 border-red-200' : 'bg-white border-zinc-150'} border p-2.5 rounded-none shadow-3xs`}>
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">Weekly Financial {isDeficit ? 'Deficit' : 'Surplus'}</span>
            <div className={`text-base font-bold mt-1 ${isDeficit ? 'text-red-600' : 'text-emerald-600'}`}>{fCur(Math.abs(analysis.weeklyStraightLoss))}</div>
            <div className={`text-[10px] font-medium mt-0.5 ${isDeficit ? 'text-red-500' : 'text-emerald-600'}`}>OT Value (1.5x): {fCur(Math.abs(analysis.weeklyOvertimeLoss))}</div>
          </div>

          <div className={`${isDeficit ? 'bg-red-50 border-red-200' : 'bg-white border-zinc-150'} border p-2.5 rounded-none shadow-3xs`}>
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">{periodWeeks}-Week {isDeficit ? 'Deficit' : 'Surplus'}</span>
            <div className={`text-base font-bold mt-1 ${isDeficit ? 'text-red-600' : 'text-emerald-600'}`}>{fCur(Math.abs(analysis.periodStraightLoss))}</div>
            <div className={`text-[10px] font-medium mt-0.5 font-mono ${isDeficit ? 'text-red-500' : 'text-emerald-600'}`}>OT Value: {fCur(Math.abs(analysis.periodOvertimeLoss))}</div>
          </div>

          <div className={`${isDeficit ? 'bg-red-50 border-red-200' : 'bg-white border-zinc-150'} border p-2.5 rounded-none shadow-3xs`}>
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">Annual {isDeficit ? 'Deficit' : 'Surplus'} Value (52 wks)</span>
            <div className={`text-base font-extrabold mt-1 ${isDeficit ? 'text-red-600' : 'text-emerald-600'}`}>{fCur0(Math.abs(analysis.yearlyStraightLoss))}/yr</div>
            <div className={`text-[10px] font-bold mt-0.5 ${isDeficit ? 'text-red-500' : 'text-emerald-600'}`}>OT Value (1.5x): {fCur0(Math.abs(analysis.yearlyOvertimeLoss))}/yr</div>
          </div>
        </div>
      </div>

      {/* SVG Multi-Chart Panel */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-display">Multi-Angle Compensation Charts</h4>
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className={`flex items-center gap-1.5 px-3 py-1.5 border text-[11px] font-bold tracking-tight rounded-none transition-all shadow-3xs cursor-pointer hover:scale-105 active:scale-95 ${
                isSidebarOpen
                  ? 'bg-amber-500 border-amber-500 text-zinc-950 font-extrabold'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-950'
              }`}
              title="Toggle Right Inputs Sidebar"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isSidebarOpen ? 'Close Settings' : 'Expand Settings'}</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {/* Left Panel: Tabs list & Interactive Adjuster Slider */}
          <div className="flex flex-row flex-wrap gap-2 bg-zinc-50 p-2 rounded-none border border-zinc-250 items-center">
            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block mr-2">Chart Perspective:</span>
            <div className="flex flex-row gap-1">
              <button
                onClick={() => {
                  setActiveChart('erosion-curve');
                  setHoveredPoint(null);
                }}
                className={`px-3 py-1.5 rounded-none text-[10px] font-bold cursor-pointer transition-all ${
                  activeChart === 'erosion-curve'
                    ? 'bg-amber-500 text-zinc-950 shadow-3xs font-extrabold'
                    : 'bg-white text-zinc-600 hover:text-zinc-855 hover:bg-zinc-100 border border-zinc-200'
                }`}
              >
                Rate Erosion
              </button>
              <button
                onClick={() => {
                  setActiveChart('worth-gap');
                  setHoveredPoint(null);
                }}
                className={`px-3 py-1.5 rounded-none text-[10px] font-bold cursor-pointer transition-all ${
                  activeChart === 'worth-gap'
                    ? 'bg-amber-500 text-zinc-950 shadow-3xs font-extrabold'
                    : 'bg-white text-zinc-600 hover:text-zinc-855 hover:bg-zinc-100 border border-zinc-200'
                }`}
              >
                Weekly Gap
              </button>
              <button
                onClick={() => {
                  setActiveChart('cumulative-loss');
                  setHoveredPoint(null);
                }}
                className={`px-3 py-1.5 rounded-none text-[10px] font-bold cursor-pointer transition-all ${
                  activeChart === 'cumulative-loss'
                    ? 'bg-amber-500 text-zinc-950 shadow-3xs font-extrabold'
                    : 'bg-white text-zinc-600 hover:text-zinc-855 hover:bg-zinc-100 border border-zinc-200'
                }`}
              >
                Cumul. Loss
              </button>
              <button
                onClick={() => {
                  setActiveChart('yearly-comp');
                  setHoveredPoint(null);
                }}
                className={`px-3 py-1.5 rounded-none text-[10px] font-bold cursor-pointer transition-all ${
                  activeChart === 'yearly-comp'
                    ? 'bg-emerald-600 text-white shadow-3xs font-extrabold'
                    : 'bg-white text-zinc-600 hover:text-zinc-855 hover:bg-zinc-100 border border-zinc-200'
                }`}
              >
                Yearly Value
              </button>
            </div>

              {/* Slider for Yearly Compensation (only shown if yearly-comp is selected) */}
              {activeChart === 'yearly-comp' && (
                <div className="pt-3 border-t border-zinc-200 space-y-2.5 animate-fadeIn">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Adjust Yearly Salary</span>
                    <p className="text-[9px] text-zinc-500 leading-normal mt-0.5">Drag to modify contract base salary value instantly.</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-zinc-700">
                      <span>Salary:</span>
                      <span className="text-emerald-700 font-mono">${Math.round(salary.annualSalary).toLocaleString()}</span>
                    </div>
                    <input
                      type="range"
                      min="15000"
                      max="180000"
                      step="1000"
                      value={Math.round(salary.annualSalary) || 41600}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (useAppInputs) {
                          if (simulationActive && onUpdateSimSalary) {
                            onUpdateSimSalary('annual', val);
                          } else if (onUpdateSalary) {
                            onUpdateSalary('annual', val);
                          }
                        } else {
                          // Under custom overrides, recalculate localRate
                          const stdHours = shift.standardWeeklyHours || 40;
                          const calculatedRate = val / (stdHours * 52);
                          setLocalRate(calculatedRate);
                        }
                      }}
                      className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-zinc-200 rounded-lg appearance-none"
                    />
                    <div className="flex justify-between text-[8px] text-zinc-400">
                      <span>$15k</span>
                      <span>$180k</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Chart Info Legend */}
            <div className="text-[11px] text-zinc-500 leading-relaxed pt-2 border-t border-zinc-200 space-y-1 hidden md:block">
              <span className="font-bold text-zinc-400 block uppercase tracking-wider text-[8px]">Perspective Help</span>
              {activeChart === 'erosion-curve' && "Erosion curve details how your effective hourly rate declines as hours increase."}
              {activeChart === 'worth-gap' && "Compares flat fixed pay with your actual labor value including overtime worth."}
              {activeChart === 'cumulative-loss' && (isDeficit ? "Demonstrates the cumulative unpaid labor deficit building up over time." : "Demonstrates the cumulative extra earnings gained over time.")}
              {activeChart === 'yearly-comp' && "Visualizes your fixed annual salary relative to what your time is actually worth."}
            </div>
          </div>

          {/* Right Panel: Chart Area */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] text-zinc-550 border-b border-zinc-150 pb-1.5">
              <span className="font-medium text-zinc-500 font-mono">
                Active Angle: {activeChart === 'erosion-curve' && 'Rate Erosion Curve'}
                {activeChart === 'worth-gap' && 'Weekly Compensation worth vs hours'}
                {activeChart === 'cumulative-loss' && `Cumulative Loss Timeline (${periodWeeks} Weeks)`}
                {activeChart === 'yearly-comp' && 'Equivalent Yearly Compensation'}
              </span>
              <div className="flex gap-4 text-[9.5px]">
                {activeChart === 'erosion-curve' && (
                  <>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: chartCols.baseline }} /> Baseline ({config.baseHours.toFixed(1)}h)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: chartCols.extended }} /> Extended ({config.extendedHours.toFixed(1)}h)
                    </span>
                  </>
                )}
                {activeChart === 'worth-gap' && (
                  <>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.trend1 }} /> {salary.mode === 'hourly' ? 'Straight Time Pay' : `Flat Paid (${fCur0(config.weeklyPay)})`}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.baseline }} /> Time Worth
                    </span>
                  </>
                )}
                {activeChart === 'cumulative-loss' && (
                  <>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 bg-amber-500 rounded" />{isDeficit ? 'Straight-Time Loss' : 'Straight-Time Gain'}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.extended }} />{isDeficit ? 'OT Worth Loss' : 'OT Premium Gain'}
                    </span>
                  </>
                )}
                {activeChart === 'yearly-comp' && (
                  <>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 rounded" /> Actual Paid
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-1 rounded" style={{ backgroundColor: chartCols.baseline }} /> True Worth
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* SVG Container */}
            <div className="relative bg-zinc-50 border border-zinc-200 rounded-none p-3 shadow-2xs overflow-hidden select-none">
              <svg
                ref={containerRef}
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-auto cursor-crosshair"
                onMouseMove={handleMouseMove}
                onTouchMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onTouchEnd={handleMouseLeave}
              >
                {/* Grid Lines - Horizontal */}
                {Array.from({ length: activeChartData.gridCountY }).map((_, i) => {
                  const rValue = activeChartData.minY + (i * (activeChartData.maxY - activeChartData.minY)) / (activeChartData.gridCountY - 1);
                  const yPos = scaleY(rValue);
                  return (
                    <g key={`y-grid-${i}`}>
                      <line
                        x1={paddingLeft}
                        y1={yPos}
                        x2={svgWidth - paddingRight}
                        y2={yPos}
                        stroke="#e4e4e7"
                        strokeWidth="0.75"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={paddingLeft - 8}
                        y={yPos + 4}
                        fill="#52525b"
                        fontSize={isMobile ? "13" : "11"}
                        fontFamily="monospace"
                        fontWeight="600"
                        textAnchor="end"
                      >
                        {activeChartData.yFormat(rValue)}
                      </text>
                    </g>
                  );
                })}

                {/* Grid Lines - Vertical */}
                {Array.from({ length: activeChartData.gridCountX }).map((_, i) => {
                  const hValue = activeChartData.minX + (i * (activeChartData.maxX - activeChartData.minX)) / (activeChartData.gridCountX - 1);
                  const xPos = scaleX(hValue);
                  return (
                    <g key={`x-grid-${i}`}>
                      <line
                        x1={xPos}
                        y1={paddingTop}
                        x2={xPos}
                        y2={svgHeight - paddingBottom}
                        stroke="#e4e4e7"
                        strokeWidth="0.75"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={xPos}
                        y={svgHeight - paddingBottom + (isMobile ? 14 : 16)}
                        fill="#52525b"
                        fontSize={isMobile ? "13" : "11"}
                        fontFamily="monospace"
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        {activeChartData.xFormat(hValue)}
                      </text>
                    </g>
                  );
                })}

                {/* Standard 40 Hour Reference Line */}
                {activeChart !== 'cumulative-loss' && (shift.standardWeeklyHours || 40) >= activeChartData.minX && (shift.standardWeeklyHours || 40) <= activeChartData.maxX && (
                  <g key="standard-hours-ref-line">
                    <line
                      x1={scaleX(shift.standardWeeklyHours || 40)}
                      y1={paddingTop}
                      x2={scaleX(shift.standardWeeklyHours || 40)}
                      y2={svgHeight - paddingBottom}
                      stroke={chartCols.baseline}
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      className="opacity-95"
                    />
                    <text
                      x={scaleX(shift.standardWeeklyHours || 40) + 4}
                      y={svgHeight - paddingBottom - 8}
                      fill="#047857"
                      fontSize={isMobile ? "12" : "11"}
                      fontWeight="bold"
                      fontFamily="sans-serif"
                    >
                      Standard ({shift.standardWeeklyHours || 40}h)
                    </text>
                  </g>
                )}

                {/* Polyline / Path rendering depending on active chart */}
                {activeChart === 'erosion-curve' && activeChartData.curvePoints && (
                  <>
                    {/* Erosion Curve Line */}
                    <path
                      d={activeChartData.curvePoints
                        ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke={chartCols.trend2}
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      className="opacity-90"
                    />

                    {/* Plot standard baseline point */}
                    <circle
                      cx={scaleX(config.baseHours)}
                      cy={scaleY(analysis.baseEffectiveRate)}
                      r="6.5"
                      fill={chartCols.baseline}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />
                    {/* Baseline indicator lines */}
                    <line x1={scaleX(config.baseHours)} y1={scaleY(analysis.baseEffectiveRate)} x2={scaleX(config.baseHours)} y2={svgHeight - paddingBottom} stroke={chartCols.baseline} strokeDasharray="3 3" strokeOpacity="0.5" />
                    <line x1={paddingLeft} y1={scaleY(analysis.baseEffectiveRate)} x2={scaleX(config.baseHours)} y2={scaleY(analysis.baseEffectiveRate)} stroke={chartCols.baseline} strokeDasharray="3 3" strokeOpacity="0.5" />
                    
                     {/* Y-axis left label popout */}
                    <g transform={isMobile 
                      ? `translate(${paddingLeft - 44}, ${scaleY(analysis.baseEffectiveRate) - 7})`
                      : `translate(${paddingLeft - 56}, ${scaleY(analysis.baseEffectiveRate) - 9})`}>
                      <rect width={isMobile ? "40" : "52"} height={isMobile ? "14" : "18"} rx="3" fill={chartCols.baseline} />
                      <text x={isMobile ? "20" : "26"} y={isMobile ? "10" : "13"} fill="#ffffff" fontSize={isMobile ? "8.5" : "10"} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {fCur(analysis.baseEffectiveRate)}
                      </text>
                    </g>
                    {/* X-axis bottom label popout */}
                    <g transform={isMobile
                      ? `translate(${scaleX(config.baseHours) - 19}, ${svgHeight - paddingBottom + 2})`
                      : `translate(${scaleX(config.baseHours) - 24}, ${svgHeight - paddingBottom + 2})`}>
                      <rect width={isMobile ? "38" : "48"} height={isMobile ? "14" : "16"} rx="3" fill={chartCols.baseline} />
                      <text x={isMobile ? "19" : "24"} y={isMobile ? "10" : "12"} fill="#ffffff" fontSize={isMobile ? "8.5" : "10"} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {config.baseHours.toFixed(1)}h
                      </text>
                    </g>

                    <text x={scaleX(config.baseHours) + 5} y={scaleY(analysis.baseEffectiveRate) - 5} fill={chartCols.baseline} fontSize={isMobile ? "11" : "11"} fontWeight="bold">
                      {fCur(analysis.baseEffectiveRate)} | {config.baseHours.toFixed(1)}h
                    </text>

                    {/* Plot extended uncompensated point */}
                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(analysis.extEffectiveRate)}
                      r="6.5"
                      fill={chartCols.extended}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />
                    {/* Extended indicator lines */}
                    <line x1={scaleX(config.extendedHours)} y1={scaleY(analysis.extEffectiveRate)} x2={scaleX(config.extendedHours)} y2={svgHeight - paddingBottom} stroke={chartCols.extended} strokeDasharray="3 3" strokeOpacity="0.5" />
                    <line x1={paddingLeft} y1={scaleY(analysis.extEffectiveRate)} x2={scaleX(config.extendedHours)} y2={scaleY(analysis.extEffectiveRate)} stroke={chartCols.extended} strokeDasharray="3 3" strokeOpacity="0.5" />
                    
                    {/* Y-axis left label popout */}
                    <g transform={isMobile
                      ? `translate(${paddingLeft - 44}, ${scaleY(analysis.extEffectiveRate) - 7})`
                      : `translate(${paddingLeft - 56}, ${scaleY(analysis.extEffectiveRate) - 9})`}>
                      <rect width={isMobile ? "40" : "52"} height={isMobile ? "14" : "18"} rx="3" fill={chartCols.extended} />
                      <text x={isMobile ? "20" : "26"} y={isMobile ? "10" : "13"} fill="#ffffff" fontSize={isMobile ? "8.5" : "10"} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {fCur(analysis.extEffectiveRate)}
                      </text>
                    </g>
                    {/* X-axis bottom label popout */}
                    <g transform={isMobile
                      ? `translate(${scaleX(config.extendedHours) - 19}, ${svgHeight - paddingBottom + 2})`
                      : `translate(${scaleX(config.extendedHours) - 24}, ${svgHeight - paddingBottom + 2})`}>
                      <rect width={isMobile ? "38" : "48"} height={isMobile ? "14" : "16"} rx="3" fill={chartCols.extended} />
                      <text x={isMobile ? "19" : "24"} y={isMobile ? "10" : "12"} fill="#ffffff" fontSize={isMobile ? "8.5" : "10"} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {config.extendedHours.toFixed(1)}h
                      </text>
                    </g>

                    <text x={scaleX(config.extendedHours) + 5} y={scaleY(analysis.extEffectiveRate) - 5} fill={chartCols.extended} fontSize={isMobile ? "11" : "11"} fontWeight="bold">
                      {fCur(analysis.extEffectiveRate)} | {config.extendedHours.toFixed(1)}h
                    </text>
                  </>
                )}

                {activeChart === 'worth-gap' && activeChartData.curvePoints && (
                  <>
                    {/* Shaded Gap Area (Polygon) for hours above standardWeeklyHours when in salaried mode */}
                    {salary.mode === 'salaried' && config.extendedHours > (shift.standardWeeklyHours || 40) && (
                      <path
                        d={`
                          M ${scaleX(shift.standardWeeklyHours || 40).toFixed(1)} ${scaleY(config.weeklyPay).toFixed(1)}
                          L ${scaleX(config.extendedHours).toFixed(1)} ${scaleY(config.weeklyPay).toFixed(1)}
                          L ${scaleX(config.extendedHours).toFixed(1)} ${scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.extendedHours) : 0).toFixed(1)}
                          L ${scaleX(shift.standardWeeklyHours || 40).toFixed(1)} ${scaleY(activeChartData.getWorth ? activeChartData.getWorth(shift.standardWeeklyHours || 40) : 0).toFixed(1)}
                          Z
                        `}
                        fill="#ef4444"
                        fillOpacity="0.12"
                      />
                    )}

                    {/* Flat Actual Salary Line (or Straight Time if hourly) */}
                    {salary.mode === 'hourly' ? (
                      <path
                        d={activeChartData.curvePoints
                          ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.xVal * config.baseRate).toFixed(1)}`)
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
                    )}

                    {/* True Worth Line */}
                    <path
                      d={activeChartData.curvePoints
                        ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke={chartCols.baseline}
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      className="opacity-90"
                    />

                    {/* Standard Baseline point */}
                    <circle
                      cx={scaleX(config.baseHours)}
                      cy={scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.baseHours) : 0)}
                      r="6.5"
                      fill={chartCols.baseline}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Extended actual paid point */}
                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(salary.mode === 'hourly' ? (config.extendedHours * config.baseRate) : config.weeklyPay)}
                      r="6.5"
                      fill={chartCols.trend1}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Extended true value point */}
                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.extendedHours) : 0)}
                      r="6.5"
                      fill={chartCols.baseline}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Gap vertical dotted line */}
                    <line
                      x1={scaleX(config.extendedHours)}
                      y1={scaleY(salary.mode === 'hourly' ? (config.extendedHours * config.baseRate) : config.weeklyPay)}
                      x2={scaleX(config.extendedHours)}
                      y2={scaleY(activeChartData.getWorth ? activeChartData.getWorth(config.extendedHours) : 0)}
                      stroke="#ef4444"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                  </>
                )}

                {activeChart === 'yearly-comp' && activeChartData.curvePoints && (
                  <>
                    {/* Shaded Area between True Worth and Flat Salary */}
                    {salary.mode === 'salaried' && config.extendedHours > (shift.standardWeeklyHours || 40) && (
                      <path
                        d={`
                          M ${scaleX(shift.standardWeeklyHours || 40).toFixed(1)} ${scaleY(activeChartData.flatSalary).toFixed(1)}
                          L ${scaleX(config.extendedHours).toFixed(1)} ${scaleY(activeChartData.flatSalary).toFixed(1)}
                          L ${scaleX(config.extendedHours).toFixed(1)} ${scaleY(activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(config.extendedHours) : 0).toFixed(1)}
                          L ${scaleX(shift.standardWeeklyHours || 40).toFixed(1)} ${scaleY(activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(shift.standardWeeklyHours || 40) : 0).toFixed(1)}
                          Z
                        `}
                        fill={chartCols.baseline}
                        fillOpacity="0.1"
                      />
                    )}

                    {/* Flat Actual Salary Line */}
                    <line
                      x1={scaleX(activeChartData.minX)}
                      y1={scaleY(activeChartData.flatSalary)}
                      x2={scaleX(activeChartData.maxX)}
                      y2={scaleY(activeChartData.flatSalary)}
                      stroke={chartCols.trend1}
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                      className="opacity-90"
                    />

                    {/* True Worth Line */}
                    <path
                      d={activeChartData.curvePoints
                        ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke={chartCols.baseline}
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      className="opacity-90"
                    />

                    {/* Standard Baseline True Worth point */}
                    <circle
                      cx={scaleX(config.baseHours)}
                      cy={scaleY(activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(config.baseHours) : 0)}
                      r="6"
                      fill={chartCols.baseline}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Standard Baseline Flat Salary point */}
                    <circle
                      cx={scaleX(config.baseHours)}
                      cy={scaleY(activeChartData.flatSalary)}
                      r="6"
                      fill={chartCols.trend1}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Extended actual paid point */}
                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(activeChartData.flatSalary)}
                      r="6"
                      fill={chartCols.trend1}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Extended true value point */}
                    <circle
                      cx={scaleX(config.extendedHours)}
                      cy={scaleY(activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(config.extendedHours) : 0)}
                      r="6"
                      fill={chartCols.baseline}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="cursor-pointer shadow-sm transition-all hover:scale-125"
                    />

                    {/* Gap vertical dotted line */}
                    <line
                      x1={scaleX(config.extendedHours)}
                      y1={scaleY(activeChartData.flatSalary)}
                      x2={scaleX(config.extendedHours)}
                      y2={scaleY(activeChartData.getYearlyWorth ? activeChartData.getYearlyWorth(config.extendedHours) : 0)}
                      stroke="#ef4444"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                  </>
                )}

                {activeChart === 'cumulative-loss' && activeChartData.straightPoints && activeChartData.overtimePoints && (
                  <>
                    {/* Area under overtime loss curve */}
                    <path
                      d={`
                        M ${scaleX(0).toFixed(1)} ${scaleY(0).toFixed(1)}
                        ${activeChartData.overtimePoints?.map(p => `L ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`).join(' ')}
                        L ${scaleX(periodWeeks || 13).toFixed(1)} ${scaleY(0).toFixed(1)}
                        Z
                      `}
                      fill={chartCols.extended}
                      fillOpacity="0.08"
                    />

                    {/* Area under straight-time curve */}
                    <path
                      d={`
                        M ${scaleX(0).toFixed(1)} ${scaleY(0).toFixed(1)}
                        ${activeChartData.straightPoints?.map(p => `L ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`).join(' ')}
                        L ${scaleX(periodWeeks || 13).toFixed(1)} ${scaleY(0).toFixed(1)}
                        Z
                      `}
                      fill="#fbbf24"
                      fillOpacity="0.06"
                    />

                    {/* Straight Time Line */}
                    <path
                      d={activeChartData.straightPoints
                        ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke={chartCols.trend2}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Overtime Line */}
                    <path
                      d={activeChartData.overtimePoints
                        ?.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.xVal).toFixed(1)} ${scaleY(p.yVal).toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke={chartCols.extended}
                      strokeWidth="2.75"
                      strokeLinecap="round"
                    />

                    {/* End Point straight-loss */}
                    <circle
                      cx={scaleX(periodWeeks || 13)}
                      cy={scaleY((periodWeeks || 13) * analysis.weeklyStraightLoss)}
                      r="5"
                      fill={chartCols.trend2}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />

                    {/* End Point overtime-loss */}
                    <circle
                      cx={scaleX(periodWeeks || 13)}
                      cy={scaleY((periodWeeks || 13) * analysis.weeklyOvertimeLoss)}
                      r="5"
                      fill={chartCols.extended}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </>
                )}

                {/* Labels */}
                <text
                  x={svgWidth / 2 + paddingLeft / 2}
                  y={svgHeight - (isMobile ? 4 : 6)}
                  fill="#3f3f46"
                  fontSize={isMobile ? "12" : "11"}
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {activeChartData.xLabel}
                </text>

                <text
                  x={isMobile ? "12" : "18"}
                  y={svgHeight / 2}
                  fill="#3f3f46"
                  fontSize={isMobile ? "12" : "11"}
                  fontWeight="600"
                  textAnchor="middle"
                  transform={`rotate(-90 ${isMobile ? 12 : 18} ${svgHeight / 2})`}
                >
                  {activeChartData.yLabel}
                </text>

                {/* Interactive hover tooltip inside SVG */}
                {hoveredPoint && (
                  <g>
                    {/* Vertical hover line */}
                    <line
                      x1={hoveredPoint.x}
                      y1={paddingTop}
                      x2={hoveredPoint.x}
                      y2={svgHeight - paddingBottom}
                      stroke="#4b5563"
                      strokeWidth="1.25"
                      strokeDasharray="2 2"
                      className="opacity-75"
                    />

                    {/* Horizontal tracking line that moves with cursor */}
                    <line
                      x1={paddingLeft}
                      y1={hoveredPoint.y}
                      x2={svgWidth - paddingRight}
                      y2={hoveredPoint.y}
                      stroke="#4b5563"
                      strokeWidth="1.25"
                      strokeDasharray="2 2"
                      className="opacity-75"
                    />

                    {/* Y-axis moving label badge */}
                    <g transform={`translate(${isMobile ? paddingLeft - 44 : paddingLeft - 56}, ${Math.max(paddingTop, Math.min(svgHeight - paddingBottom - (isMobile ? 14 : 18), hoveredPoint.y - (isMobile ? 7 : 9)))})`}>
                      <rect width={isMobile ? "40" : "52"} height={isMobile ? "14" : "18"} rx="3" fill="#374151" />
                      <text x={isMobile ? "20" : "26"} y={isMobile ? "10" : "13"} fill="#ffffff" fontSize={isMobile ? "8" : "10"} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {activeChart === 'yearly-comp' 
                          ? `$${Math.round(scaleYInverse(hoveredPoint.y) / 1000)}k`
                          : activeChart === 'erosion-curve'
                          ? `$${scaleYInverse(hoveredPoint.y).toFixed(1)}`
                          : `$${Math.round(scaleYInverse(hoveredPoint.y))}`}
                      </text>
                    </g>
                    
                    {/* Intersection Circle */}
                    <circle
                      cx={hoveredPoint.x}
                      cy={hoveredPoint.y}
                      r="5"
                      fill={
                        activeChart === 'erosion-curve'
                          ? chartCols.trend2
                          : activeChart === 'worth-gap'
                          ? chartCols.baseline
                          : activeChart === 'yearly-comp'
                          ? chartCols.baseline
                          : chartCols.extended
                      }
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />

                    {/* Tooltip Card inside SVG */}
                    <g transform={isMobile
                      ? `translate(${hoveredPoint.x > svgWidth - 160 ? hoveredPoint.x - 165 : hoveredPoint.x + 10}, ${hoveredPoint.y > svgHeight - 80 ? hoveredPoint.y - 75 : hoveredPoint.y - 10})`
                      : `translate(${hoveredPoint.x > svgWidth - 190 ? hoveredPoint.x - 195 : hoveredPoint.x + 15}, ${hoveredPoint.y > svgHeight - 90 ? hoveredPoint.y - 85 : hoveredPoint.y - 10})`
                    }>
                      <rect
                        width={isMobile ? "150" : "180"}
                        height={isMobile ? "70" : "80"}
                        rx="6"
                        fill="#ffffff"
                        stroke="#cbd5e1"
                        strokeWidth="1.5"
                        className="shadow-md"
                      />
                      {activeChart === 'erosion-curve' && (
                        <>
                          <text x="8" y={isMobile ? "16" : "18"} fill="#0f172a" fontSize={isMobile ? "10.5" : "11.5"} fontWeight="bold">
                            {hoveredPoint.hours.toFixed(1)} hrs worked/wk
                          </text>
                          <text x="8" y={isMobile ? "32" : "36"} fill="#b45309" fontSize={isMobile ? "10" : "11"} fontWeight="bold">
                            Rate: ${hoveredPoint.rate.toFixed(2)}/hr
                          </text>
                          <text x="8" y={isMobile ? "46" : "52"} fill="#e11d48" fontSize={isMobile ? "9.5" : "10.5"} fontWeight="bold">
                            {salary.mode === 'hourly' ? 'Premium' : 'Erosion'}: {salary.mode === 'hourly' ? '+' : '-'}${Math.abs(config.baseRate - hoveredPoint.rate).toFixed(2)}/hr
                          </text>
                          <text x="8" y={isMobile ? "58" : "66"} fill="#64748b" fontSize={isMobile ? "8.5" : "9"} fontStyle="italic" fontWeight="500">
                            {salary.mode === 'hourly' ? 'Base Standard Pay' : 'Salary Kept Constant'}: ${salary.mode === 'hourly' ? fCur0(hoveredPoint.hours * config.baseRate) : fCur0(config.weeklyPay)}/wk
                          </text>
                        </>
                      )}
                      {activeChart === 'worth-gap' && (
                        <>
                          <text x="8" y={isMobile ? "16" : "18"} fill="#0f172a" fontSize={isMobile ? "10.5" : "11.5"} fontWeight="bold">
                            {hoveredPoint.hours.toFixed(1)} hrs worked/wk
                          </text>
                          <text x="8" y={isMobile ? "32" : "36"} fill={chartCols.baseline} fontSize={isMobile ? "10" : "11"} fontWeight="bold">
                            Worth of Time: ${hoveredPoint.rate.toFixed(2)}/wk
                          </text>
                          <text x="8" y={isMobile ? "46" : "52"} fill={chartCols.trend1} fontSize={isMobile ? "9.5" : "10.5"} fontWeight="bold">
                            {salary.mode === 'hourly' ? 'Straight Time' : 'Actual Paid'}: ${salary.mode === 'hourly' ? (hoveredPoint.hours * config.baseRate).toFixed(2) : config.weeklyPay.toFixed(2)}/wk
                          </text>
                          <text x="8" y={isMobile ? "58" : "66"} fill="#e11d48" fontSize={isMobile ? "8.5" : "9"} fontWeight="bold">
                            {hoveredPoint.hours > (shift.standardWeeklyHours || 40)
                              ? `${salary.mode === 'hourly' ? 'OT Premium' : 'Unpaid Deficit'}: ${salary.mode === 'hourly' ? '+' : '-'}${fCur(Math.abs(hoveredPoint.rate - (salary.mode === 'hourly' ? hoveredPoint.hours * config.baseRate : config.weeklyPay)))}/wk`
                              : 'Within Standard Contract'}
                          </text>
                        </>
                      )}
                      {activeChart === 'yearly-comp' && (
                        <>
                          <text x="8" y={isMobile ? "16" : "18"} fill="#0f172a" fontSize={isMobile ? "10.5" : "11.5"} fontWeight="bold">
                            {hoveredPoint.hours.toFixed(1)} hrs worked/wk
                          </text>
                          <text x="8" y={isMobile ? "32" : "36"} fill={chartCols.baseline} fontSize={isMobile ? "10" : "11"} fontWeight="bold">
                            Worth: ${Math.round(hoveredPoint.rate).toLocaleString()}/yr
                          </text>
                          <text x="8" y={isMobile ? "46" : "52"} fill={chartCols.trend1} fontSize={isMobile ? "9.5" : "10.5"} fontWeight="bold">
                            {salary.mode === 'hourly' ? 'Base Annual Equivalent' : 'Actual Paid'}: ${Math.round(activeChartData.flatSalary).toLocaleString()}/yr
                          </text>
                          <text x="8" y={isMobile ? "58" : "66"} fill="#e11d48" fontSize={isMobile ? "8.5" : "9"} fontWeight="bold">
                            {hoveredPoint.hours > (shift.standardWeeklyHours || 40)
                              ? `${salary.mode === 'hourly' ? 'Extra Premium' : 'Worth Gap'}: ${salary.mode === 'hourly' ? '+' : '-'}${fCur0(Math.abs(hoveredPoint.rate - activeChartData.flatSalary))}/yr`
                              : 'Within Standard Contract'}
                          </text>
                        </>
                      )}
                      {activeChart === 'cumulative-loss' && (
                        <>
                          <text x="8" y={isMobile ? "16" : "18"} fill="#0f172a" fontSize={isMobile ? "10.5" : "11.5"} fontWeight="bold">
                            Week {hoveredPoint.hours} of Evaluation
                          </text>
                          <text x="8" y={isMobile ? "32" : "36"} fill={chartCols.extended} fontSize={isMobile ? "10" : "11"} fontWeight="bold">
                            OT Value Lost: ${hoveredPoint.rate.toFixed(0)}
                          </text>
                          <text x="8" y={isMobile ? "46" : "52"} fill={chartCols.trend2} fontSize={isMobile ? "9.5" : "10.5"} fontWeight="bold">
                            Straight-Value Loss: ${(hoveredPoint.hours * analysis.weeklyStraightLoss).toFixed(0)}
                          </text>
                          <text x="8" y={isMobile ? "58" : "66"} fill="#64748b" fontSize={isMobile ? "8.5" : "9"} fontStyle="italic" fontWeight="500">
                            {isDeficit ? 'Loss of ' : 'Gaining '}{Math.abs(analysis.weeklyHoursLost).toFixed(1)} hrs/wk {isDeficit ? 'unpaid' : 'extra'}
                          </text>
                        </>
                      )}
                    </g>
                  </g>
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>
  );
}
