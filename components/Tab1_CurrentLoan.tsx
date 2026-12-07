
import FetchedBadge from './common/FetchedBadge';
import { fetchedTitle } from './../services/hubspotImport';
import MapInfo from './common/MapInfo';
import { SCALAR_PROPS } from '../services/hubspotMap';
import React, { useState, useEffect } from 'react';
import { AppState, OtherDebt, Frequency } from '../types';
import Card from './common/Card';
import BufferControl from './BufferControl';
import SliderInput from './common/SliderInput';
import EditableField from './common/EditableField';
import { X } from 'lucide-react';
import { UsersIcon, BanknotesIcon, ChartBarIcon, InfoIcon, PercentIcon } from './common/IconComponents';
import Tooltip from './common/Tooltip';
import { calculatePIPayment, calculateIOPayment } from '../hooks/useMortgageCalculations';
import { useDebounce } from '../hooks/useDebounce';

interface Props {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  calculations: any;
  setWarningToast: (message: string) => void;
}

const DebtConsolidationSection: React.FC<Props> = ({ appState, setAppState }) => {
    const { otherDebts } = appState;

    const handleDebtChange = (id: number, field: keyof OtherDebt, value: any) => {
        setAppState(prev => ({
            ...prev,
            otherDebts: (prev.otherDebts || []).map(debt => debt.id === id ? { ...debt, [field]: value } : debt)
        }));
    };

    const addDebt = () => {
        const newDebt: OtherDebt = {
            id: Date.now(),
            name: 'Car Loan',
            amount: 25000,
            interestRate: 8.5,
            repayment: 500,
            frequency: 'monthly',
            remainingTerm: 5,
        };
        setAppState(prev => ({ ...prev, otherDebts: [...(prev.otherDebts || []), newDebt] }));
    };

    const removeDebt = (id: number) => {
        setAppState(prev => ({ ...prev, otherDebts: (prev.otherDebts || []).filter(debt => debt.id !== id) }));
    };

    const totalConsolidatedDebt = (otherDebts || []).reduce((sum, d) => sum + d.amount, 0);
    const weightedAverageRate = totalConsolidatedDebt > 0 
        ? (otherDebts || []).reduce((sum, d) => sum + (d.interestRate * d.amount), 0) / totalConsolidatedDebt
        : 0;

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
    };

    const inputClasses = "w-full bg-[var(--input-bg-color)] p-2 rounded-md border border-[var(--input-border-color)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus-color)]";
    const selectClasses = `custom-select ${inputClasses}`;

    return (
        <Card title={
            <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                    <span>Other Debts to Consolidate</span>
                    <Tooltip text="Add any other debts you wish to consolidate into the Crown Money scenario. This will have NO IMPACT on the Bank scenario or the Loan Summary on this page.">
                        <InfoIcon className="h-4 w-4 text-[var(--text-color-muted)]"/>
                    </Tooltip>
                </div>
                {totalConsolidatedDebt > 0 && (
                    <div className="text-xs font-bold text-[var(--title-color)] bg-[var(--color-surplus-bg)] px-2 py-1 rounded-full">
                        Total: {formatCurrency(totalConsolidatedDebt)} @ {weightedAverageRate.toFixed(1)}%
                    </div>
                )}
            </div>
        }>
            <div className="space-y-4">
                {(otherDebts || []).length === 0 ? (
                    <div className="text-center py-6 border-2 border-dashed border-[var(--border-color)] rounded-xl opacity-60">
                        <p className="text-sm">No other debts added yet.</p>
                        <button onClick={addDebt} className="mt-2 text-xs font-bold text-[var(--title-color)] hover:underline">+ Add First Debt</button>
                    </div>
                ) : (
                    <>
                        {(otherDebts || []).map(debt => (
                            <div key={debt.id} className="p-4 bg-black/5 dark:bg-white/5 rounded-xl border border-[var(--border-color)] relative space-y-4 transition-all hover:shadow-sm">
                                <button onClick={() => removeDebt(debt.id)} className="absolute top-2 right-2 text-[var(--text-color-muted)] hover:text-red-500 transition-colors p-1">
                                    <X className="h-5 w-5" />
                                </button>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Debt Name</label>
                                        <input type="text" value={debt.name} onChange={e => handleDebtChange(debt.id, 'name', e.target.value)} className={inputClasses} placeholder="e.g., Car Loan"/>
                                    </div>
                                     <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Amount Owing</label>
                                        <input type="number" step="1" value={debt.amount} onChange={e => handleDebtChange(debt.id, 'amount', parseFloat(e.target.value) || 0)} className={inputClasses} placeholder="Amount"/>
                                    </div>
                                </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Interest Rate (%)</label>
                                        <input type="number" step="0.01" value={debt.interestRate} onChange={e => handleDebtChange(debt.id, 'interestRate', parseFloat(e.target.value) || 0)} className={inputClasses}/>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Remaining Term (Years)</label>
                                        <input type="number" step="1" value={debt.remainingTerm} onChange={e => handleDebtChange(debt.id, 'remainingTerm', parseFloat(e.target.value) || 0)} className={inputClasses}/>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                   <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Repayment</label>
                                        <input type="number" step="1" value={debt.repayment} onChange={e => handleDebtChange(debt.id, 'repayment', parseFloat(e.target.value) || 0)} className={inputClasses}/>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-color-muted)] mb-1">Frequency</label>
                                        <select value={debt.frequency} onChange={e => handleDebtChange(debt.id, 'frequency', e.target.value)} className={selectClasses}>
                                            <option value="weekly">Weekly</option>
                                            <option value="fortnightly">Fortnightly</option>
                                            <option value="monthly">Monthly</option>
                                            <option value="quarterly">Quarterly</option>
                                            <option value="annually">Annually</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <button onClick={addDebt} className="w-full py-2 border-2 border-dashed border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-color-muted)] hover:border-[var(--title-color)] hover:text-[var(--title-color)] transition-all">
                            + Add Another Debt
                        </button>
                    </>
                )}
            </div>
        </Card>
    );
};


