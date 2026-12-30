
import React, { useState, useEffect, useRef } from 'react';
import { AppState, Tab, ExpenseItem, CustomSection } from './types';
import Tab1_CurrentLoan from './components/Tab1_CurrentLoan';
import Tab_HealthCheck from './components/Tab_HealthCheck';
import Tab_CrownSystem from './components/Tab_CrownSystem';
import Tab_DNQ from './components/Tab_DNQ';
import Tab2_InterestBreakdown from './components/Tab2_InterestBreakdown';
import Tab3_IncomeExpenses from './components/Tab3_IncomeExpenses';
import Tab_InvestmentProperties from './components/Tab_InvestmentProperties';
import Tab4_OODC from './components/Tab4_OODC';
import Tab_InvestmentOODC from './components/Tab_InvestmentOODC';
import Tab_DebtRecycling from './components/Tab_DebtRecycling';
import Tab_In2Wealth from './components/Tab_In2Wealth';
import Tab_Reports from './components/Tab_Help';
import Tab5_Summary from './components/Tab5_Summary';
import { CrownLogo, CalculatorIcon, TrashIcon, CameraIcon, UndoIcon, SaveIcon, FolderOpenIcon, UploadIcon, ClipboardIcon, DownloadIcon, SparklesIcon, XMarkIcon } from './components/common/IconComponents';
import { useMortgageCalculations } from './hooks/useMortgageCalculations';
import Toast from './components/common/Toast';
import Modal from './components/common/Modal';
import AdvancedCalculator from './components/common/AdvancedCalculator';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import { storageService, Scenario } from './services/storageService';
import { checkSession, login } from './services/api';
import { buildSheetRow } from './services/sheetRow';
import { propertyIssues } from './services/sampleData';
import { budgetIssues } from './services/budgetChecks';
import { buildCalcResults } from './services/calcResults';
import { buildScenarioInfo } from './services/scenarioInfo';
import { buildDealWrite, buildMappingNoteRows } from './services/hubspotMap';
import { buildUploadReport } from './services/hubspotNote';
import { isOutdated } from './services/appVersion';
import { assessDnq } from './services/dnq';
import HubSpotImport from './components/HubSpotImport';
import MappingCheck from './components/MappingCheck';
import { CloudDownload, Network } from 'lucide-react';
import Notepad from './components/Notepad';
import Assistant from './components/Assistant';
import AICommandCenter from './components/AICommandCenter';
import { useDebounce } from './hooks/useDebounce';
import Card from './components/common/Card';
import { categoryFor, isCategory, migrateExpenseCategories } from './services/expenseCategories';
import { dedupeExpenses } from './services/expenseDedupe';
import { syncManagedItems } from './services/managedExpenses';

/** Toast text saying which duplicate expense lines were removed when a scenario was loaded. */
const dedupeNote = (data: AppState) => {
  const d = dedupeExpenses({ ...data, expenses: data.expenses || [] } as AppState);
  if (!d.removed.length) return '';
  return ` Removed ${d.removed.length} duplicate expense line${d.removed.length === 1 ? '' : 's'} (${[...new Set(d.removed.map(n => n.trim()))].join(', ')}).` + (d.kept.length ? ` Check: ${d.kept.join('; ')}.` : '');
};

const lightPalette = {
    '--bg-color': '#F8F8F8',
    '--text-color': '#250B40',
    '--text-color-muted': '#583d77',
    '--card-bg-color': '#ffffff',
    '--input-bg-color': '#ffffff',
    '--border-color': '#E6DEEE',
    '--input-border-color': '#d9cde5',
    '--input-border-focus-color': '#5B21B6',
    '--title-color': '#5B21B6',
    '--button-bg-color': '#5B21B6',
    '--button-bg-hover-color': '#4c1d95',
    '--slider-track-color': '#E6DEEE',
    '--tooltip-bg-color': '#250B40',
    '--tooltip-text-color': '#FFFFFF',
    '--tooltip-text-color-muted': '#E6DEEE',
    '--tooltip-text-color-positive': '#86efac',
    '--tooltip-text-color-negative': '#fb7185',
    '--chart-color-bank': '#9ca3af',
    '--chart-color-crown': '#5B21B6',
    '--chart-color-interest': '#ec4899',
    '--chart-color-principal': '#3b82f6',
    '--chart-color-wealth': '#10b981',
    '--color-positive-bg': '#ecfdf5',
    '--color-positive-text': '#065f46',
    '--color-negative-bg': '#fef2f2',
    '--color-negative-text': '#991b1b',
    '--color-surplus-bg': '#eef2ff',
    '--color-surplus-text': '#312e81',
    '--color-wealth-bg-gradient': 'linear-gradient(to right, #f5f3ff, #ede9fe)',
    '--date-picker-filter': 'invert(0)',
    '--date-picker-color-scheme': 'light',
};

const LOCAL_STORAGE_KEY = 'crownMoneyCalculatorState';
const SCENARIOS_STORAGE_KEY = 'crownMoneyCalculatorScenariosV2';


const AWARDS = [
    "https://storage.googleapis.com/crown_money/Awards/2021_Better%20Business%20Awards_SA_Best%20Customer%20Service%20(Individual)_FINALIST.png",
    "https://storage.googleapis.com/crown_money/Awards/2021_Better%20Business%20Awards_SA_Best%20Residential%20Broker_FINALIST.png",
    "https://storage.googleapis.com/crown_money/Awards/2022_ABA_2022-Finalist_Customer%20Service%20of%20the%20Year%20-%20Individual%20(1).png",
    "https://storage.googleapis.com/crown_money/Awards/2022_finalist%20seal_SA_Best%20Customer%20Service%20(Individual).png",
    "https://storage.googleapis.com/crown_money/Awards/2023_finalist%20seal_SA_Best%20Boutique%20Independent%20Office%20.png",
    "https://storage.googleapis.com/crown_money/Awards/2023_finalist%20seal_SA_Best%20Customer%20Service%20(Individual)%20(1).png",
    "https://storage.googleapis.com/crown_money/Awards/2023_finalist%20seal_SA_Best%20Residential%20Broker%20(1).png"
];

const MEDIA_LOGOS = [
    "https://storage.googleapis.com/crown_money/Trust%20Signals/7%20today%20tonight%20logo.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/A%20current%20affair%20logo.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/Herald%20Sun%20logo.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/News-com-au_logo.svg.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/The%20Sunday%20Times%20Logo.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/The-Australian-Financial-Review-Logo.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/Untitled-5.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/herald-sun.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/in-the-black.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/money%20management.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/money-magazine.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/the-advertiser.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/the-daily-telegraph.png",
    "https://storage.googleapis.com/crown_money/Trust%20Signals/the-west-australian.png"
];

