import { useState, useEffect, useMemo, MouseEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sun,
  Moon,
  DollarSign,
  Clock,
  Download,
  Settings,
  Layers,
  ArrowRightLeft,
  Info,
  TrendingDown,
  Sparkles,
  Percent,
  Calendar,
  Trash2,
  BookmarkCheck,
  Check,
  Briefcase
} from 'lucide-react';

import { SalaryConfig, ShiftConfig, TaxConfig, ScenarioTemplate, CalculationResult } from './types';
import { calculateEarnings, REGION_PRESETS } from './utils/calculator';
import { exportCalculationToPDF } from './utils/pdfExport';
import WageErosionAnalyzer from './components/WageErosionAnalyzer';

const formatTimeTo12h = (timeStr: string) => {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hour = parseInt(parts[0], 10);
  const min = parts[1];
  if (isNaN(hour)) return timeStr;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${min} ${ampm}`;
};

export default function App() {
  // --- Dark Mode State (Permanently Disabled as per request) ---
  const darkMode = false;

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('dark');
    localStorage.setItem('darkMode_v2', 'false');
  }, []);

  // --- Storage change synchronization ---
  const [dummyState, setDummyState] = useState(0);
  useEffect(() => {
    const handleStorageChange = () => {
      setDummyState(prev => prev + 1);
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // --- Load custom defaults from localStorage ---
  const customDefaults = useMemo(() => {
    const saved = localStorage.getItem('compensationPlannerDefaults_v3');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse custom defaults", e);
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dummyState]);

  // --- Settings Page Modal Open State ---
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const chartColors = useMemo(() => ({
    baseline: customDefaults?.chartColors?.baseline || '#10b981',
    extended: customDefaults?.chartColors?.extended || '#f43f5e',
    trend1: customDefaults?.chartColors?.trend1 || '#0284c7',
    trend2: customDefaults?.chartColors?.trend2 || '#d97706',
  }), [customDefaults]);

  // Default values as requested: 8:30 AM to 5:15 PM, 30 min break, $20 base hourly rate, salaried by default
  const defaultSalary: SalaryConfig = useMemo(() => ({
    mode: customDefaults?.salaryMode || 'salaried',
    hourlyRate: customDefaults?.hourlyRate !== undefined ? customDefaults.hourlyRate : 20,
    annualSalary: customDefaults?.annualSalary !== undefined ? customDefaults.annualSalary : 41600,
  }), [customDefaults]);

  const defaultShift: ShiftConfig = useMemo(() => ({
    shiftIn: customDefaults?.shiftIn || '08:30',
    shiftOut: customDefaults?.shiftOut || '17:15',
    mealBreak: customDefaults?.mealBreak !== undefined ? customDefaults.mealBreak : 30,
    workDaysPerWeek: customDefaults?.workDaysPerWeek !== undefined ? customDefaults.workDaysPerWeek : 5,
    standardDailyHours: customDefaults?.standardDailyHours !== undefined ? customDefaults.standardDailyHours : 8,
    standardWeeklyHours: customDefaults?.standardWeeklyHours !== undefined ? customDefaults.standardWeeklyHours : 40,
  }), [customDefaults]);

  const defaultTax: TaxConfig = useMemo(() => {
    const preset = customDefaults?.taxPreset || 'US-Fed';
    return JSON.parse(JSON.stringify(REGION_PRESETS[preset] || REGION_PRESETS['US-Fed']));
  }, [customDefaults]);

  // --- Base Scenario State ---
  const [salary, setSalary] = useState<SalaryConfig>(defaultSalary);
  const [shift, setShift] = useState<ShiftConfig>(defaultShift);
  const [tax, setTax] = useState<TaxConfig>(defaultTax);
  const [regionKey, setRegionKey] = useState<string>('US-Fed');
  const [overtimeMultiplier, setOvertimeMultiplier] = useState<number>(1.5);
  const [periodWeeks, setPeriodWeeks] = useState<number>(13); // Default 13 weeks (3 months)

  // Update states if customDefaults is loaded or changed
  useEffect(() => {
    const defSalary = {
      mode: customDefaults?.salaryMode || 'salaried',
      hourlyRate: customDefaults?.hourlyRate !== undefined ? customDefaults.hourlyRate : 20,
      annualSalary: customDefaults?.annualSalary !== undefined ? customDefaults.annualSalary : 41600,
    };
    const defShift = {
      shiftIn: customDefaults?.shiftIn || '08:30',
      shiftOut: customDefaults?.shiftOut || '17:15',
      mealBreak: customDefaults?.mealBreak !== undefined ? customDefaults.mealBreak : 30,
      workDaysPerWeek: customDefaults?.workDaysPerWeek !== undefined ? customDefaults.workDaysPerWeek : 5,
      standardDailyHours: customDefaults?.standardDailyHours !== undefined ? customDefaults.standardDailyHours : 8,
      standardWeeklyHours: customDefaults?.standardWeeklyHours !== undefined ? customDefaults.standardWeeklyHours : 40,
    };
    setSalary(defSalary);
    setShift(defShift);
    
    if (customDefaults?.taxPreset) {
      setRegionKey(customDefaults.taxPreset);
      setTax(JSON.parse(JSON.stringify(REGION_PRESETS[customDefaults.taxPreset] || REGION_PRESETS['US-Fed'])));
    }
    if (customDefaults?.overtimeMultiplier !== undefined) {
      setOvertimeMultiplier(customDefaults.overtimeMultiplier);
    }
    if (customDefaults?.periodWeeks !== undefined) {
      setPeriodWeeks(customDefaults.periodWeeks);
    }
  }, [customDefaults]);

  // --- Simulation / Scenario Builder States ---
  const [simulationActive, setSimulationActive] = useState<boolean>(true);
  const [simSalary, setSimSalary] = useState<SalaryConfig>(defaultSalary);
  const [simShift, setSimShift] = useState<ShiftConfig>(defaultShift);
  const [simTax, setSimTax] = useState<TaxConfig>(defaultTax);
  const [simRegionKey, setSimRegionKey] = useState<string>('US-Fed');

  // Synchronized salary updater for base config
  const updateBaseSalary = (type: 'annual' | 'hourly', value: number) => {
    const stdWeeklyHours = shift.standardWeeklyHours || 40;
    if (type === 'annual') {
      const hourly = value / (stdWeeklyHours * 52);
      setSalary(prev => ({
        ...prev,
        annualSalary: value,
        hourlyRate: Number(hourly.toFixed(4)), // 4 decimal places for precision
      }));
    } else {
      const annual = value * stdWeeklyHours * 52;
      setSalary(prev => ({
        ...prev,
        hourlyRate: value,
        annualSalary: Math.round(annual),
      }));
    }
  };

  // Synchronized salary updater for simulation config
  const updateSimSalary = (type: 'annual' | 'hourly', value: number) => {
    const stdWeeklyHours = simShift.standardWeeklyHours || 40;
    if (type === 'annual') {
      const hourly = value / (stdWeeklyHours * 52);
      setSimSalary(prev => ({
        ...prev,
        annualSalary: value,
        hourlyRate: Number(hourly.toFixed(4)),
      }));
    } else {
      const annual = value * stdWeeklyHours * 52;
      setSimSalary(prev => ({
        ...prev,
        hourlyRate: value,
        annualSalary: Math.round(annual),
      }));
    }
  };

  // Sync simulation config with base config when simulation is first turned on
  const handleToggleSimulation = () => {
    if (!simulationActive) {
      setSimSalary({ ...salary });
      setSimShift({ ...shift });
      setSimTax(JSON.parse(JSON.stringify(tax)));
      setSimRegionKey(regionKey);
    }
    setSimulationActive(!simulationActive);
  };

  // --- Saved Templates State ---
  const [savedTemplates, setSavedTemplates] = useState<ScenarioTemplate[]>(() => {
    const saved = localStorage.getItem('compensationTemplates');
    return saved ? JSON.parse(saved) : [];
  });
  const [newTemplateName, setNewTemplateName] = useState<string>('');
  const [templateSaveSuccess, setTemplateSaveSuccess] = useState<boolean>(false);

  // Save templates helper
  const handleSaveTemplate = () => {
    if (!newTemplateName.trim()) return;

    const newTemplate: ScenarioTemplate = {
      id: `template-${Date.now()}`,
      name: newTemplateName.trim(),
      salary: simulationActive ? simSalary : salary,
      shift: simulationActive ? simShift : shift,
      tax: simulationActive ? simTax : tax,
      createdAt: new Date().toLocaleDateString(),
    };

    const updated = [...savedTemplates, newTemplate];
    setSavedTemplates(updated);
    localStorage.setItem('compensationTemplates', JSON.stringify(updated));
    setNewTemplateName('');
    setTemplateSaveSuccess(true);
    setTimeout(() => setTemplateSaveSuccess(false), 2000);
  };

  // Load template helper
  const handleLoadTemplate = (t: ScenarioTemplate) => {
    if (simulationActive) {
      setSimSalary({ ...t.salary });
      setSimShift({ ...t.shift });
      setSimTax(JSON.parse(JSON.stringify(t.tax)));
      // Find region key
      const key = Object.keys(REGION_PRESETS).find(
        (k) => REGION_PRESETS[k].region === t.tax.region
      ) || 'Custom';
      setSimRegionKey(key);
    } else {
      setSalary({ ...t.salary });
      setShift({ ...t.shift });
      setTax(JSON.parse(JSON.stringify(t.tax)));
      const key = Object.keys(REGION_PRESETS).find(
        (k) => REGION_PRESETS[k].region === t.tax.region
      ) || 'Custom';
      setRegionKey(key);
    }
  };

  // Delete template helper
  const handleDeleteTemplate = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    const updated = savedTemplates.filter((t) => t.id !== id);
    setSavedTemplates(updated);
    localStorage.setItem('compensationTemplates', JSON.stringify(updated));
  };

  // --- Calculation Outputs ---
  const baseResults: CalculationResult = useMemo(() => {
    return calculateEarnings(salary, shift, tax, overtimeMultiplier, periodWeeks);
  }, [salary, shift, tax, overtimeMultiplier, periodWeeks]);

  const simResults: CalculationResult = useMemo(() => {
    return calculateEarnings(simSalary, simShift, simTax, overtimeMultiplier, periodWeeks);
  }, [simSalary, simShift, simTax, overtimeMultiplier, periodWeeks, simulationActive]);

  const effectiveSimResults = simulationActive ? simResults : baseResults;
  const effectiveSimSalary = simulationActive ? simSalary : salary;
  const effectiveSimShift = simulationActive ? simShift : shift;

  const renderVariance = (val: number, type: 'currency' | 'rate' | 'hours') => {
    if (Math.abs(val) < 0.01) return <span className="text-zinc-400 font-normal">—</span>;
    const isPositiveChange = val > 0;
    const sign = val > 0 ? '+' : '-';
    
    let text = '';
    if (type === 'currency') {
      text = `$${Math.abs(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    } else if (type === 'rate') {
      text = `$${Math.abs(val).toFixed(2)}/hr`;
    } else {
      text = `${Math.abs(val).toFixed(1)} hrs`;
    }
    
    // Working less hours is good (green), working more hours is bad (red).
    // For currency & rates, gaining money is good (green), losing is bad (red).
    const isGoodChange = type === 'hours' ? !isPositiveChange : isPositiveChange;
    
    return (
      <span className={`font-bold ${isGoodChange ? 'text-emerald-600' : 'text-rose-600'}`}>
        {sign}{text}
      </span>
    );
  };

  const renderTaxDeductionVariance = (val: number) => {
    if (Math.abs(val) < 0.01) return <span className="text-zinc-400 font-normal">—</span>;
    const isSaving = val < 0;
    const sign = val > 0 ? '+' : '-';
    const text = `$${Math.abs(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    
    return (
      <span className={`font-bold ${isSaving ? 'text-emerald-600' : 'text-rose-600'}`}>
        {sign}{text} {isSaving ? '(Saving)' : ''}
      </span>
    );
  };

  // Handle Region Preset Selection
  const handleRegionChange = (key: string, isSim: boolean) => {
    const selectedPreset = JSON.parse(JSON.stringify(REGION_PRESETS[key]));
    if (isSim) {
      setSimRegionKey(key);
      setSimTax(selectedPreset);
    } else {
      setRegionKey(key);
      setTax(selectedPreset);
    }
  };

  // Pre-load specific comparison scenario from prompt request
  // (Standard 8h day vs 9.5h shift - 30m break, $52,000 salary)
  const handleLoadPromptScenario = () => {
    setSalary({
      mode: 'salaried',
      hourlyRate: 25,
      annualSalary: 52000,
    });
    setShift({
      shiftIn: '07:45',
      shiftOut: '17:15',
      mealBreak: 30,
      workDaysPerWeek: 5,
      standardDailyHours: 8,
      standardWeeklyHours: 40,
    });
    setRegionKey('US-Fed');
    setTax(JSON.parse(JSON.stringify(REGION_PRESETS['US-Fed'])));
    setPeriodWeeks(13); // 3-month evaluation window

    if (simulationActive) {
      // Setup standard 8 hour day for visual side-by-side comparison
      setSimSalary({
        mode: 'salaried',
        hourlyRate: 25,
        annualSalary: 52000,
      });
      setSimShift({
        shiftIn: '09:00',
        shiftOut: '17:00',
        mealBreak: 0, // Paid or no break
        workDaysPerWeek: 5,
        standardDailyHours: 8,
        standardWeeklyHours: 40,
      });
      setSimRegionKey('US-Fed');
      setSimTax(JSON.parse(JSON.stringify(REGION_PRESETS['US-Fed'])));
    }
  };

  // Pre-load the exact requested 7:45 AM - 4:15 PM vs 7:45 AM - 5:15 PM wage erosion scenario
  const handleLoadErosionScenario = (hoursMode: boolean = true) => {
    // Baseline: 7:45 AM to 4:15 PM, 30m break, $25/hr -> 40 hrs/wk, $52,000/yr gross
    setSalary({
      mode: hoursMode ? 'hourly' : 'salaried',
      hourlyRate: 25,
      annualSalary: 52000,
    });
    setShift({
      shiftIn: '07:45',
      shiftOut: '16:15', // 4:15 PM
      mealBreak: 30,
      workDaysPerWeek: 5,
      standardDailyHours: 8,
      standardWeeklyHours: 40,
    });
    setRegionKey('US-Fed');
    setTax(JSON.parse(JSON.stringify(REGION_PRESETS['US-Fed'])));
    setPeriodWeeks(13); // 3-month default evaluation window

    // Simulated: 7:45 AM to 5:15 PM (17:15), 30m break, keeping salary constant at $52,000/yr (salaried mode)
    setSimSalary({
      mode: 'salaried',
      hourlyRate: 25,
      annualSalary: 52000,
    });
    setSimShift({
      shiftIn: '07:45',
      shiftOut: '17:15', // 5:15 PM
      mealBreak: 30,
      workDaysPerWeek: 5,
      standardDailyHours: 8,
      standardWeeklyHours: 40,
    });
    setSimRegionKey('US-Fed');
    setSimTax(JSON.parse(JSON.stringify(REGION_PRESETS['US-Fed'])));
    setSimulationActive(true);
  };

  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    let chartImage: string | null = null;
    try {
      if ((window as any).__getChartImage) {
        chartImage = await (window as any).__getChartImage();
      }
    } catch (e) {
      console.error("Failed to retrieve chart image for PDF:", e);
    }

    try {
      const title = 'Compensation & Shift Analysis Report';
      exportCalculationToPDF(
        title,
        salary,
        shift,
        tax,
        baseResults,
        simulationActive
          ? {
              name: 'Simulation Scenario',
              salary: simSalary,
              shift: simShift,
              tax: simTax,
              results: simResults,
            }
          : undefined,
        chartImage
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const renderRightSidebarContents = () => {
    return (
      <div className="space-y-4">
        {/* Base Configuration Card */}
        <div className="premium-card rounded-2xl p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-zinc-100 dark:bg-zinc-100 rounded-lg text-zinc-700 dark:text-zinc-800">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-zinc-900 dark:text-zinc-900 text-sm">
                  Baseline Scenario Setup
                </h2>
                <p className="text-xs text-zinc-500">Configure core contract salary and timings</p>
              </div>
            </div>
          </div>

          {/* Salary details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-zinc-100 dark:bg-zinc-100 p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-300">
              <button
                onClick={() => setSalary({ ...salary, mode: 'salaried' })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  salary.mode === 'salaried'
                    ? 'bg-white dark:bg-white text-amber-550 dark:text-amber-700 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Salaried (Fixed)
              </button>
              <button
                onClick={() => setSalary({ ...salary, mode: 'hourly' })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  salary.mode === 'hourly'
                    ? 'bg-white dark:bg-white text-amber-550 dark:text-amber-700 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Hourly Wage Rate
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-700 mb-1">
                  Annual Gross Salary
                </label>
                <div className="relative rounded-lg shadow-2xs">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-zinc-400 text-[11px] font-medium">$</span>
                  <input
                    type="number"
                    value={salary.annualSalary || ''}
                    onChange={(e) => updateBaseSalary('annual', Number(e.target.value))}
                    className="premium-input w-full text-xs pl-6 pr-2 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 focus:outline-none"
                    placeholder="41600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-700 mb-1">
                  Hourly Salary Rate
                </label>
                <div className="relative rounded-lg shadow-2xs">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-zinc-400 text-[11px] font-medium">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={salary.hourlyRate || ''}
                    onChange={(e) => updateBaseSalary('hourly', Number(e.target.value))}
                    className="premium-input w-full text-xs pl-6 pr-2 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 focus:outline-none"
                    placeholder="20.00"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Shift timing settings */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-200 pb-1">Shift Timings</h4>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  Shift In ({formatTimeTo12h(shift.shiftIn)})
                </label>
                <input
                  type="time"
                  value={shift.shiftIn}
                  onChange={(e) => setShift({ ...shift, shiftIn: e.target.value })}
                  className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  Shift Out ({formatTimeTo12h(shift.shiftOut)})
                </label>
                <input
                  type="time"
                  value={shift.shiftOut}
                  onChange={(e) => setShift({ ...shift, shiftOut: e.target.value })}
                  className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  Meal Break (unpaid)
                </label>
                <div className="relative rounded-none">
                  <input
                    type="number"
                    value={shift.mealBreak}
                    onChange={(e) => setShift({ ...shift, mealBreak: Number(e.target.value) })}
                    className="premium-input w-full text-xs pr-12 pl-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 focus:outline-none"
                    placeholder="30"
                  />
                  <span className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[10px] text-zinc-400 font-medium">mins</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  Workdays / Week
                </label>
                <input
                  type="number"
                  max="7"
                  min="1"
                  value={shift.workDaysPerWeek}
                  onChange={(e) => setShift({ ...shift, workDaysPerWeek: Number(e.target.value) })}
                  className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  Contract Standard Hours/Wk
                </label>
                <input
                  type="number"
                  value={shift.standardWeeklyHours}
                  onChange={(e) => setShift({ ...shift, standardWeeklyHours: Number(e.target.value) })}
                  className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1">
                  OT Calculation Window
                </label>
                <select
                  value={periodWeeks}
                  onChange={(e) => setPeriodWeeks(Number(e.target.value))}
                  className="premium-input w-full text-xs px-2 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-none text-zinc-800 dark:text-zinc-800 cursor-pointer focus:outline-none"
                >
                  <option value="4">1 Month (4 weeks)</option>
                  <option value="13">3 Months (13 weeks)</option>
                  <option value="26">6 Months (26 weeks)</option>
                  <option value="52">1 Year (52 weeks)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Region and Standard Tax brackets settings */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-200 pb-1">Taxation Jurisdictions</h4>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-700 mb-1.5">
                Select Jurisdiction Preset
              </label>
              <select
                value={regionKey}
                onChange={(e) => handleRegionChange(e.target.value, false)}
                className="premium-input w-full text-xs px-3 py-2 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 cursor-pointer focus:outline-none"
              >
                <option value="US-Fed">United States (Federal Standard)</option>
                <option value="UK">United Kingdom (PAYE Standard)</option>
                <option value="Canada">Canada (Federal Base)</option>
                <option value="Custom">Customizable Settings</option>
              </select>
            </div>
          </div>
        </div>

        {/* Simulated Scenario Setup (Shows ONLY in simulation mode) */}
        <AnimatePresence>
          {simulationActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-amber-950/5 dark:bg-slate-100 border-2 border-dashed border-amber-500/25 rounded-2xl p-5 space-y-6 overflow-hidden shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-amber-500 rounded-lg text-zinc-950">
                    <ArrowRightLeft className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display font-semibold text-zinc-950 dark:text-amber-900 text-sm">
                      Simulation Scenario Parameters
                    </h2>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-600">Tweak variable metrics for comparison</p>
                  </div>
                </div>
              </div>

              {/* Sim Salary details */}
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-zinc-550/10 p-1 rounded-xl border border-zinc-200 dark:border-zinc-300">
                  <button
                    onClick={() => setSimSalary({ ...simSalary, mode: 'salaried' })}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                      simSalary.mode === 'salaried'
                        ? 'bg-white dark:bg-slate-50 text-amber-550 dark:text-amber-600 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    Salaried
                  </button>
                  <button
                    onClick={() => setSimSalary({ ...simSalary, mode: 'hourly' })}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                      simSalary.mode === 'hourly'
                        ? 'bg-white dark:bg-slate-50 text-amber-550 dark:text-amber-600 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    Hourly Wage
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-700 mb-1">
                      Sim Annual Salary
                    </label>
                    <div className="relative rounded-lg">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-zinc-400 text-xs">$</span>
                      <input
                        type="number"
                        value={simSalary.annualSalary || ''}
                        onChange={(e) => updateSimSalary('annual', Number(e.target.value))}
                        className="premium-input w-full text-xs pl-6 pr-2 py-1.5 bg-white dark:bg-slate-50/60 border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-700 mb-1">
                      Sim Hourly Wage
                    </label>
                    <div className="relative rounded-lg">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-zinc-400 text-xs">$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={simSalary.hourlyRate || ''}
                        onChange={(e) => updateSimSalary('hourly', Number(e.target.value))}
                        className="premium-input w-full text-xs pl-6 pr-2 py-1.5 bg-white dark:bg-slate-50/60 border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sim Shift details */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-550 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-200 pb-1">Simulated Shift Timings</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-zinc-600 dark:text-zinc-700 mb-1">Shift In (Start)</label>
                    <input
                      type="time"
                      value={simShift.shiftIn}
                      onChange={(e) => setSimShift({ ...simShift, shiftIn: e.target.value })}
                      className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-600 dark:text-zinc-700 mb-1">Shift Out (End)</label>
                    <input
                      type="time"
                      value={simShift.shiftOut}
                      onChange={(e) => setSimShift({ ...simShift, shiftOut: e.target.value })}
                      className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-zinc-600 dark:text-zinc-700 mb-1">Meal Break (mins)</label>
                    <input
                      type="number"
                      value={simShift.mealBreak}
                      onChange={(e) => setSimShift({ ...simShift, mealBreak: Number(e.target.value) })}
                      className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-600 dark:text-zinc-700 mb-1">Workdays/Wk</label>
                    <input
                      type="number"
                      max="7"
                      min="1"
                      value={simShift.workDaysPerWeek}
                      onChange={(e) => setSimShift({ ...simShift, workDaysPerWeek: Number(e.target.value) })}
                      className="premium-input w-full text-xs px-2.5 py-1.5 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-800 mb-1.5">
                    Simulated Jurisdiction
                  </label>
                  <select
                    value={simRegionKey}
                    onChange={(e) => handleRegionChange(e.target.value, true)}
                    className="premium-input w-full text-xs px-3 py-2 bg-white dark:bg-white border border-zinc-200 dark:border-zinc-300 rounded-lg text-zinc-800 dark:text-zinc-800 cursor-pointer focus:outline-none"
                  >
                    <option value="US-Fed">United States (Federal Standard)</option>
                    <option value="UK">United Kingdom (PAYE Standard)</option>
                    <option value="Canada">Canada (Federal Base)</option>
                    <option value="Custom">Customizable Settings</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Visual percentages for charts
  const baseTaxesPercent = baseResults.grossAnnual > 0 ? (baseResults.totalTaxAnnual / baseResults.grossAnnual) * 100 : 0;
  const baseDeductionsPercent = baseResults.grossAnnual > 0 ? (baseResults.totalDeductionsAnnual / baseResults.grossAnnual) * 100 : 0;
  const baseNetPercent = 100 - baseTaxesPercent - baseDeductionsPercent;

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-slate-200 font-sans text-zinc-800 dark:text-zinc-800 transition-colors duration-300 relative overflow-x-hidden">
      {/* Premium ambient decorative glowing blurs */}
      <div className="absolute top-20 left-10 ambient-glow hidden dark:block opacity-40" />
      <div className="absolute top-[400px] right-10 ambient-glow hidden dark:block opacity-40" style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.05) 0%, rgba(99, 102, 241, 0.03) 50%, rgba(0,0,0,0) 100%)' }} />
      <div className="absolute bottom-20 left-[20%] ambient-glow hidden dark:block opacity-40" style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.04) 0%, rgba(220, 38, 38, 0.02) 60%, rgba(0,0,0,0) 100%)' }} />

      {/* --- LEFT SIDEBAR (Navigation Menu Drawer) --- */}
      <AnimatePresence>
        {isLeftSidebarOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsLeftSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs cursor-pointer"
            />
            {/* Sidebar Slide-out Panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed top-0 left-0 bottom-0 w-72 sm:w-80 bg-white dark:bg-slate-50 shadow-2xl z-50 flex flex-col border-r border-zinc-200/80 dark:border-zinc-300/80 overflow-hidden"
            >
              {/* Header inside Left Sidebar */}
              <div className="p-5 border-b border-zinc-150 bg-zinc-50/50 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-amber-500 rounded-lg text-zinc-950 shadow-sm shadow-amber-500/10">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-sm text-zinc-900">
                      Navigation Menu
                    </h2>
                    <p className="text-[10px] text-zinc-500">Calculator directory & logs</p>
                  </div>
                </div>
                {/* Close Button */}
                <button
                  onClick={() => setIsLeftSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-all cursor-pointer text-xs font-bold font-mono"
                >
                  ✕
                </button>
              </div>

              {/* Navigation Items (Modular for Future Extension) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block px-2.5">Core App Modules</span>
                  <button
                    onClick={() => setIsLeftSidebarOpen(false)}
                    className="w-full flex items-center space-x-3 px-3 py-2.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-semibold text-left transition-all"
                  >
                    <Layers className="w-4 h-4 text-amber-600" />
                    <span>Wage Erosion Dashboard</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsLeftSidebarOpen(false);
                      setIsSettingsOpen(true);
                    }}
                    className="w-full flex items-center space-x-3 px-3 py-2.5 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 rounded-xl text-xs font-medium text-left transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Global Default Setup</span>
                  </button>
                </div>

                {/* Templates Quick Load */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block px-2.5">Saved Scenarios</span>
                  {savedTemplates.length === 0 ? (
                    <div className="border border-dashed border-zinc-200 rounded-xl p-4 text-center">
                      <p className="text-[11px] text-zinc-400 font-medium">No templates saved yet.</p>
                      <p className="text-[9px] text-zinc-400 mt-0.5">Use the template form inside the right configuration panel.</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {savedTemplates.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => {
                            handleLoadTemplate(t);
                            setIsLeftSidebarOpen(false);
                          }}
                          className="flex items-center justify-between p-2.5 hover:bg-zinc-50 border border-transparent hover:border-zinc-200 rounded-xl transition-all cursor-pointer text-left"
                        >
                          <div className="flex items-center space-x-2.5 overflow-hidden">
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <div className="overflow-hidden">
                              <p className="text-xs font-medium text-zinc-800 truncate">{t.name}</p>
                              <p className="text-[9px] text-zinc-400">{t.createdAt}</p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => handleDeleteTemplate(t.id, e)}
                            className="p-1 text-zinc-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 shrink-0 transition-all"
                            title="Delete template"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Helpful quick guide / info links */}
                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200/50 space-y-2">
                  <h4 className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-amber-500" />
                    Audit Guide
                  </h4>
                  <p className="text-[10px] text-zinc-500 leading-relaxed">
                    Wage erosion occurs when fixed-salary employees work more than their standard contract hours, resulting in a decline in their actual effective hourly rate. This tool audits your unpaid overtime to visualize this deficit.
                  </p>
                </div>
              </div>

              {/* Sidebar Footer */}
              <div className="p-4 border-t border-zinc-150 bg-zinc-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-400 font-medium">Version 2.4.0</span>
                  <span className="text-[10px] font-mono text-zinc-400">Stable Build</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- Top Navigation Header --- */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-100/85 backdrop-blur-md border-b border-zinc-200/60 dark:border-zinc-300/60 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3 overflow-hidden">
            {/* Orange clock icon styled as a button */}
            <button
              onClick={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
              className="p-2.5 bg-gradient-to-tr from-amber-600 to-amber-500 rounded-none text-zinc-950 shadow-md shadow-amber-500/15 hover:brightness-115 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0"
              title="Toggle Left Navigation Drawer"
            >
              <Clock className="w-5 h-5 animate-pulse-ring" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-zinc-900 dark:text-zinc-900 text-sm sm:text-base leading-none truncate">
                Compensation & Shift Calculator
              </h1>
              <p className="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-600 mt-1 truncate hidden md:block">
                Deep wage analysis, unpaid labor audit, and progressive tax scenario tracking
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Settings Config Gear Button */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center justify-center p-2 rounded-none bg-white dark:bg-slate-50 border border-zinc-200 dark:border-zinc-300 text-zinc-600 dark:text-zinc-700 hover:text-zinc-950 cursor-pointer transition-all shadow-2xs hover:bg-zinc-50 hover:scale-105 active:scale-95"
              title="Configure Global Default Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            {/* Sidebar Toggle Button */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`flex items-center justify-center p-2 rounded-none border cursor-pointer transition-all shadow-2xs hover:bg-zinc-50 hover:scale-105 active:scale-95 ${
                isSidebarOpen
                  ? 'bg-amber-50 border-amber-300/50 text-amber-700'
                  : 'bg-white dark:bg-slate-50 border-zinc-200 dark:border-zinc-300 text-zinc-600 dark:text-zinc-700 hover:text-zinc-950'
              }`}
              title="Toggle Right Inputs Sidebar"
            >
              <Layers className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* --- Main Workspace Layout --- */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4">
        
        {/* --- Workspace Layout --- */}
        <div className="flex flex-col lg:flex-row gap-4">
          
          {/* --- MAIN CONTENT AREA --- */}
          <div className="flex-1 space-y-4">
            
            {/* --- Top Analytics Summary Bar --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
              <div className="premium-card rounded-xl p-3 flex items-center justify-between transition-all duration-300 hover:scale-[1.01]">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Gross</span>
                  <h3 className="text-lg font-bold font-display text-zinc-900 dark:text-zinc-900">${baseResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</h3>
                </div>
                <div className="p-2 bg-zinc-50 dark:bg-zinc-50 rounded-lg text-zinc-500 border border-zinc-200">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>

              <div className="premium-card rounded-xl p-3 flex items-center justify-between transition-all duration-300 hover:scale-[1.01]">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Net</span>
                  <h3 className="text-lg font-bold font-display text-emerald-700 dark:text-emerald-700">${baseResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</h3>
                </div>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-50 rounded-lg text-emerald-600 dark:text-emerald-700 border border-emerald-500/20">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>

              <div className="premium-card rounded-xl p-3 flex items-center justify-between transition-all duration-300 hover:scale-[1.01]">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Hours</span>
                  <h3 className="text-lg font-bold font-display text-amber-600 dark:text-amber-600">{baseResults.paidDailyHours.toFixed(1)}h/d</h3>
                </div>
                <div className="p-2 bg-amber-50 dark:bg-amber-50 rounded-lg text-amber-600 dark:text-amber-600 border border-amber-500/20">
                  <Clock className="w-4 h-4" />
                </div>
              </div>

              <div className="premium-card rounded-xl p-3 flex items-center justify-between transition-all duration-300 hover:scale-[1.01]">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Eff. Rate</span>
                  <h3 className={`text-lg font-bold font-display ${baseResults.hourlyValueDrop > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    ${baseResults.effectiveHourlyRate.toFixed(1)}/hr
                  </h3>
                </div>
                <div className={`p-2 rounded-lg border ${baseResults.hourlyValueDrop > 0 ? 'bg-rose-50 text-rose-600 border-rose-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-500/20'}`}>
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Wage Erosion & Unpaid Labor Analyzer Panel */}
            <WageErosionAnalyzer
              salary={salary}
              shift={shift}
              baseResults={baseResults}
              simulationActive={simulationActive}
              simSalary={simSalary}
              simShift={simShift}
              simResults={simResults}
              periodWeeks={periodWeeks}
              onApplyScenario={handleLoadErosionScenario}
              onToggleSimulation={handleToggleSimulation}
              colors={chartColors}
              isSidebarOpen={isSidebarOpen}
              onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            />
          </div>

          {/* --- RIGHT SIDEBAR: Inputs & Controls --- */}
          {!isMobile && isSidebarOpen && (
            <aside className="w-80 flex-shrink-0 space-y-4">
              {renderRightSidebarContents()}
            </aside>
          )}
        </div>

        {/* --- MOBILE RIGHT SIDEBAR (Drawer overlay) --- */}
        <AnimatePresence>
          {isMobile && isSidebarOpen && (
            <>
              {/* Backdrop Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs cursor-pointer lg:hidden"
              />
              {/* Drawer slideout panel from right */}
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="fixed top-0 right-0 bottom-0 w-[85vw] sm:w-[380px] bg-white dark:bg-slate-50 shadow-2xl z-50 flex flex-col border-l border-zinc-200/80 lg:hidden overflow-hidden"
              >
                {/* Header inside Mobile Sidebar */}
                <div className="p-4 border-b border-zinc-150 flex items-center justify-between bg-zinc-50/50">
                  <span className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-display">Configure Scenario</span>
                  <button
                    onClick={() => setIsSidebarOpen(false)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 text-xs font-bold rounded-none transition-all cursor-pointer"
                  >
                    Close & View
                  </button>
                </div>
                
                {/* Scrollable contents */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {renderRightSidebarContents()}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
            
            {/* Quick action: PDF Export Banner */}
            <div className="bg-gradient-to-r from-zinc-50 via-slate-50 to-zinc-100 border border-zinc-200 text-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm relative overflow-hidden">
              <div className="space-y-1">
                <h3 className="font-display font-semibold text-sm flex items-center gap-1.5 text-zinc-900">
                  <Download className="w-4 h-4 text-amber-600" /> Export Verification Records
                </h3>
                <p className="text-xs text-zinc-600">
                  Generate a client-side PDF document of your calculations to support compensation claims.
                </p>
              </div>
              <button
                onClick={handleExportPDF}
                disabled={isGeneratingPDF}
                className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-400 disabled:opacity-75 text-zinc-950 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.98] shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> {isGeneratingPDF ? 'Generating PDF...' : 'Export PDF Report'}
              </button>
            </div>

            {/* Uncompensated labor card for prompt example */}
            {salary.mode === 'salaried' && baseResults.extraWeeklyHours > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-rose-50/60 to-red-50/30 border border-rose-200/60 rounded-2xl p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-red-100 text-red-700 rounded-lg">
                      <TrendingDown className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-red-950 dark:text-red-950 text-sm">
                        Uncompensated Extra Labor Audit
                      </h3>
                      <p className="text-xs text-red-700/80 dark:text-red-700/80">
                        Working fixed-salary hours above contract defaults drops earning power
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-red-100 text-red-800 px-2.5 py-1 rounded-full font-bold">
                    Deficit Warning
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="bg-white border border-red-100/80 p-2.5 rounded-xl text-center">
                    <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">Hourly Drop</div>
                    <div className="text-base font-bold text-red-600 dark:text-red-600 mt-0.5">
                      -${baseResults.hourlyValueDrop.toFixed(2)}
                    </div>
                    <div className="text-[8px] text-zinc-400">From ${baseResults.hourlyRate.toFixed(2)}</div>
                  </div>

                  <div className="bg-white border border-red-100/80 p-2.5 rounded-xl text-center">
                    <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">Extra Unpaid Hrs</div>
                    <div className="text-base font-bold text-zinc-800 dark:text-zinc-850 mt-0.5">
                      {baseResults.totalExtraHoursOverPeriod.toFixed(1)}h
                    </div>
                    <div className="text-[8px] text-zinc-400">Over {periodWeeks} weeks</div>
                  </div>

                  <div className="bg-white border border-red-100/80 p-2.5 rounded-xl text-center">
                    <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">Straight Loss</div>
                    <div className="text-base font-bold text-red-600 dark:text-red-600 mt-0.5">
                      ${baseResults.straightTimeLoss.toLocaleString(undefined, {maximumFractionDigits: 0})}
                    </div>
                    <div className="text-[8px] text-zinc-400">At base rate value</div>
                  </div>

                  <div className="bg-white border border-red-100/80 p-2.5 rounded-xl text-center">
                    <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">Overtime (1.5x) Loss</div>
                    <div className="text-base font-bold text-red-600 dark:text-red-600 mt-0.5">
                      ${baseResults.overtimeValueLoss.toLocaleString(undefined, {maximumFractionDigits: 0})}
                    </div>
                    <div className="text-[8px] text-zinc-400">Missing value addition</div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* --- Side-by-Side Scenario Impact Dashboard --- */}
            {simulationActive && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-zinc-200 text-zinc-800 rounded-2xl p-6 shadow-sm space-y-6 relative overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-200 pb-4">
                  <div>
                    <h3 className="font-display font-semibold text-zinc-900 text-sm flex items-center gap-1.5">
                      <ArrowRightLeft className="w-4 h-4 text-amber-600" /> Scenario Impact Dashboard
                    </h3>
                    <p className="text-xs text-zinc-500">Side-by-side comparisons of baseline vs simulated model</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportPDF}
                      disabled={isGeneratingPDF}
                      className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-400 disabled:opacity-75 text-zinc-950 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                      title="Export simulation scenario comparison PDF report"
                    >
                      <Download className="w-3.5 h-3.5" /> {isGeneratingPDF ? 'Generating...' : 'Export Simulation Report'}
                    </button>
                    <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full font-bold">Simulation active</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Visual Chart Bars */}
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Earnings & Deductions Comparison</h4>
                    
                    {/* Gross Annual Metric */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-600">Gross Annual</span>
                        <div className="space-x-2">
                          <span className="text-zinc-500">Base: ${baseResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                          <span className="font-semibold text-amber-600">Sim: ${simResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex">
                        <div className="h-full bg-zinc-400 transition-all duration-500" style={{ width: `${Math.min(100, (baseResults.grossAnnual / Math.max(1, baseResults.grossAnnual, simResults.grossAnnual)) * 100)}%` }} />
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex mt-1">
                        <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${Math.min(100, (simResults.grossAnnual / Math.max(1, baseResults.grossAnnual, simResults.grossAnnual)) * 100)}%` }} />
                      </div>
                    </div>

                    {/* Taxes & Deductions Metric */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-600">Taxes & Deductions (Annual)</span>
                        <div className="space-x-2">
                          <span className="text-zinc-550">Base: ${(baseResults.totalTaxAnnual + baseResults.totalDeductionsAnnual).toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                          <span className="font-semibold text-rose-600">Sim: ${(simResults.totalTaxAnnual + simResults.totalDeductionsAnnual).toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex">
                        <div className="h-full bg-zinc-400 transition-all duration-500" style={{ width: `${Math.min(100, ((baseResults.totalTaxAnnual + baseResults.totalDeductionsAnnual) / Math.max(1, (baseResults.totalTaxAnnual + baseResults.totalDeductionsAnnual), (simResults.totalTaxAnnual + simResults.totalDeductionsAnnual))) * 100)}%` }} />
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex mt-1">
                        <div className="h-full bg-rose-500 transition-all duration-500" style={{ width: `${Math.min(100, ((simResults.totalTaxAnnual + simResults.totalDeductionsAnnual) / Math.max(1, (baseResults.totalTaxAnnual + baseResults.totalDeductionsAnnual), (simResults.totalTaxAnnual + simResults.totalDeductionsAnnual))) * 100)}%` }} />
                      </div>
                    </div>

                    {/* Net Take-Home Metric */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-600">Net Take-Home (Annual)</span>
                        <div className="space-x-2">
                          <span className="text-zinc-550">Base: ${baseResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                          <span className="font-semibold text-emerald-600">Sim: ${simResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex">
                        <div className="h-full bg-zinc-400 transition-all duration-500" style={{ width: `${Math.min(100, (baseResults.netAnnual / Math.max(1, baseResults.netAnnual, simResults.netAnnual)) * 100)}%` }} />
                      </div>
                      <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden flex mt-1">
                        <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${Math.min(100, (simResults.netAnnual / Math.max(1, baseResults.netAnnual, simResults.netAnnual)) * 100)}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Variance Dashboard Cards */}
                  <div className="flex flex-col justify-between gap-4">
                    <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200 flex flex-col justify-center shadow-3xs">
                      <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Projected Take-Home Variance</span>
                      <div className={`text-2xl font-bold mt-1.5 flex items-baseline gap-1 ${simResults.netAnnual - baseResults.netAnnual >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        <span>{simResults.netAnnual - baseResults.netAnnual >= 0 ? '+' : ''}
                        ${(simResults.netAnnual - baseResults.netAnnual).toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                        <span className="text-xs font-normal text-zinc-500">/year</span>
                      </div>
                      <p className="text-[11px] text-zinc-550 mt-2 leading-relaxed">
                        {simResults.netAnnual - baseResults.netAnnual >= 0 
                          ? 'The simulated scenario increases your annual take-home earnings. This is primarily driven by optimized shift timings, reduced unpaid meal break intervals, or a higher base rate.' 
                          : 'The simulated scenario represents an annual take-home loss. Check if you have increased tax deductions, added pre-tax liabilities, or reduced shift hours.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 text-center">
                        <span className="text-[9px] text-zinc-400 uppercase font-bold block">Effective Rate Change</span>
                        <span className={`text-base font-bold mt-1 block ${simResults.effectiveHourlyRate - baseResults.effectiveHourlyRate >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {simResults.effectiveHourlyRate - baseResults.effectiveHourlyRate >= 0 ? '+' : ''}
                          ${(simResults.effectiveHourlyRate - baseResults.effectiveHourlyRate).toFixed(2)}/hr
                        </span>
                      </div>
                      <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 text-center">
                        <span className="text-[9px] text-zinc-400 uppercase font-bold block">Weekly Paid Hours Change</span>
                        <span className={`text-base font-bold mt-1 block ${simResults.paidWeeklyHours - baseResults.paidWeeklyHours >= 0 ? 'text-amber-600' : 'text-zinc-600'}`}>
                          {simResults.paidWeeklyHours - baseResults.paidWeeklyHours >= 0 ? '+' : ''}
                          {(simResults.paidWeeklyHours - baseResults.paidWeeklyHours).toFixed(1)}h/wk
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* --- Scenario Comparison Matrix Table --- */}
            <div className="premium-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 dark:border-zinc-200 pb-2.5 gap-2">
                <div>
                  <h3 className="font-display font-semibold text-zinc-900 text-sm flex items-center gap-1.5">
                    <ArrowRightLeft className="w-4 h-4 text-amber-600" /> Scenario Comparison Matrix
                  </h3>
                  <p className="text-xs text-zinc-550">Direct side-by-side metrics and financial impact analysis</p>
                </div>
                {!simulationActive && (
                  <button
                    onClick={handleToggleSimulation}
                    className="self-start sm:self-auto text-[11px] bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/50 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-all shadow-3xs"
                  >
                    + Compare Second Scenario
                  </button>
                )}
              </div>

              {!simulationActive && (
                <div className="bg-amber-50/50 border border-amber-200/40 rounded-xl p-3 text-xs text-amber-900">
                  <span className="font-semibold text-amber-800">💡 Quick Tip:</span> Enable the <strong>Scenario Builder</strong> (top bar or button above) to model adjustments (like different tax jurisdictions, custom work days, or wage rates) and visualize the variances in real-time.
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-200 text-zinc-400 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5">Key Metric</th>
                      <th className="py-2.5">Baseline Scenario</th>
                      <th className="py-2.5">
                        Simulated Scenario 
                        {!simulationActive && <span className="text-[9px] text-zinc-400 font-normal ml-1 lowercase italic">(inactive)</span>}
                      </th>
                      <th className="py-2.5 text-right font-semibold">Variance / Net Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50 dark:divide-zinc-50 text-zinc-700 dark:text-zinc-800 font-medium">
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Pay Structure</td>
                      <td className="py-3">{salary.mode === 'hourly' ? 'Hourly Wage' : 'Salaried (Fixed)'}</td>
                      <td className="py-3">{effectiveSimSalary.mode === 'hourly' ? 'Hourly Wage' : 'Salaried (Fixed)'}</td>
                      <td className="py-3 text-right">
                        {salary.mode === effectiveSimSalary.mode ? (
                          <span className="text-zinc-400 font-normal">—</span>
                        ) : (
                          <span className="text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded text-[10px]">Structure Changed</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Contract Rate</td>
                      <td className="py-3">
                        {salary.mode === 'hourly' ? `$${salary.hourlyRate.toFixed(2)}/hr` : `$${salary.annualSalary.toLocaleString()}/yr`}
                      </td>
                      <td className="py-3">
                        {effectiveSimSalary.mode === 'hourly' ? `$${effectiveSimSalary.hourlyRate.toFixed(2)}/hr` : `$${effectiveSimSalary.annualSalary.toLocaleString()}/yr`}
                      </td>
                      <td className="py-3 text-right font-bold">
                        {salary.mode === effectiveSimSalary.mode ? (
                          salary.mode === 'hourly' ? (
                            renderVariance(effectiveSimSalary.hourlyRate - salary.hourlyRate, 'rate')
                          ) : (
                            renderVariance(effectiveSimSalary.annualSalary - salary.annualSalary, 'currency')
                          )
                        ) : (
                          <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-[10px]">Conversion</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Daily Paid Hours</td>
                      <td className="py-3">{baseResults.paidDailyHours.toFixed(2)} hrs/day</td>
                      <td className="py-3">{effectiveSimResults.paidDailyHours.toFixed(2)} hrs/day</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.paidDailyHours - baseResults.paidDailyHours, 'hours')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Weekly Paid Hours</td>
                      <td className="py-3">{baseResults.paidWeeklyHours.toFixed(1)} hrs/wk</td>
                      <td className="py-3">{effectiveSimResults.paidWeeklyHours.toFixed(1)} hrs/wk</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.paidWeeklyHours - baseResults.paidWeeklyHours, 'hours')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Bi-Weekly Paid Hours</td>
                      <td className="py-3">{(baseResults.paidWeeklyHours * 2).toFixed(1)} hrs/bi-wk</td>
                      <td className="py-3">{(effectiveSimResults.paidWeeklyHours * 2).toFixed(1)} hrs/bi-wk</td>
                      <td className="py-3 text-right">
                        {renderVariance((effectiveSimResults.paidWeeklyHours - baseResults.paidWeeklyHours) * 2, 'hours')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Monthly Paid Hours</td>
                      <td className="py-3">{(baseResults.paidWeeklyHours * 52 / 12).toFixed(1)} hrs/mo</td>
                      <td className="py-3">{(effectiveSimResults.paidWeeklyHours * 52 / 12).toFixed(1)} hrs/mo</td>
                      <td className="py-3 text-right">
                        {renderVariance((effectiveSimResults.paidWeeklyHours - baseResults.paidWeeklyHours) * 52 / 12, 'hours')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Yearly Paid Hours</td>
                      <td className="py-3">{(baseResults.paidWeeklyHours * 52).toFixed(0)} hrs/yr</td>
                      <td className="py-3">{(effectiveSimResults.paidWeeklyHours * 52).toFixed(0)} hrs/yr</td>
                      <td className="py-3 text-right">
                        {renderVariance((effectiveSimResults.paidWeeklyHours - baseResults.paidWeeklyHours) * 52, 'hours')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Effective Hourly Rate</td>
                      <td className="py-3" title="Gross income divided by actual worked hours">${baseResults.effectiveHourlyRate.toFixed(2)}/hr</td>
                      <td className="py-3" title="Gross income divided by actual worked hours">${effectiveSimResults.effectiveHourlyRate.toFixed(2)}/hr</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.effectiveHourlyRate - baseResults.effectiveHourlyRate, 'rate')}
                      </td>
                    </tr>
                    <tr className="border-t border-zinc-100">
                      <td className="py-3 font-semibold text-zinc-900">Annual Gross Earnings</td>
                      <td className="py-3 font-semibold">${baseResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 font-semibold">${effectiveSimResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.grossAnnual - baseResults.grossAnnual, 'currency')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Annual Taxes Paid</td>
                      <td className="py-3 text-rose-600">-${baseResults.totalTaxAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-rose-600">-${effectiveSimResults.totalTaxAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right">
                        {renderTaxDeductionVariance(effectiveSimResults.totalTaxAnnual - baseResults.totalTaxAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Annual Deductions</td>
                      <td className="py-3 text-rose-600">-${baseResults.totalDeductionsAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-rose-600">-${effectiveSimResults.totalDeductionsAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right">
                        {renderTaxDeductionVariance(effectiveSimResults.totalDeductionsAnnual - baseResults.totalDeductionsAnnual)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-zinc-200">
                      <td className="py-3.5 font-bold text-zinc-950 text-[13px]">Annual Net Take-Home</td>
                      <td className="py-3.5 font-bold text-zinc-900 text-[13px]">${baseResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3.5 font-bold text-zinc-900 text-[13px]">${effectiveSimResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3.5 text-right font-extrabold text-[13px]">
                        {renderVariance(effectiveSimResults.netAnnual - baseResults.netAnnual, 'currency')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Monthly Net Take-Home</td>
                      <td className="py-3">${baseResults.netMonthly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3">${effectiveSimResults.netMonthly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.netMonthly - baseResults.netMonthly, 'currency')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900">Weekly Net Take-Home</td>
                      <td className="py-3">${baseResults.netWeekly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3">${effectiveSimResults.netWeekly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right">
                        {renderVariance(effectiveSimResults.netWeekly - baseResults.netWeekly, 'currency')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* --- Take-Home Earnings Detailed Table --- */}
            <div className="premium-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-200 pb-2.5">
                <div>
                  <h3 className="font-display font-semibold text-zinc-900 dark:text-zinc-900 text-sm">Detailed Compensation Report</h3>
                  <p className="text-xs text-zinc-550">Structured breakdown of gross, tax liabilities, and net income</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-200 text-zinc-400 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5">Period</th>
                      <th className="py-2.5">Gross Pay</th>
                      <th className="py-2.5">Progressive Tax</th>
                      <th className="py-2.5">Insurances / Deducts</th>
                      <th className="py-2.5 text-right">Net Take-Home</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50 dark:divide-zinc-50 text-zinc-700 dark:text-zinc-800 font-medium">
                    {/* Annual */}
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900 dark:text-zinc-900">Annual</td>
                      <td className="py-3">${baseResults.grossAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${baseResults.totalTaxAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${baseResults.totalDeductionsAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right font-bold text-emerald-600 dark:text-emerald-700 text-sm">${baseResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                    </tr>
                    {/* Monthly */}
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900 dark:text-zinc-900">Monthly</td>
                      <td className="py-3">${baseResults.grossMonthly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalTaxAnnual / 12).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalDeductionsAnnual / 12).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right font-semibold text-zinc-900 dark:text-zinc-900">${baseResults.netMonthly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                    </tr>
                    {/* Weekly */}
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900 dark:text-zinc-900">Weekly</td>
                      <td className="py-3">${baseResults.grossWeekly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalTaxAnnual / 52).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalDeductionsAnnual / 52).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right font-semibold text-zinc-900 dark:text-zinc-900">${baseResults.netWeekly.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                    </tr>
                    {/* Daily */}
                    <tr>
                      <td className="py-3 font-semibold text-zinc-900 dark:text-zinc-900">Daily</td>
                      <td className="py-3">${baseResults.grossDaily.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalTaxAnnual / 52 / shift.workDaysPerWeek).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-red-600">-${(baseResults.totalDeductionsAnnual / 52 / shift.workDaysPerWeek).toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                      <td className="py-3 text-right font-semibold text-zinc-900 dark:text-zinc-900">${baseResults.netDaily.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Income Allocation Visual Distribution chart (Custom clean visual SVG chart) */}
            <div className="premium-card rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="font-display font-semibold text-zinc-900 dark:text-zinc-900 text-sm">Income Distribution Allocations</h3>
                <p className="text-xs text-zinc-550">Visual mapping of tax liabilities and standard flat deductions</p>
              </div>

              {/* Stacked Percentage bar */}
              <div className="space-y-1.5 pt-1">
                <div className="w-full h-8 rounded-xl overflow-hidden flex shadow-2xs border border-zinc-200">
                  {baseNetPercent > 0 && (
                    <div 
                      className="bg-emerald-500 transition-all duration-500 flex items-center justify-center text-[10px] text-white font-bold"
                      style={{ width: `${baseNetPercent}%` }}
                      title={`Net Income: ${baseNetPercent.toFixed(1)}%`}
                    >
                      {baseNetPercent > 15 ? `${baseNetPercent.toFixed(1)}% Net` : ''}
                    </div>
                  )}
                  {baseTaxesPercent > 0 && (
                    <div 
                      className="bg-rose-500 transition-all duration-500 flex items-center justify-center text-[10px] text-white font-bold"
                      style={{ width: `${baseTaxesPercent}%` }}
                      title={`Tax Liabilities: ${baseTaxesPercent.toFixed(1)}%`}
                    >
                      {baseTaxesPercent > 15 ? `${baseTaxesPercent.toFixed(1)}% Taxes` : ''}
                    </div>
                  )}
                  {baseDeductionsPercent > 0 && (
                    <div 
                      className="bg-amber-500 transition-all duration-500 flex items-center justify-center text-[10px] text-zinc-950 font-bold"
                      style={{ width: `${baseDeductionsPercent}%` }}
                      title={`Standard Deductions: ${baseDeductionsPercent.toFixed(1)}%`}
                    >
                      {baseDeductionsPercent > 15 ? `${baseDeductionsPercent.toFixed(1)}% Deduct` : ''}
                    </div>
                  )}
                </div>

                {/* Legends */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] pt-1.5 text-zinc-550">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="font-medium text-zinc-700 dark:text-zinc-800">Net Salary: ${baseResults.netAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="font-medium text-zinc-700 dark:text-zinc-800">Taxes Paid: ${baseResults.totalTaxAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="font-medium text-zinc-700 dark:text-zinc-800">Deductions: ${baseResults.totalDeductionsAnnual.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                  </div>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {isSettingsOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsSettingsOpen(false)}
                    className="absolute inset-0 bg-zinc-950/40 backdrop-blur-xs cursor-pointer"
                  />

                  {/* Modal Box */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    className="relative bg-white border border-zinc-200/80 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden z-10 flex flex-col max-h-[90vh]"
                  >
                    {/* Header */}
                    <div className="p-5 border-b border-zinc-150 flex items-center justify-between bg-zinc-50/50">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-amber-50 rounded-xl text-amber-600">
                          <Settings className="w-5 h-5 animate-spin-hover" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-zinc-900 text-sm">Configure App Defaults</h3>
                          <p className="text-[10px] text-zinc-500">Define default values saved to browser storage</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsSettingsOpen(false)}
                        className="p-1.5 hover:bg-zinc-150 rounded-lg text-zinc-400 hover:text-zinc-750 cursor-pointer text-xs font-bold"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Form Content */}
                    <div className="p-5 overflow-y-auto space-y-4">
                      {/* Default Salary Config */}
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-150 pb-1">Salary & Wage defaults</h4>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-600 mb-1">Base Salary Mode</label>
                            <select
                              value={customDefaults?.salaryMode || 'salaried'}
                              onChange={(e) => {
                                const updated = { ...customDefaults, salaryMode: e.target.value };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage')); // fire update
                              }}
                              className="w-full text-xs px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            >
                              <option value="salaried">Salaried (Fixed)</option>
                              <option value="hourly">Hourly Wage Rate</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-zinc-650 mb-1">Hourly rate ($/hr)</label>
                            <input
                              type="number"
                              value={customDefaults?.hourlyRate !== undefined ? customDefaults.hourlyRate : 20}
                              onChange={(e) => {
                                const rate = Number(e.target.value);
                                const annual = rate * (customDefaults?.standardWeeklyHours || 40) * 52;
                                const updated = { ...customDefaults, hourlyRate: rate, annualSalary: annual };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Default Shift Config */}
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-150 pb-1">Shift Timing defaults</h4>
                        
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">Start Time (In)</label>
                            <input
                              type="time"
                              value={customDefaults?.shiftIn || '08:30'}
                              onChange={(e) => {
                                const updated = { ...customDefaults, shiftIn: e.target.value };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">End Time (Out)</label>
                            <input
                              type="time"
                              value={customDefaults?.shiftOut || '17:15'}
                              onChange={(e) => {
                                const updated = { ...customDefaults, shiftOut: e.target.value };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">Meal Break (mins)</label>
                            <input
                              type="number"
                              value={customDefaults?.mealBreak !== undefined ? customDefaults.mealBreak : 30}
                              onChange={(e) => {
                                const updated = { ...customDefaults, mealBreak: Number(e.target.value) };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>
                        </div>
                      </div>

                      {/* System Parameters */}
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-150 pb-1">Standard contract defaults</h4>
                        
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">Workdays / Wk</label>
                            <input
                              type="number"
                              max="7"
                              min="1"
                              value={customDefaults?.workDaysPerWeek !== undefined ? customDefaults.workDaysPerWeek : 5}
                              onChange={(e) => {
                                const updated = { ...customDefaults, workDaysPerWeek: Number(e.target.value) };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">Std Hours / Day</label>
                            <input
                              type="number"
                              max="24"
                              min="1"
                              value={customDefaults?.standardDailyHours !== undefined ? customDefaults.standardDailyHours : 8}
                              onChange={(e) => {
                                const updated = { ...customDefaults, standardDailyHours: Number(e.target.value) };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-zinc-550 mb-1">Std Hours / Wk</label>
                            <input
                              type="number"
                              max="168"
                              min="1"
                              value={customDefaults?.standardWeeklyHours !== undefined ? customDefaults.standardWeeklyHours : 40}
                              onChange={(e) => {
                                const updated = { ...customDefaults, standardWeeklyHours: Number(e.target.value) };
                                localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                window.dispatchEvent(new Event('storage'));
                              }}
                              className="w-full text-xs px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Overtime & Taxes preset */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-650 mb-1">Overtime Multiplier (x)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={customDefaults?.overtimeMultiplier !== undefined ? customDefaults.overtimeMultiplier : 1.5}
                            onChange={(e) => {
                              const updated = { ...customDefaults, overtimeMultiplier: Number(e.target.value) };
                              localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                              window.dispatchEvent(new Event('storage'));
                            }}
                            className="w-full text-xs px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-zinc-650 mb-1">Default Tax Region</label>
                          <select
                            value={customDefaults?.taxPreset || 'US-Fed'}
                            onChange={(e) => {
                              const updated = { ...customDefaults, taxPreset: e.target.value };
                              localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                              window.dispatchEvent(new Event('storage'));
                            }}
                            className="w-full text-xs px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800"
                          >
                            {Object.keys(REGION_PRESETS).map((key) => (
                              <option key={key} value={key}>
                                {REGION_PRESETS[key].region}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      
                      {/* Chart Colors */}
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-150 pb-1 mt-2">Chart Colors</h4>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-650 mb-1">Baseline Color (Default Green)</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customDefaults?.chartColors?.baseline || '#10b981'}
                                onChange={(e) => {
                                  const updated = { ...customDefaults, chartColors: { ...(customDefaults?.chartColors || { baseline: '#10b981', extended: '#f43f5e', trend1: '#0284c7', trend2: '#d97706' }), baseline: e.target.value } };
                                  localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                  window.dispatchEvent(new Event('storage'));
                                }}
                                className="w-8 h-8 rounded cursor-pointer border border-zinc-200"
                              />
                              <span className="text-[10px] text-zinc-500 font-mono uppercase">{customDefaults?.chartColors?.baseline || '#10b981'}</span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-650 mb-1">Extended Color (Default Red)</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customDefaults?.chartColors?.extended || '#f43f5e'}
                                onChange={(e) => {
                                  const updated = { ...customDefaults, chartColors: { ...(customDefaults?.chartColors || { baseline: '#10b981', extended: '#f43f5e', trend1: '#0284c7', trend2: '#d97706' }), extended: e.target.value } };
                                  localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                  window.dispatchEvent(new Event('storage'));
                                }}
                                className="w-8 h-8 rounded cursor-pointer border border-zinc-200"
                              />
                              <span className="text-[10px] text-zinc-500 font-mono uppercase">{customDefaults?.chartColors?.extended || '#f43f5e'}</span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-650 mb-1">Trend Line 1 (Default Blue)</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customDefaults?.chartColors?.trend1 || '#0284c7'}
                                onChange={(e) => {
                                  const updated = { ...customDefaults, chartColors: { ...(customDefaults?.chartColors || { baseline: '#10b981', extended: '#f43f5e', trend1: '#0284c7', trend2: '#d97706' }), trend1: e.target.value } };
                                  localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                  window.dispatchEvent(new Event('storage'));
                                }}
                                className="w-8 h-8 rounded cursor-pointer border border-zinc-200"
                              />
                              <span className="text-[10px] text-zinc-500 font-mono uppercase">{customDefaults?.chartColors?.trend1 || '#0284c7'}</span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-650 mb-1">Trend Line 2 (Default Amber)</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customDefaults?.chartColors?.trend2 || '#d97706'}
                                onChange={(e) => {
                                  const updated = { ...customDefaults, chartColors: { ...(customDefaults?.chartColors || { baseline: '#10b981', extended: '#f43f5e', trend1: '#0284c7', trend2: '#d97706' }), trend2: e.target.value } };
                                  localStorage.setItem('compensationPlannerDefaults_v3', JSON.stringify(updated));
                                  window.dispatchEvent(new Event('storage'));
                                }}
                                className="w-8 h-8 rounded cursor-pointer border border-zinc-200"
                              />
                              <span className="text-[10px] text-zinc-500 font-mono uppercase">{customDefaults?.chartColors?.trend2 || '#d97706'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="p-4 border-t border-zinc-150 flex items-center justify-between bg-zinc-50/50">
                      <button
                        onClick={() => {
                          localStorage.removeItem('compensationPlannerDefaults_v3');
                          window.dispatchEvent(new Event('storage'));
                          setIsSettingsOpen(false);
                        }}
                        className="px-3 py-1.5 text-xs text-rose-500 hover:text-rose-700 font-bold hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                      >
                        Reset to System Defaults
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setIsSettingsOpen(false)}
                          className="px-4 py-1.5 text-xs text-zinc-600 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg font-bold transition-all cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          onClick={() => {
                            // Apply saved settings immediately to the active inputs
                            const activeDefs = {
                              salaryMode: customDefaults?.salaryMode || 'salaried',
                              hourlyRate: customDefaults?.hourlyRate !== undefined ? customDefaults.hourlyRate : 20,
                              annualSalary: customDefaults?.annualSalary !== undefined ? customDefaults.annualSalary : 41600,
                              shiftIn: customDefaults?.shiftIn || '08:30',
                              shiftOut: customDefaults?.shiftOut || '17:15',
                              mealBreak: customDefaults?.mealBreak !== undefined ? customDefaults.mealBreak : 30,
                              workDaysPerWeek: customDefaults?.workDaysPerWeek !== undefined ? customDefaults.workDaysPerWeek : 5,
                              standardDailyHours: customDefaults?.standardDailyHours !== undefined ? customDefaults.standardDailyHours : 8,
                              standardWeeklyHours: customDefaults?.standardWeeklyHours !== undefined ? customDefaults.standardWeeklyHours : 40,
                              overtimeMultiplier: customDefaults?.overtimeMultiplier !== undefined ? customDefaults.overtimeMultiplier : 1.5,
                              taxPreset: customDefaults?.taxPreset || 'US-Fed',
                              periodWeeks: customDefaults?.periodWeeks || 13,
                            };
                            
                            // Trigger state updates
                            setSalary({
                              mode: activeDefs.salaryMode,
                              hourlyRate: activeDefs.hourlyRate,
                              annualSalary: activeDefs.annualSalary,
                            });
                            setShift({
                              shiftIn: activeDefs.shiftIn,
                              shiftOut: activeDefs.shiftOut,
                              mealBreak: activeDefs.mealBreak,
                              workDaysPerWeek: activeDefs.workDaysPerWeek,
                              standardDailyHours: activeDefs.standardDailyHours,
                              standardWeeklyHours: activeDefs.standardWeeklyHours,
                            });
                            setOvertimeMultiplier(activeDefs.overtimeMultiplier);
                            setRegionKey(activeDefs.taxPreset);
                            setTax(JSON.parse(JSON.stringify(REGION_PRESETS[activeDefs.taxPreset] || REGION_PRESETS['US-Fed'])));
                            
                            setIsSettingsOpen(false);
                          }}
                          className="px-4 py-1.5 text-xs bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-lg font-bold transition-all shadow-3xs cursor-pointer"
                        >
                          Save & Apply Defaults
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
        </div>
      </div>
    );
}