const Tab1_CurrentLoan: React.FC<Props> = ({ appState, setAppState, calculations, setWarningToast }) => {
  const { loan, people } = appState;
  const { bankLoanCalculation } = calculations;

  const [repaymentInput, setRepaymentInput] = useState(String(loan.repayment));
  const debouncedLoan = useDebounce(loan, 500);

  const formatCurrency = (value: number) => {
    if (isNaN(value) || !isFinite(value)) return 'N/A';
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
  }

  const handleLoanChange = (field: keyof typeof loan, value: any) => {
    let updates: Partial<typeof loan> = { [field]: value };
    
    // Safety Logic: Predict if new values will make loan unpayable
    const nextRate = field === 'interestRate' ? value : loan.interestRate;
    const nextAmount = field === 'amount' ? value : loan.amount;
    const nextOffset = field === 'offsetBalance' ? value : (loan.offsetBalance || 0);
    const nextFrequency = field === 'frequency' ? value : loan.frequency;
    
    // Use the *new* repayment if it's being updated, otherwise current
    let nextRepayment = field === 'repayment' ? value : loan.repayment;

    const netLoan = Math.max(0, nextAmount - nextOffset);
    
    if (netLoan > 0) {
        // Calculate minimum IO repayment based on the PREDICTED state
        const minRepayment = calculateIOPayment(netLoan, nextRate, nextFrequency);
        
        // If the new/current repayment is less than minimum required to cover interest
        if (nextRepayment < minRepayment) {
            // Auto-correct repayment to minimum + buffer
            const adjustedRepayment = Math.ceil(minRepayment);
            updates.repayment = adjustedRepayment;
            
            // Update local input state so UI reflects the jump immediately
            setRepaymentInput(String(adjustedRepayment));
            
            // Only show toast if we are forcing a change that wasn't the user's direct input (e.g. rate change forced repayment up)
            // or if user entered a too-low repayment
            setWarningToast(`Repayment adjusted to ${formatCurrency(adjustedRepayment)} to cover interest at ${nextRate}%.`);
        }
    }

    setAppState(prev => ({ ...prev, loan: { ...prev.loan, ...updates } }));
  };

  const handlePersonChange = (index: number, field: keyof typeof people[0], value: any) => {
    let processedValue = value;
    if (field === 'age') {
        processedValue = parseInt(value, 10) || 0;
    }

    setAppState(prev => {
        const newPeople = [...prev.people];
        const personToUpdate = newPeople[index];
        newPeople[index] = { ...personToUpdate, [field]: processedValue };
        
        let newIncomes = prev.incomes;

        // If name changes, try to sync with the corresponding income
        if (field === 'name') {
            const newName = String(processedValue);
            // Find income with matching ID
            const incomeIndex = newIncomes.findIndex(inc => inc.id === personToUpdate.id);
            
            if (incomeIndex !== -1) {
                newIncomes = [...newIncomes];
                const possessiveName = newName.trim().endsWith('s') ? `${newName}' Income` : `${newName}'s Income`;
                newIncomes[incomeIndex] = {
                    ...newIncomes[incomeIndex],
                    name: possessiveName
                };
            }
        }
        
        return { ...prev, people: newPeople, incomes: newIncomes };
    });
  };

  const toggleBorrowers = () => {
    setAppState(prev => {
      if (prev.people.length > 1) {
        // Switch to one borrower: Remove the last person
        const personToRemove = prev.people[prev.people.length - 1];
        const newPeople = prev.people.slice(0, prev.people.length - 1);
        
        // Remove the linked income
        const newIncomes = prev.incomes.filter(inc => inc.id !== personToRemove.id);

        return { ...prev, people: newPeople, incomes: newIncomes };
      } else {
        // Switch to two borrowers
        const newId = Date.now();
        const currentPeople = prev.people.length > 0 ? [...prev.people] : [{ id: 1, name: 'Person 1', age: 35 }];
        const newPerson = { id: newId, name: 'Person 2', age: 34 };
        
        // Add linked income
        const newIncome = { 
            id: newId, 
            name: "Person 2's Income", 
            amount: 4000, 
            frequency: 'monthly' as const 
        };

        return {
          ...prev,
          people: [...currentPeople, newPerson],
          incomes: [...prev.incomes, newIncome]
        };
      }
    });
  };

  const netLoanAmount = Math.max(0, loan.amount - (loan.offsetBalance || 0));
  const lvr = loan.propertyValue > 0 ? (loan.amount / loan.propertyValue) * 100 : 0;
  
  useEffect(() => {
    setRepaymentInput(String(loan.repayment));
  }, [loan.repayment]);

  const handleRepaymentBlur = () => {
    const numericValue = parseFloat(repaymentInput);
    
    if (repaymentInput.trim() === '' || isNaN(numericValue)) {
      setRepaymentInput(String(loan.repayment)); // Reset to last known good value
      return;
    }
    
    // Pass to main handler which contains safety logic
    handleLoanChange('repayment', numericValue);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
      {/* Left Column: Inputs */}
      <div className="flex flex-col gap-6">
        <Card title={
            <EditableField
                label="Primary Property Name"
                value={loan.propertyName || 'Primary Property'}
                onSave={val => handleLoanChange('propertyName', val)}
                inputClassName="text-lg font-bold text-[var(--title-color)]"
                valueClassName="text-lg font-bold text-[var(--title-color)]"
            />
        }>
          <div className="space-y-6">
            <SliderInput label="Property Value" badge={<><MapInfo props={SCALAR_PROPS.propertyValue} label="Property value" /><FetchedBadge title={fetchedTitle(appState, 'propertyValue', loan.propertyValue)} /></>} value={loan.propertyValue} onChange={val => handleLoanChange('propertyValue', val)} min={100000} max={10000000} step={10000} unit="$" />
            <SliderInput label="Loan Amount" badge={<><MapInfo props={SCALAR_PROPS.loanAmount} label="Loan amount" /><FetchedBadge title={fetchedTitle(appState, 'loanAmount', loan.amount)} /></>} value={loan.amount} onChange={val => handleLoanChange('amount', val)} min={50000} max={5000000} step={1000} unit="$" />
            <SliderInput label="Offset Balance" badge={<><MapInfo props={SCALAR_PROPS.offset} label="Offset balance" /><FetchedBadge title={fetchedTitle(appState, 'offset', loan.offsetBalance)} /></>} value={loan.offsetBalance || 0} onChange={val => handleLoanChange('offsetBalance', val)} min={0} max={loan.amount} step={1000} unit="$" />
            <div className="text-right -mt-4 text-sm text-[var(--text-color-muted)] print:hidden flex items-center justify-end gap-1">
              <span>Net Loan Amount:</span>
              <span className="font-bold text-[var(--text-color)]">{formatCurrency(netLoanAmount)}</span>
              <Tooltip text="This is the actual amount you're paying interest on (Loan Amount - Offset Balance).">
                  <InfoIcon className="h-4 w-4"/>
              </Tooltip>
            </div>
            <SliderInput label="Interest Rate" badge={<><MapInfo props={SCALAR_PROPS.rate} label="Interest rate" /><FetchedBadge title={fetchedTitle(appState, 'rate', loan.interestRate)} /></>} value={loan.interestRate} onChange={val => handleLoanChange('interestRate', val)} min={1} max={15} step={0.05} unit="%" />
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-color)]">Repayments<MapInfo props={SCALAR_PROPS.repayment} label="Repayments" /><FetchedBadge title={fetchedTitle(appState, 'repayment', loan.repayment)} /></label>
                <div className="hidden print:block text-sm text-black font-medium">
                    {formatCurrency(loan.repayment)} / {loan.frequency}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <div className="relative flex-grow">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[var(--text-color-muted)]">$</span>
                  <input 
                    type="text" 
                    value={repaymentInput} 
                    onChange={e => setRepaymentInput(e.target.value.replace(/[^0-9]/g, ''))}
                    onBlur={handleRepaymentBlur}
                    className="w-full bg-[var(--input-bg-color)] p-2 pl-7 rounded-md border border-[var(--input-border-color)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus-color)]" 
                  />
                </div>
                <select value={loan.frequency} onChange={e => handleLoanChange('frequency', e.target.value)} className="custom-select bg-[var(--input-bg-color)] p-2 rounded-md border border-[var(--input-border-color)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus-color)]">
                  <option value="weekly">Weekly</option>
                  <option value="fortnightly">Fortnightly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
          </div>
        </Card>
        
        <DebtConsolidationSection appState={appState} setAppState={setAppState} calculations={calculations} setWarningToast={setWarningToast} />
        <Card title="Emergency buffer (added to the new Crown loan)">
            <BufferControl appState={appState} setAppState={setAppState} />
        </Card>
      </div>

      {/* Right Column: People & Summary */}
      <div className="flex flex-col gap-6">
        <Card title={
            <div className="flex justify-between items-center">
                <span>Borrowers</span>
                <button onClick={toggleBorrowers} className="text-xs px-2 py-1 bg-[var(--input-bg-color)] hover:bg-[var(--button-bg-color)] hover:text-white rounded border border-[var(--input-border-color)] transition-colors print:hidden">
                    {people.length > 1 ? 'Switch to Single' : 'Switch to Couple'}
                </button>
            </div>
        }>
          <div className="space-y-4">
            {(people || []).map((person, index) => (
              <div key={person.id} className="flex gap-4 items-center">
                <div className="p-3 bg-[var(--input-bg-color)] rounded-full text-[var(--title-color)]">
                    <UsersIcon className="h-6 w-6"/>
                </div>
                <div className="flex-grow space-y-2">
                    <FetchedBadge title={fetchedTitle(appState, index === 0 ? 'p1name' : 'p2name', person.name)} />
                    <input 
                        type="text" 
                        value={person.name} 
                        onChange={e => handlePersonChange(index, 'name', e.target.value)}
                        className="w-full bg-transparent border-b border-[var(--input-border-color)] focus:border-[var(--input-border-focus-color)] focus:outline-none px-1 py-0.5 text-[var(--text-color)] font-medium placeholder-[var(--text-color-muted)]"
                        placeholder="Name"
                    />
                    <div className="flex items-center gap-2">
                        <label className="text-sm text-[var(--text-color-muted)]">Age:</label>
                        <MapInfo props={index < 2 ? SCALAR_PROPS[index === 0 ? 'p1age' : 'p2age'] : null} label="Age" />
                        <FetchedBadge title={fetchedTitle(appState, index === 0 ? 'p1age' : 'p2age', person.age)} className="order-last" />
                        <input 
                            type="number" 
                            value={person.age} 
                            onChange={e => handlePersonChange(index, 'age', e.target.value)}
                            className="w-16 bg-[var(--input-bg-color)] rounded px-2 py-1 text-sm border border-[var(--input-border-color)] focus:outline-none focus:ring-1 focus:ring-[var(--input-border-focus-color)]"
                        />
                    </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Loan Summary">
            <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 bg-black/10 dark:bg-white/5 rounded-lg flex flex-col justify-center items-center">
                    <BanknotesIcon className="h-8 w-8 mb-2 text-[var(--chart-color-bank)]"/>
                    <h4 className="text-sm text-[var(--text-color-muted)] flex items-center justify-center gap-1">Total Interest
                        <Tooltip text="The total sum of interest you will pay to the bank over the lifetime of the loan, assuming interest rates and repayments remain the same.">
                            <InfoIcon className="h-4 w-4 cursor-pointer"/>
                        </Tooltip>
                    </h4>
                    <p className="text-xl font-bold text-[var(--text-color)]">
                        {formatCurrency(bankLoanCalculation.totalInterest)}
                    </p>
                </div>
                <div className="p-4 bg-black/10 dark:bg-white/5 rounded-lg flex flex-col justify-center items-center">
                    <ChartBarIcon className="h-8 w-8 mb-2 text-[var(--chart-color-interest)]"/>
                    <h4 className="text-sm text-[var(--text-color-muted)] flex items-center justify-center gap-1">LVR
                        <Tooltip text="Loan-to-Value Ratio: The percentage of your property's value that is mortgaged. LVR over 80% usually incurs Lenders Mortgage Insurance.">
                            <InfoIcon className="h-4 w-4 cursor-pointer"/>
                        </Tooltip>
                    </h4>
                    <p className={`text-xl font-bold ${lvr > 80 ? 'text-red-400' : 'text-[var(--text-color)]'}`}>
                        {lvr.toFixed(1)}%
                    </p>
                </div>
                <div className="col-span-2 p-4 bg-black/10 dark:bg-white/5 rounded-lg">
                    <h4 className="text-sm text-[var(--text-color-muted)] mb-1 flex items-center justify-center gap-1">Estimated Payoff Time (Bank Scenario)
                        <Tooltip text="Calculated by dynamically amortising your Net Loan Amount with your entered Interest Rate and Repayments until the balance is zero.">
                            <InfoIcon className="h-4 w-4 cursor-pointer"/>
                        </Tooltip>
                    </h4>
                    <p className="text-3xl font-bold text-[var(--chart-color-bank)]">
                        {bankLoanCalculation.termInYears === Infinity ? 'Never' : `${bankLoanCalculation.termInYears.toFixed(1)} Years`}
                    </p>
                    {bankLoanCalculation.termInYears === Infinity && (
                        <p className="text-xs text-red-400 mt-1">Repayments do not cover interest.</p>
                    )}
                </div>
            </div>
        </Card>
      </div>
    </div>
  );
};

export default Tab1_CurrentLoan;
