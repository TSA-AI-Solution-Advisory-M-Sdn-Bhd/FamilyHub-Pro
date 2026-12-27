import React, { useState, useEffect } from 'react';
import { UserProfile, Bill, AppSettings, IncomeData, Reminder } from '../types';
import { Bot, ChevronRight } from 'lucide-react';
import PersonalAssistantWidget from '../components/PersonalAssistantWidget';
import MoneyCard from '../components/income/MoneyCard';
import LanguageSelect from '../components/LanguageSelect';
import RateNote from '../components/RateNote';
import { monthlyTotals } from '../services/income';
import { formatMoney, sumIn, useRates } from '../services/rates';
import { t } from '../services/i18n';

interface ProfileFeatureProps {
    profile: UserProfile;
    onUpdateProfile: (p: UserProfile) => void;
    onAIRequest: () => void;
    bills: Bill[];
    settings: AppSettings;
    onAddBill: (bill: Bill) => void;
    onAddReminder: (reminder: Reminder) => void;
    currentPropertyId: string;
    income: IncomeData;
    onChangeIncome: (income: IncomeData) => void;
    onOpenSettings: () => void;
    onOpenTax: () => void;
    onChangeLanguage: (code: string) => void;
}

const ProfileFeature: React.FC<ProfileFeatureProps> = ({ 
    profile, 
    onUpdateProfile, 
    onAIRequest, 
    bills, 
    settings,
    onAddBill,
    onAddReminder,
    currentPropertyId,
    income,
    onChangeIncome,
    onOpenSettings,
    onOpenTax,
    onChangeLanguage
}) => {
    const [isEditing, setIsEditing] = useState(false);
    
    const [nameInput, setNameInput] = useState(profile.name);

    useEffect(() => {
        // Sync state when profile prop changes (e.g. initial load)
        setNameInput(profile.name);
    }, [profile.name]);

    const month = new Date().toLocaleDateString('en-CA').slice(0, 7); // YYYY-MM in local time
    const monthBills = bills.filter(b => b.category === 'personal' && b.dueDate.startsWith(month));
    const rates = useRates(monthBills.some(b => b.currency !== settings.currency));
    const spent = sumIn(rates, monthBills, settings.currency);
    const target = monthlyTotals(rates, income, profile, settings.currency).target.amount;
    const progress = target > 0 ? Math.min((spent.amount / target) * 100, 100) : 0;
    const money = (amount: number) => formatMoney({ amount: Math.round(amount * 100) / 100, currency: settings.currency });

    const handleSave = () => {
        onUpdateProfile({
            ...profile,
            name: nameInput
        });
        setIsEditing(false);
    };

    return (
        <div className="p-4 pb-24 lg:p-8 space-y-6 max-w-3xl mx-auto">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">{t('My Profile')}</h2>
                <button 
                    onClick={() => {
                        if (isEditing) handleSave();
                        else setIsEditing(true);
                    }}
                    className="text-sm font-medium text-indigo-700"
                >
                    {isEditing ? t('Save') : t('Edit name')}
                </button>
            </div>

            {/* Profile Card */}
            <div className="glass p-6 rounded-3xl flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-emerald-200">
                    {nameInput.charAt(0)}
                </div>
                <div className="flex-1">
                    {isEditing ? (
                        <input 
                            type="text" 
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            className="text-lg font-bold text-slate-800 border-b border-slate-300 outline-none w-full bg-transparent"
                        />
                    ) : (
                        <h3 className="text-lg font-bold text-slate-800">{nameInput}</h3>
                    )}
                </div>
            </div>

            <div className="glass p-4 rounded-2xl flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-700">{t('Language')}</span>
                <LanguageSelect value={settings.language} onChange={onChangeLanguage} />
            </div>

            <MoneyCard
                profile={profile}
                settings={settings}
                income={income}
                onUpdateProfile={onUpdateProfile}
                onChangeIncome={onChangeIncome}
                onOpenSettings={onOpenSettings}
                onOpenTax={onOpenTax}
            />

            {/* Expense Progress */}
            <div className="glass p-5 rounded-3xl">
                <div className="flex flex-wrap justify-between items-end gap-x-4 gap-y-1 mb-2">
                    <h4 className="font-bold text-slate-800">{t('Personal spending this month')}</h4>
                    <span className="text-xs font-medium text-slate-600 tabular-nums">
                        {target > 0 ? t('{done} of {total}', { done: money(spent.amount), total: money(target) }) : money(spent.amount)}
                    </span>
                </div>
                <div className="h-3 glass-inset rounded-full overflow-hidden">
                    <div 
                        className={`h-full rounded-full transition-all duration-500 ${progress > 90 ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
                <p className="text-xs text-slate-600 mt-2">{t('From your personal bills due this month.')}</p>
                <RateNote total={spent} className="text-xs text-slate-600 mt-1" />
            </div>

            {/* AI Financial Planner Entry */}
            <div 
                onClick={onAIRequest}
                className="glass-tint rounded-3xl cursor-pointer active:scale-[0.98] transition-transform"
            >
                <div className="p-5 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white">
                            <Bot size={20} />
                        </div>
                        <div className="text-white">
                            <h4 className="font-bold">{t('AI Personal Financial Advisor')}</h4>
                            <p className="text-xs opacity-80">{t('Analyze income/expense, plan savings')}</p>
                        </div>
                    </div>
                    <ChevronRight className="text-white" />
                </div>
            </div>

            {/* Personal Assistant Widget */}
            <PersonalAssistantWidget 
                onAddBill={onAddBill} 
                onAddReminder={onAddReminder} 
                currentPropertyId={currentPropertyId} 
                settings={settings}
            />
        </div>
    );
};

export default ProfileFeature;