export const initialAppState: AppState = {
  loan: {
    amount: 350000,
    propertyValue: 450000,
    interestRate: 6.5,
    repayment: 2500,
    frequency: 'monthly',
    offsetBalance: 0, // no made-up offset: it's easily mistaken for the client's
    propertyName: 'Primary Property',
  },
  people: [
    { id: 1, name: 'Person 1', age: 35 },
    { id: 2, name: 'Person 2', age: 34 },
  ],
  incomes: [
    { id: 1, name: 'Person 1 Income', amount: 4500, frequency: 'monthly' },
    { id: 2, name: 'Person 2 Income', amount: 4000, frequency: 'monthly' },
  ],
  expenses: [
    { id: 1, name: 'Food', amount: 200, category: 'FFF', frequency: 'weekly' },
    { id: 2, name: 'Fun', amount: 125, category: 'FFF', frequency: 'weekly' },
    { id: 3, name: 'Fuel', amount: 75, category: 'FFF', frequency: 'weekly' },
    { id: 4, name: 'Holidays', amount: 3000, category: 'Holidays', frequency: 'annually' },
    { id: 5, name: 'MISC', amount: 200, category: 'General Expenses', frequency: 'monthly' },
    { id: 6, name: 'Gifts', amount: 500, category: 'General Expenses', frequency: 'annually' },
    { id: 19, name: 'Clothes', amount: 100, category: 'General Expenses', frequency: 'monthly' },
    { id: 7, name: 'Gas etc', amount: 300, category: 'Recurring Bills', frequency: 'quarterly' },
    { id: 9, name: 'Phone etc', amount: 150, category: 'Recurring Bills', frequency: 'monthly' },
    { id: 12, name: 'School/Education', amount: 0, category: 'Recurring Bills', frequency: 'annually' },
    { id: 13, name: 'Childcare', amount: 0, category: 'Recurring Bills', frequency: 'fortnightly' },
    { id: 14, name: 'Rates', amount: 500, category: 'Recurring Bills', frequency: 'quarterly' },
    { id: 15, name: 'Debt Repay', amount: 0, category: 'Recurring Bills', frequency: 'monthly' },
    { id: 16, name: 'Subs', amount: 50, category: 'Recurring Bills', frequency: 'monthly' },
    { id: 17, name: 'Rent', amount: 0, category: 'Recurring Bills', frequency: 'weekly' },
    { id: 18, name: 'Kids Activities', amount: 0, category: 'General Expenses', frequency: 'annually' },
    { id: 20, name: 'Expenses Buffer', amount: 0, category: 'Buffer', frequency: 'monthly' },
  ],
  otherDebts: [],
  futureChanges: [],
  futureLumpSums: [],
  investmentProperties: [],
  crownMoneyInterestRate: 6.5,
  clientEmail: '',
  clientPhone: '',
  investmentAmountPercentage: 100,
  investmentGrowthRate: 7,
  investmentRate: 5,
  idealRetirementAge: 65,
  propertyGrowthRate: 3,
  payoffStrategy: 'snowball',
  currentLender: '',
  numberOfKids: 0,
  allPartiesInAttendance: 'Yes- Couple',
  debtRecyclingEnabled: true,
  debtRecyclingInvestmentRate: 8,
  debtRecyclingLoanInterestRate: 6.5,
  marginalTaxRate: 30,
  debtRecyclingPercentage: 100,
  notepadContent: '',
  incomeExpensesNotes: '',
  investmentCashflowScenario: 'crown',
  customSections: [],
  investmentPropertyTaxRate: 35,
  healthCheck: {
    answers: {},
    financialWorryNote: '',
  },
};

export const emptyAppState: AppState = {
  loan: {
    amount: 0,
    propertyValue: 0,
    interestRate: 6.5,
    repayment: 0,
    frequency: 'monthly',
    offsetBalance: 0,
    propertyName: 'Primary Property',
  },
  people: [
    { id: 1, name: 'Person 1', age: 30 },
    { id: 2, name: 'Person 2', age: 30 },
  ],
  incomes: [],
  expenses: [],
  otherDebts: [],
  futureChanges: [],
  futureLumpSums: [],
  investmentProperties: [],
  crownMoneyInterestRate: 6.5,
  clientEmail: '',
  clientPhone: '',
  investmentAmountPercentage: 100,
  investmentGrowthRate: 7,
  investmentRate: 5,
  idealRetirementAge: 65,
  propertyGrowthRate: 3,
  payoffStrategy: 'snowball',
  currentLender: '',
  numberOfKids: 0,
  allPartiesInAttendance: 'Yes- Couple',
  debtRecyclingEnabled: true,
  debtRecyclingInvestmentRate: 8,
  debtRecyclingLoanInterestRate: 6.5,
  marginalTaxRate: 30,
  debtRecyclingPercentage: 100,
  notepadContent: '',
  incomeExpensesNotes: '',
  investmentCashflowScenario: 'crown',
  customSections: [],
  investmentPropertyTaxRate: 35,
  healthCheck: {
    answers: {},
    financialWorryNote: '',
  },
};

const uploadMessages = {
    loading: 'Uploading record to HubSpot...',
    success: 'Record uploaded to HubSpot.',
    error: 'Upload to HubSpot failed. See the message for details.',
};

const sanitizeAppState = (state: AppState): AppState => {
    const safeState = { ...state };
    
    // Helper to ensure a value is a finite number
    const ensureFinite = (val: any, fallback: number) => {
        const n = parseFloat(val);
        return isFinite(n) && !isNaN(n) ? n : fallback;
    };

    // Sanitize Loan
    safeState.loan.amount = ensureFinite(safeState.loan.amount, 350000);
    safeState.loan.propertyValue = ensureFinite(safeState.loan.propertyValue, 450000);
    safeState.loan.interestRate = ensureFinite(safeState.loan.interestRate, 6.5);
    safeState.loan.repayment = ensureFinite(safeState.loan.repayment, 2500);
    safeState.loan.offsetBalance = ensureFinite(safeState.loan.offsetBalance, 0);
    safeState.loan.propertyName = safeState.loan.propertyName || 'Primary Property';

    if (safeState.loan.interestRate > 20) safeState.loan.interestRate = 20;
    if (safeState.loan.interestRate < 0) safeState.loan.interestRate = 0;
    
    const netLoan = Math.max(0, safeState.loan.amount - (safeState.loan.offsetBalance || 0));
    if (netLoan > 0) {
        const annualInterest = netLoan * (safeState.loan.interestRate / 100);
        let annualRepayment = 0;
        
        switch (safeState.loan.frequency) {
            case 'weekly': annualRepayment = safeState.loan.repayment * 52; break;
            case 'fortnightly': annualRepayment = safeState.loan.repayment * 26; break;
            case 'monthly': annualRepayment = safeState.loan.repayment * 12; break;
            default: annualRepayment = safeState.loan.repayment * 12;
        }

        if (annualRepayment < annualInterest) { 
             const safeMonthly = Math.ceil((annualInterest / 12) * 1.01);
             safeState.loan.repayment = safeMonthly;
             safeState.loan.frequency = 'monthly';
        }
    }
    
    if (safeState.loan.repayment < 0) safeState.loan.repayment = 0;

    // Sanitize People
    safeState.people = (safeState.people || []).map(p => ({
        ...p,
        age: ensureFinite(p.age, 30)
    }));

    // Sanitize Incomes
    safeState.incomes = (safeState.incomes || []).map(inc => ({
        ...inc,
        amount: ensureFinite(inc.amount, 0)
    }));

    // Sanitize Expenses
    safeState.expenses = (safeState.expenses || []).map(exp => ({
        ...exp,
        // The Buffer section was renamed "Expenses Buffer" (so it isn't confused with the Crown loan buffer).
        ...(exp.category === 'Buffer' && /^buffer$/i.test((exp.name || '').trim()) ? { name: 'Expenses Buffer' } : {}),
        amount: ensureFinite(exp.amount, 0)
    }));

    // Sanitize Other Debts
    safeState.otherDebts = (safeState.otherDebts || []).map(debt => ({
        ...debt,
        amount: ensureFinite(debt.amount, 0),
        interestRate: ensureFinite(debt.interestRate, 0),
        repayment: ensureFinite(debt.repayment, 0),
        remainingTerm: ensureFinite(debt.remainingTerm, 0)
    }));

    // Sanitize Investment Properties
    safeState.investmentProperties = (safeState.investmentProperties || []).map(prop => ({
        ...prop,
        propertyValue: ensureFinite(prop.propertyValue, 0),
        loanAmount: ensureFinite(prop.loanAmount, 0),
        interestRate: ensureFinite(prop.interestRate, 0),
        rentalIncome: ensureFinite(prop.rentalIncome, 0),
        expenses: (prop.expenses || []).map(exp => ({
            ...exp,
            amount: ensureFinite(exp.amount, 0)
        }))
    }));

    // Sanitize Future Changes
    safeState.futureChanges = (safeState.futureChanges || []).map(change => ({
        ...change,
        changeAmount: ensureFinite(change.changeAmount, 0)
    }));

    // Sanitize Future Lump Sums
    safeState.futureLumpSums = (safeState.futureLumpSums || []).map(lumpSum => ({
        ...lumpSum,
        amount: ensureFinite(lumpSum.amount, 0)
    }));

    // Other Global Values
    safeState.crownMoneyInterestRate = ensureFinite(safeState.crownMoneyInterestRate, 6.5);
    safeState.investmentAmountPercentage = ensureFinite(safeState.investmentAmountPercentage, 100);
    safeState.investmentGrowthRate = ensureFinite(safeState.investmentGrowthRate, 7);
    safeState.investmentRate = ensureFinite(safeState.investmentRate, 5);
    safeState.idealRetirementAge = ensureFinite(safeState.idealRetirementAge, 65);
    safeState.propertyGrowthRate = ensureFinite(safeState.propertyGrowthRate, 3);
    safeState.numberOfKids = ensureFinite(safeState.numberOfKids, 0);

    // Older scenarios carried combined sample rows for car rego and insurance.
    // Those now have dedicated Car / Insurance sections, so drop the untouched
    // sample rows (exact default values only) to avoid counting them twice.
    if (!safeState.carSetup && Array.isArray(safeState.expenses)) {
      const isOldSample = (e: ExpenseItem) =>
        (e.name === 'Car Rego etc' && e.amount === 800 && e.frequency === 'annually') ||
        (e.name === 'Insurance- Life/income/Pet' && e.amount === 200 && e.frequency === 'monthly') ||
        (e.name === 'Insurance- Car/house/health' && e.amount === 1000 && e.frequency === 'annually');
      safeState.expenses = safeState.expenses.filter(e => !isOldSample(e));
    }
    safeState.debtRecyclingInvestmentRate = ensureFinite(safeState.debtRecyclingInvestmentRate, 8);
    safeState.debtRecyclingLoanInterestRate = ensureFinite(safeState.debtRecyclingLoanInterestRate, 6.5);
    safeState.marginalTaxRate = ensureFinite(safeState.marginalTaxRate, 30);
    safeState.debtRecyclingPercentage = ensureFinite(safeState.debtRecyclingPercentage, 100);
    safeState.investmentPropertyTaxRate = ensureFinite(safeState.investmentPropertyTaxRate, 35);

    if (typeof safeState.incomeExpensesNotes === 'undefined') {
        safeState.incomeExpensesNotes = '';
    }
    if (!safeState.investmentCashflowScenario) {
        safeState.investmentCashflowScenario = 'crown';
    }
    if (!safeState.customSections) safeState.customSections = [];
    if (!safeState.healthCheck) {
        safeState.healthCheck = { answers: {}, financialWorryNote: '' };
    }

    // The same bill under two names or sections (e.g. fetched from HubSpot and pasted again) is counted once.
    return syncManagedItems(dedupeExpenses(safeState).state); // car & insurance sections always become expense lines
};

const FooterTrustSignals = () => (
    <footer className="mt-16 pt-12 border-t border-[var(--border-color)] print:hidden">
        <div className="text-center mb-12">
            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-[var(--text-color-muted)] mb-4">Multi-Award Winning Strategy</h3>
            <div className="flex flex-wrap justify-center items-center gap-6 md:gap-12 px-4">
                {(AWARDS || []).map((src, idx) => (
                    <img key={idx} src={src} alt="Crown Money Award" className="h-20 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity drop-shadow-sm" />
                ))}
            </div>
        </div>
        
        <div className="bg-white/50 backdrop-blur-sm py-12 rounded-3xl border border-[var(--border-color)] shadow-sm overflow-hidden">
            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-center text-[var(--text-color-muted)] mb-8">As Featured In</h3>
            <div className="flex flex-wrap justify-center items-center gap-8 md:gap-x-16 md:gap-y-12 px-8 max-w-6xl mx-auto">
                {(MEDIA_LOGOS || []).map((src, idx) => (
                    <img key={idx} src={src} alt="Media Feature" className="trust-logo h-8 md:h-10 w-auto object-contain" />
                ))}
            </div>
        </div>
        
        <div className="text-center mt-12 mb-8">
            <p className="text-xs text-[var(--text-color-muted)] font-medium">© {new Date().getFullYear()} Crown Money. All rights reserved.</p>
        </div>
    </footer>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.CurrentLoan);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isUploadPasswordModalOpen, setIsUploadPasswordModalOpen] = useState(false);
  const [uploadPasswordInput, setUploadPasswordInput] = useState('');
  const [uploadPasswordError, setUploadPasswordError] = useState('');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<AppState | null>(null);
  const [isRevertModalOpen, setIsRevertModalOpen] = useState(false);
  const [isAICommandOpen, setIsAICommandOpen] = useState(false);
  const [isHubSpotImportOpen, setIsHubSpotImportOpen] = useState(false);
  const [isMappingOpen, setIsMappingOpen] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  useEffect(() => {
    const check = () => { isOutdated().then(o => o && setUpdateAvailable(true)); };
    const t = window.setInterval(check, 10 * 60 * 1000);
    window.addEventListener('focus', check);
    check();
    return () => { window.clearInterval(t); window.removeEventListener('focus', check); };
  }, []);
  const [infoToast, setInfoToast] = useState('');
  const [warningToast, setWarningToast] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  // Signed-in state comes from the server's HttpOnly session cookie.
  useEffect(() => {
    checkSession().then(ok => { if (ok) setIsAuthenticated(true); });
  }, []);

  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);
  const [scenarioNameInput, setScenarioNameInput] = useState('');
  const [savedScenarios, setSavedScenarios] = useState<Scenario[]>([]);
  const [isNotepadOpen, setIsNotepadOpen] = useState(false);
  const importFileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    if (infoToast) {
        const timer = setTimeout(() => setInfoToast(''), 3000);
        return () => clearTimeout(timer);
    }
  }, [infoToast]);

  useEffect(() => {
    if (warningToast) {
        const timer = setTimeout(() => setWarningToast(''), 8000); 
        return () => clearTimeout(timer);
    }
  }, [warningToast]);

  useEffect(() => {
    const palette = lightPalette;
    document.body.style.backgroundColor = palette['--bg-color'];
    for (const [key, value] of Object.entries(palette)) {
        document.documentElement.style.setProperty(key, value as string);
    }
  }, []);

  const [appState, setAppState] = useState<AppState>(() => {
    try {
      const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        if (parsedState.expenses && Array.isArray(parsedState.expenses)) {
            parsedState.expenses.forEach((exp: ExpenseItem) => {
                // Old sections (Hard / Soft / Other / Discretionary) -> new ones.
                if (!isCategory(exp.category)) exp.category = categoryFor(exp.name, exp.category);
            });
        }
        if (parsedState.futureLumpSums && Array.isArray(parsedState.futureLumpSums)) {
            parsedState.futureLumpSums.forEach((lump: any) => {
                if (typeof lump.type === 'undefined') {
                    lump.type = lump.amount >= 0 ? 'income' : 'expense';
                    lump.amount = Math.abs(lump.amount);
                }
            });
        }
        const mergedState = { ...initialAppState, ...parsedState };
        mergedState.loan = { ...initialAppState.loan, ...(parsedState.loan || {}) };
        return sanitizeAppState(mergedState);
      }
    } catch (error) {
      console.error("Failed to parse saved state from localStorage", error);
    }
    return initialAppState;
  });
  
  // Pasted, imported or loaded expenses that still use the old section names are moved into the new sections.
  useEffect(() => {
    if ((appState.expenses || []).every(e => isCategory(e.category))) return;
    setAppState(prev => {
      const m = migrateExpenseCategories(prev.expenses);
      return m.changed ? dedupeExpenses({ ...prev, expenses: m.list }).state : prev;
    });
  }, [appState.expenses]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
    } catch (error) {
      console.error("Failed to save state to localStorage", error);
    }
  }, [appState]);

  const refreshScenarios = async () => {
    const s = await storageService.getScenarios();
    setSavedScenarios(s.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
  };

  // Load and sync scenarios using storageService
  useEffect(() => {
    refreshScenarios();
  }, [isAuthenticated]);

  const debouncedAppState = useDebounce(appState, 500);
  const calculations = useMortgageCalculations(debouncedAppState);

  const removeCustomSection = (id: string) => {
    setAppState(prev => ({
        ...prev,
        customSections: prev.customSections.filter(s => s.id !== id)
    }));
  };

  // Upload Record to CRM: writes every mapped field and calculated result to
  // the client's HubSpot deal and adds the Crown Money note (via /api/hubspot-note).
  const executeUpload = async () => {
    if (!appState.clientEmail || appState.clientEmail.trim() === '') {
      alert("Please enter a client email address on the 'Summary' tab before uploading.");
      return;
    }
    setUploadStatus('loading');
    const ok = await postDnqNoteToHubSpot();
    setUploadStatus(ok ? 'success' : 'error');
    setTimeout(() => setUploadStatus('idle'), 4000);
  };

  const postDnqNoteToHubSpot = async (): Promise<boolean> => {
    setInfoToast('Updating the HubSpot deal…');
    try {
      const assessment = assessDnq(appState, calculations);
      const results = buildCalcResults(appState, calculations);
      const extras = { surplus: calculations.crownSurplus, results };
      // Use the deal picked in "Fetch from HubSpot" if it was for this same client.
      const f = appState.hubspotFetched;
      const dealId = f?.dealId && f.email?.toLowerCase() === appState.clientEmail.trim().toLowerCase() ? f.dealId : undefined;
      const body = JSON.stringify({ email: appState.clientEmail, assessment, override: appState.dnqOverride ?? null, dealId, scenarioInfo: buildScenarioInfo(appState),
        dealProperties: buildDealWrite(appState, extras), fieldRows: buildMappingNoteRows(appState, extras),
        report: buildUploadReport(appState, calculations, assessment, results) });
      // The client's contact and deal must already exist in HubSpot.
      const res = await fetch('/api/hubspot-note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HubSpot update failed (${res.status})`);
      // Every upload is also saved as a row in the OODC Google Sheet.
      const sheetError = await logUploadToSheet(assessment, results, data);
      const sheetNote = sheetError ? '' : ' Saved to the OODC sheet.';
      if (sheetError) setTimeout(() => setWarningToast(`HubSpot was updated, but the upload wasn't saved to the OODC Google Sheet. ${sheetError}`), 4500);
      // More than one open deal and the rep didn't choose one: say which deal got the data.
      if (!dealId && data.openDeals > 1) setTimeout(() => setWarningToast(`This client has ${data.openDeals} open deals. The upload went to "${data.dealName}"${data.dealPipeline ? ` (${data.dealPipeline})` : ''}. If that's the wrong deal, use "Fetch from HubSpot", choose the deal, then click Upload Record again.`), sheetError ? 9000 : 4500);
      if (data.noteError) setWarningToast(`HubSpot deal fields updated (${data.written}), but the Crown Money note wasn't added. ${data.noteError}`);
      else if (data.scenarioError) setWarningToast(`Note added, but "OODC Latest Scenario Info" wasn't updated. ${data.scenarioError}`);
      else if (data.skipped?.length) setWarningToast(`HubSpot deal${data.dealName ? ` ${data.dealName}` : ''} updated (${data.written} fields), but HubSpot rejected: ${data.skipped.map((x: any) => `${x.name} (${x.reason})`).join(', ')}. See "Check mapping".`);
      else setInfoToast(`HubSpot deal${data.dealName ? ` ${data.dealName}` : ''} updated: ${data.written} fields, Crown Money note added${data.notesAdded > 1 ? ` (${data.notesAdded} parts)` : ''}${sheetNote}`);
      return true;
    } catch (error) {
      console.error('HubSpot upload error:', error);
      setWarningToast(`HubSpot wasn't updated. ${error instanceof Error ? error.message.slice(0, 300) : ''}`);
      return false;
    }
  };
  
  /** Appends this upload to the OODC Google Sheet. Returns an error message, or '' when saved. */
  const logUploadToSheet = async (assessment: ReturnType<typeof assessDnq>, results: ReturnType<typeof buildCalcResults>, hs: any): Promise<string> => {
    try {
      const row = buildSheetRow(appState, calculations, results, assessment, { dealId: hs.dealId, dealName: hs.dealName, written: hs.written, skipped: hs.skipped, notesAdded: hs.notesAdded });
      const res = await fetch('/api/sheet-log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ row }) });
      const data: any = await res.json().catch(() => ({}));
      return res.ok ? '' : (data.error || `Error ${res.status}`);
    } catch (err) {
      console.error('Sheet log error:', err);
      return err instanceof Error ? err.message.slice(0, 200) : 'Unknown error';
    }
  };

  const handleOpenUploadModal = async () => {
    if (!appState.clientEmail || appState.clientEmail.trim() === '') {
      alert("Please enter a client email address on the 'Summary' tab before uploading a record.");
      return;
    }
    // An old browser tab would upload the old note format: refresh first (work is saved in the browser).
    if (await isOutdated()) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
      alert('The calculator has been updated. It will now refresh to the latest version — your work is kept. Then click Upload Record again.');
      window.location.reload();
      return;
    }
    // Number of kids under 18 is compulsory (DNQ data point; HubSpot's # Kids under 18).
    if (!appState.kidsConfirmed) {
      setActiveTab(Tab.Summary);
      alert('Please choose the number of kids under 18 on the Summary tab (choose 0 if none), then click Upload Record again.');
      return;
    }
    // Investment properties not filled in (or still on the example figures) would give the client wrong numbers.
    const ipIssues = [...budgetIssues(appState.expenses, appState.otherDebts), ...propertyIssues(appState.investmentProperties)];
    if (ipIssues.length && !window.confirm(`Please check these before uploading:\n\n- ${ipIssues.join('\n- ')}\n\nClick OK to upload anyway, or Cancel to go back and fix it.`)) return;
    setUploadPasswordError('');
    setUploadPasswordInput('');
    setIsUploadPasswordModalOpen(true);
  };

  // The upload password is the app password, checked by the server.
  const handleUploadPasswordSubmit = async () => {
    const result = await login(uploadPasswordInput);
    if (result.ok) {
        setUploadPasswordError('');
        setIsUploadPasswordModalOpen(false);
        executeUpload();
    } else {
        setUploadPasswordError(result.error || 'Incorrect password. Please try again.');
    }
  };

  const tabs: { id: Tab; label: string; component: React.ReactNode }[] = [
    { id: Tab.HealthCheck, label: 'Health Check', component: <Tab_HealthCheck appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.CurrentLoan, label: 'Current Loan', component: <Tab1_CurrentLoan appState={appState} setAppState={setAppState} calculations={calculations} setWarningToast={setWarningToast} /> },
    { id: Tab.InterestBreakdown, label: 'Int Breakdown', component: <Tab2_InterestBreakdown appState={appState} setAppState={setAppState} calculations={calculations} setWarningToast={setWarningToast} /> },
    { id: Tab.InvestmentProperties, label: 'Investments', component: <Tab_InvestmentProperties appState={appState} setAppState={setAppState} calculations={calculations} setWarningToast={setWarningToast} /> },
    { id: Tab.IncomeExpenses, label: 'Income & Expenses', component: <Tab3_IncomeExpenses appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.OODC, label: 'OODC', component: <Tab4_OODC appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.InvestmentOODC, label: 'Inv OODC', component: <Tab_InvestmentOODC appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.DebtRecycling, label: 'Debt Recycling', component: <Tab_DebtRecycling appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.In2Wealth, label: 'In 2 Wealth', component: <Tab_In2Wealth appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.Reports, label: 'Reports', component: <Tab_Reports appState={appState} setAppState={setAppState} calculations={calculations} /> },
    { id: Tab.CrownSystem, label: 'The Crown Money System - How It Works', component: <Tab_CrownSystem /> },
    { id: Tab.Summary, label: 'Summary', component: <Tab5_Summary appState={appState} setAppState={setAppState} calculations={calculations} onUploadRecord={handleOpenUploadModal} uploadStatus={uploadStatus} /> },
    { id: Tab.DNQ, label: 'DNQ Check', component: <Tab_DNQ appState={appState} setAppState={setAppState} calculations={calculations} /> },
  ];
  
  const handleResetApp = () => {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      setAppState(emptyAppState);
      setIsResetModalOpen(false);
    } catch (error) {
      console.error("Failed to reset state:", error);
    }
  };

  const handleCreateSnapshot = () => {
    setSnapshot(appState);
    setInfoToast('Scenario snapshot created!');
  };

  const handleRevert = () => {
    if (snapshot) {
        setAppState(snapshot);
        setSnapshot(null);
        setInfoToast('Reverted to previous snapshot.');
    }
    setIsRevertModalOpen(false);
  };
  
  const handleOpenSaveModal = () => {
    const date = new Date().toLocaleDateString('en-CA'); 
    const suggestedName = appState.clientEmail ? `${appState.clientEmail.split('@')[0]} - ${date}` : `New Scenario - ${date}`;
    setScenarioNameInput(suggestedName);
    setIsSaveModalOpen(true);
  };

  const handleSaveScenario = async () => {
      if (!scenarioNameInput.trim()) {
          alert("Please enter a name for the scenario.");
          return;
      }
      
      const now = new Date().toISOString();
      const newScenario: Scenario = {
        id: crypto.randomUUID(),
        name: scenarioNameInput.trim(),
        data: appState,
        tags: [],
        folderId: null,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
        isFavorite: false
      };

      await storageService.saveScenario(newScenario);
      await refreshScenarios();
      setInfoToast(isAuthenticated ? 'Scenario saved to cloud!' : 'Scenario saved locally!');
      setIsSaveModalOpen(false);
  };

  const handleLoadScenario = (id: string) => {
      const scenarioToLoad = savedScenarios.find(s => s.id === id);
      if (scenarioToLoad) {
          const note = dedupeNote(scenarioToLoad.data);
          setAppState(sanitizeAppState(scenarioToLoad.data));
          setIsLoadModalOpen(false);
          if (note) setWarningToast(`Scenario "${scenarioToLoad.name}" loaded.${note}`); else setInfoToast(`Scenario "${scenarioToLoad.name}" loaded.`);
      }
  };

  const handleDeleteScenario = async (id: string) => {
      const scenarioToDelete = savedScenarios.find(s => s.id === id);
      if (scenarioToDelete && window.confirm(`Are you sure you want to delete the scenario "${scenarioToDelete.name}"?`)) {
          await storageService.deleteScenario(id);
          await refreshScenarios();
          setInfoToast('Scenario moved to trash.');
      }
  };

  const handleExportScenario = (id: string) => {
      const scenarioToExport = savedScenarios.find(s => s.id === id);
      if (!scenarioToExport) return;
      const jsonContent = JSON.stringify(scenarioToExport.data, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      const sanitizedName = scenarioToExport.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.setAttribute("download", `crown_money_scenario_${sanitizedName}.json`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleImportClick = () => { importFileInputRef.current?.click(); };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
              const text = e.target?.result;
              if (typeof text !== 'string') throw new Error("File is not readable text.");
              const importedData = JSON.parse(text);
              if (!importedData.loan || !importedData.people || !importedData.expenses) throw new Error("Invalid scenario file format.");
              const scenarioName = prompt("Please enter a name for the imported scenario:", file.name.replace('.json', ''));
              if (scenarioName) {
                  const now = new Date().toISOString();
                  const newScenario: Scenario = {
                    id: crypto.randomUUID(),
                    name: scenarioName,
                    data: sanitizeAppState({ ...initialAppState, ...importedData }),
                    tags: [],
                    folderId: null,
                    isDeleted: false,
                    createdAt: now,
                    updatedAt: now,
                    isFavorite: false
                  };
                  await storageService.saveScenario(newScenario);
                  await refreshScenarios();
                  setAppState(newScenario.data);
                  setIsLoadModalOpen(false);
                  const note = dedupeNote({ ...initialAppState, ...importedData });
                  if (note) setWarningToast(`Scenario "${scenarioName}" imported.${note}`); else setInfoToast(`Scenario "${scenarioName}" imported and loaded!`);
              }
          } catch (error) {
              console.error("Failed to import scenario:", error);
              alert(`Error importing file: ${error instanceof Error ? error.message : 'Unknown error'}`);
          } finally { if (event.target) event.target.value = ''; }
      };
      reader.readAsText(file);
  };

  const primaryClientEmail = appState.clientEmail;
  const buttonBaseClasses = "p-2 bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md flex items-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--bg-color)] focus:ring-[var(--title-color)]";
  const handleLoginSuccess = () => setIsAuthenticated(true);

  const handleLoadFromSidebar = (data: AppState) => {
    setAppState(data);
    setInfoToast('Scenario loaded successfully!');
  };

  if (!isAuthenticated) return <LoginScreen onLoginSuccess={handleLoginSuccess} />;

  const currentTabLabel = tabs.find(t => t.id === activeTab)?.label || 'General';

  return (
    <div className="min-h-screen text-[var(--text-color)] font-sans print:p-4 print:bg-white print:text-black flex">
      <Sidebar appState={appState} setAppState={setAppState} onLoadScenario={handleLoadFromSidebar} />
      
      <div className="flex-1 p-4 sm:p-8 transition-all duration-300">
        {updateAvailable && (
          <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
            <span><strong>The calculator has been updated.</strong> Refresh to use the latest version. Your work is kept.</span>
            <button onClick={() => { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState)); window.location.reload(); }}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">Refresh now</button>
          </div>
        )}
        <style>{`
        @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .app-header, .app-nav, .no-print { display: none !important; }
            .app-main { padding: 0 !important; margin: 0 !important; background: transparent !important; border: none !important; box-shadow: none !important; }
            .app-main > div { display: none !important; }
            .app-main > div.printable { display: block !important; }
        }
      `}</style>
      
      {infoToast && ( <div className="fixed top-8 right-8 z-50 p-4 rounded-lg text-white font-semibold shadow-2xl bg-green-600 transform transition-all duration-300 translate-x-0 opacity-100 no-print">{infoToast}</div> )}
      {warningToast && ( <div className="fixed top-24 right-8 z-50 p-4 rounded-lg text-white font-semibold shadow-2xl bg-amber-600 no-print animate-fade-in">{warningToast}</div> )}
      <Toast status={uploadStatus} messages={uploadMessages} className="top-20" />

      <div className="hidden print:block">
          <header className="flex items-center justify-between mb-8 pb-4 border-b border-gray-400">
            <CrownLogo className="h-10 w-auto" />
            {primaryClientEmail && <p className="text-lg font-semibold">Client Report: {primaryClientEmail}</p>}
          </header>
      </div>

      <div className="max-w-7xl mx-auto">
        <header className="app-header flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-[var(--border-color)] print:hidden">
          <CrownLogo className="h-14 w-auto" />
          <div className="flex items-center gap-2 overflow-x-auto flex-nowrap py-1 pr-2">
              <button onClick={() => setIsHubSpotImportOpen(true)} title="Fetch from HubSpot" className={`${buttonBaseClasses} bg-orange-50 text-orange-700 border-orange-200`}><CloudDownload className="h-5 w-5"/><span className="text-sm font-black hidden sm:inline uppercase">Fetch from HubSpot</span></button>
              <button onClick={() => setIsMappingOpen(true)} title="Check which HubSpot property each field uses" className={`${buttonBaseClasses} bg-sky-50 text-sky-700 border-sky-200`}><Network className="h-5 w-5"/><span className="text-sm font-black hidden sm:inline uppercase">Check mapping</span></button>
              <button onClick={() => setIsAICommandOpen(true)} title="Ask Mike" className={`${buttonBaseClasses} bg-indigo-50 text-indigo-700 border-indigo-200`}><SparklesIcon className="h-5 w-5"/><span className="text-sm font-black hidden sm:inline uppercase">Ask Mike</span></button>
              <button onClick={handleOpenSaveModal} title="Save Scenario" className={buttonBaseClasses}><SaveIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Save Scenario</span></button>
              <button onClick={() => setIsLoadModalOpen(true)} title="Load Scenarios" className={buttonBaseClasses}><FolderOpenIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Scenarios</span></button>
              <button onClick={handleCreateSnapshot} title="Create Snapshot" className={buttonBaseClasses}><CameraIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Create Snapshot</span></button>
              {snapshot && ( <button onClick={() => setIsRevertModalOpen(true)} title="Revert Changes" className="p-2 bg-yellow-500 text-white dark:text-black hover:bg-yellow-600 rounded-md flex items-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--bg-color)] focus:ring-yellow-500"><UndoIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Revert Changes</span></button> )}
               <button onClick={() => setIsCalculatorOpen(true)} title="Advanced Calculator" className={buttonBaseClasses}><CalculatorIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Calculator</span></button>
               <button onClick={() => setIsNotepadOpen(prev => !prev)} title="Open Notepad" className={buttonBaseClasses}><ClipboardIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Notepad</span></button>
               <button onClick={() => setIsResetModalOpen(true)} title="Start Fresh" className={buttonBaseClasses}><TrashIcon className="h-5 w-5"/><span className="text-sm font-semibold hidden sm:inline">Reset</span></button>
          </div>
        </header>

        <main className="app-container relative bg-[var(--card-bg-color)] backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-2xl border border-[var(--border-color)] print:bg-transparent print:p-0 print:shadow-none print:border-none">
          {(calculations?.crownMoneyLoanCalculation?.errorMessage || calculations?.bankLoanCalculation?.errorMessage) && (
             <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg shadow-sm text-red-800 flex items-start gap-3 no-print animate-fade-in">
                 <div className="mt-0.5">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                         <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                     </svg>
                 </div>
                 <div>
                     <h3 className="text-sm font-bold">Calculation Warning</h3>
                     <p className="text-sm mt-1">{calculations.crownMoneyLoanCalculation?.errorMessage || calculations.bankLoanCalculation?.errorMessage}</p>
                 </div>
             </div>
          )}
          <nav className="app-nav mb-6 print:hidden">
            <div className="border-b border-[var(--border-color)]">
              <div className="-mb-px flex flex-wrap space-x-2 sm:space-x-4 justify-center" aria-label="Tabs">
                {(tabs || []).map((tab) => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`${activeTab === tab.id ? 'border-[var(--title-color)] text-[var(--title-color)]' : 'border-transparent text-[var(--text-color-muted)] hover:border-gray-400 hover:text-[var(--text-color)]'} whitespace-nowrap border-b-2 py-3 px-1 text-sm sm:text-base font-medium transition-colors focus:outline-none`} aria-current={activeTab === tab.id ? 'page' : undefined}>{tab.label}</button>
                ))}
              </div>
            </div>
          </nav>
          
          <div className="app-main mt-4">
             {(tabs || []).map(tab => ( 
                <div key={tab.id} className={`${activeTab === tab.id ? 'active-tab-content' : 'hidden'} ${tab.id === Tab.Reports ? 'printable' : ''}`}>
                    {tab.component}
                    
                    {/* Render Custom Dynamic Sections Added by Mike */}
                    {appState.customSections.filter(s => s.tab === tabs.find(t => t.id === activeTab)?.label || s.tab === 'General').map(section => (
                        <div key={section.id} className="mt-8 animate-fade-in relative group">
                            <Card title={
                                <div className="flex justify-between items-center">
                                    <span>{section.title}</span>
                                    <button onClick={() => removeCustomSection(section.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"><XMarkIcon className="h-5 w-5" /></button>
                                </div>
                            }>
                                <div className="ai-response-content prose prose-slate max-w-none" dangerouslySetInnerHTML={{ __html: section.html }} />
                            </Card>
                        </div>
                    ))}
                </div> 
             ))}
          </div>

          <Assistant appState={appState} calculations={calculations} activeTab={currentTabLabel} />
          <MappingCheck isOpen={isMappingOpen} onClose={() => setIsMappingOpen(false)} appState={appState} surplus={calculations.crownSurplus} results={isMappingOpen ? buildCalcResults(appState, calculations) : undefined} />
          <HubSpotImport
            isOpen={isHubSpotImportOpen}
            onClose={() => setIsHubSpotImportOpen(false)}
            appState={appState}
            setAppState={setAppState}
            onImported={(count) => setInfoToast(`Imported ${count} field${count === 1 ? '' : 's'} from HubSpot`)}
          />
          <AICommandCenter 
            isOpen={isAICommandOpen} 
            onClose={() => setIsAICommandOpen(false)} 
            appState={appState} 
            calculations={calculations} 
            currentTab={currentTabLabel}
            onAddSection={(section) => setAppState(prev => ({...prev, customSections: [...prev.customSections, section]}))}
          />
                    
          <div className="mt-8 pt-4 border-t border-[var(--border-color)] border-dashed text-xs text-[var(--text-color-muted)] print:text-gray-600 print:mt-6 print:pt-4 print:border-t print:border-gray-200">
            <h5 className="font-bold mb-2 text-[var(--text-color)] print:text-black">General Advice Disclaimer:</h5>
            <p className="mb-2">The information and projections provided by this tool are of a general nature only and do not take into account your personal objectives, financial situation, or needs. The results are illustrative estimates based on the data you provide and certain assumptions, which may change over time.</p>
            <p className="mb-2">Before acting on any information or results generated, you should consider whether it is appropriate to your individual circumstances and, where necessary, seek advice from a licensed financial adviser.</p>
            <p>While every effort has been made to ensure accuracy, Crown Money and its representatives make no warranty or representation as to the accuracy or completeness of the projections. Past performance is not indicative of future results.</p>
          </div>
        </main>
        
        <FooterTrustSignals />
      </div>

      <Modal isOpen={isUploadPasswordModalOpen} onClose={() => setIsUploadPasswordModalOpen(false)} title="Enter Password to Upload Record">
        <div className="space-y-4">
            <p className="text-sm text-[var(--text-color-muted)]">Please enter the agent password to proceed with the record upload.</p>
            <div>
                <label className="block text-xs font-medium text-[var(--text-color-muted)] mb-1">Password</label>
                <input type="password" value={uploadPasswordInput} onChange={(e) => setUploadPasswordInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleUploadPasswordSubmit()} className="w-full bg-[var(--input-bg-color)] p-2 rounded-md border border-[var(--input-border-color)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus-color)]" autoFocus />
            </div>
            {uploadPasswordError && ( <p className="text-sm text-red-400">{uploadPasswordError}</p> )}
            <button onClick={handleUploadPasswordSubmit} className="w-full p-2 bg-[var(--button-bg-color)] text-white rounded-md font-semibold hover:bg-[var(--button-bg-hover-color)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--title-color)]">Confirm and Upload</button>
        </div>
      </Modal>

      <Modal isOpen={isCalculatorOpen} onClose={() => setIsCalculatorOpen(false)} title="Advanced Finance Calculator">
        <AdvancedCalculator />
      </Modal>

      <Modal isOpen={isResetModalOpen} onClose={() => setIsResetModalOpen(false)} title="Reset All Data">
          <div className="space-y-6">
            <p className="text-sm text-[var(--text-color-muted)]">Are you sure you want to start fresh? This will clear all your inputs and saved data. This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setIsResetModalOpen(false)} className="px-4 py-2 bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md font-semibold text-center border border-[var(--border-color)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--title-color)]">Cancel</button>
              <button onClick={handleResetApp} className="px-4 py-2 bg-red-600 text-white rounded-md font-semibold hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500">Reset Data</button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={isRevertModalOpen} onClose={() => setIsRevertModalOpen(false)} title="Revert to Snapshot">
          <div className="space-y-6">
            <p className="text-sm text-[var(--text-color-muted)]">Are you sure you want to revert to your last snapshot? All changes made since the snapshot was created will be lost.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setIsRevertModalOpen(false)} className="px-4 py-2 bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md font-semibold text-center border border-[var(--border-color)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--title-color)]">Cancel</button>
              <button onClick={handleRevert} className="px-4 py-2 bg-yellow-600 text-white rounded-md font-semibold hover:bg-yellow-700 transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500">Revert Changes</button>
            </div>
          </div>
        </Modal>

      <Modal isOpen={isSaveModalOpen} onClose={() => setIsSaveModalOpen(false)} title="Save Scenario">
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-color-muted)]">Enter a name to save the current scenario.</p>
          <div>
            <label className="block text-xs font-medium text-[var(--text-color-muted)] mb-1">Scenario Name</label>
            <input type="text" value={scenarioNameInput} onChange={(e) => setScenarioNameInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveScenario()} className="w-full bg-[var(--input-bg-color)] p-2 rounded-md border border-[var(--input-border-color)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus-color)]" autoFocus />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setIsSaveModalOpen(false)} className="px-4 py-2 bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md font-semibold text-center border border-[var(--border-color)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--title-color)]">Cancel</button>
            <button onClick={handleSaveScenario} className="px-4 py-2 bg-[var(--button-bg-color)] text-white rounded-md font-semibold hover:bg-[var(--button-bg-hover-color)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--title-color)]">Save</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isLoadModalOpen} onClose={() => setIsLoadModalOpen(false)} title="Load or Manage Scenarios">
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {savedScenarios.filter(s => !s.isDeleted).length === 0 ? ( <p className="text-center text-sm text-[var(--text-color-muted)] py-8">No saved scenarios yet. Use the "Save" button to create one.</p> ) : (
                  <ul className="space-y-3">
                      {(savedScenarios.filter(s => !s.isDeleted)).map(scenario => (
                          <li key={scenario.id} className="p-3 bg-black/10 dark:bg-white/5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex-grow min-w-0">
                                  <p className="font-semibold text-[var(--text-color)] truncate" title={scenario.name}>{scenario.name}</p>
                                  <p className="text-xs text-[var(--text-color-muted)]">Last modified: {new Date(scenario.updatedAt).toLocaleString()}</p>
                              </div>
                              <div className="flex-shrink-0 flex items-center gap-2 flex-wrap">
                                  <button onClick={() => handleLoadScenario(scenario.id)} className="px-3 py-1 text-sm bg-[var(--button-bg-color)] text-white rounded-md font-semibold hover:bg-[var(--button-bg-hover-color)] transition-colors">Load</button>
                                  <button onClick={() => handleExportScenario(scenario.id)} className="px-3 py-1 text-sm bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md border border-[var(--border-color)] transition-colors flex items-center gap-1.5"><DownloadIcon className="h-4 w-4"/> Export</button>
                                  <button onClick={() => handleDeleteScenario(scenario.id)} className="px-3 py-1 text-sm bg-red-600/20 text-red-400 hover:bg-red-600/40 rounded-md transition-colors">Delete</button>
                              </div>
                          </li>
                      ))}
                  </ul>
              )}
          </div>
          <div className="mt-6 pt-4 border-t border-[var(--border-color)] flex justify-between items-center">
              <p className="text-sm text-[var(--text-color-muted)]">Have a scenario file?</p>
              <input type="file" ref={importFileInputRef} onChange={handleImportFile} accept=".json" className="hidden" />
              <button onClick={handleImportClick} className="px-4 py-2 bg-[var(--card-bg-color)] hover:bg-[var(--input-bg-color)] rounded-md font-semibold text-center border border-[var(--border-color)] transition-colors flex items-center justify-center gap-2"><UploadIcon className="h-5 w-5"/><span>Import Scenario</span></button>
          </div>
      </Modal>
      
      <Notepad isOpen={isNotepadOpen} onClose={() => setIsNotepadOpen(false)} noteKey={appState.clientEmail || 'main_note'} />
      </div>
    </div>
  );
};

export default App;
