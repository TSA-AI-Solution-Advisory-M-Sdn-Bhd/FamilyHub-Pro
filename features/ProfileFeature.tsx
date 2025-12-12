import React, { useState, useEffect } from 'react';
import { UserProfile, Bill, AppSettings, Reminder } from '../types';
import { User, Wallet, Target, Bot, ChevronRight, TrendingUp, Globe } from 'lucide-react';
import PersonalAssistantWidget from '../components/PersonalAssistantWidget';
import { WORLD_LANGUAGES } from '../constants';

interface ProfileFeatureProps {
    profile: UserProfile;
    onUpdateProfile: (p: UserProfile) => void;
    onAIRequest: (mode: 'personal') => void;
    bills: Bill[];
    settings: AppSettings;
    onAddBill: (bill: Bill) => void;
    onAddReminder: (reminder: Reminder) => void;
    currentPropertyId: string;
}

const ProfileFeature: React.FC<ProfileFeatureProps> = ({ 
    profile, 
    onUpdateProfile, 
    onAIRequest, 
    bills, 
    settings,
    onAddBill,
    onAddReminder,
    currentPropertyId
}) => {
    const [isEditing, setIsEditing] = useState(false);
    
    // Use string state for inputs to allow empty values (deleting 0)
    const [incomeInput, setIncomeInput] = useState(profile.monthlyIncome.toString());
    const [targetInput, setTargetInput] = useState(profile.monthlyExpenseTarget.toString());
    const [nameInput, setNameInput] = useState(profile.name);
    const [languageInput, setLanguageInput] = useState<string>(profile.language || 'en');

    useEffect(() => {
        // Sync state when profile prop changes (e.g. initial load)
        setIncomeInput(profile.monthlyIncome.toString());
        setTargetInput(profile.monthlyExpenseTarget.toString());
        setNameInput(profile.name);
        setLanguageInput(profile.language || 'en');
    }, [profile]);

    const personalBills = bills.filter(b => b.category === 'personal');
    const totalPersonalExpense = personalBills.reduce((acc, b) => acc + b.amount, 0);
    const currentTarget = parseFloat(targetInput) || 1; // Avoid division by zero
    const progress = Math.min((totalPersonalExpense / currentTarget) * 100, 100);

    const handleSave = () => {
        onUpdateProfile({
            ...profile,
            name: nameInput,
            monthlyIncome: parseFloat(incomeInput) || 0,
            monthlyExpenseTarget: parseFloat(targetInput) || 0,
            language: languageInput
        });
        setIsEditing(false);
    };

    const currencySymbol = settings.currency === 'USD' ? '$' : settings.currency === 'CNY' ? '¥' : settings.currency === 'EUR' ? '€' : settings.currency === 'GBP' ? '£' : '¥';
    // Better handling for the user profile stat card currency display if needed, but for now using app setting default

    return (
        <div className="p-4 pb-24 space-y-6 animate-fadeIn bg-slate-50 min-h-screen relative">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">My Profile</h2>
                <button 
                    onClick={() => {
                        if (isEditing) handleSave();
                        else setIsEditing(true);
                    }}
                    className="text-sm font-medium text-indigo-600"
                >
                    {isEditing ? 'Save' : 'Edit'}
                </button>
            </div>

            {/* Profile Card */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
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
                    <p className="text-xs text-slate-500">Family Member</p>
                </div>
            </div>

            {/* Language Settings (Only visible in Edit or if needed) */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center space-x-2 mb-2 text-slate-500">
                    <Globe size={16} />
                    <span className="text-xs font-medium">Preferred Language</span>
                </div>
                {isEditing ? (
                    <select 
                        value={languageInput}
                        onChange={(e) => setLanguageInput(e.target.value)}
                        className="w-full bg-slate-50 p-2 rounded-lg text-sm font-bold border border-indigo-100 outline-none"
                    >
                        {WORLD_LANGUAGES.map(lang => (
                            <option key={lang.code} value={lang.code}>{lang.name}</option>
                        ))}
                    </select>
                ) : (
                    <p className="font-bold text-slate-800">
                        {WORLD_LANGUAGES.find(l => l.code === languageInput)?.name || languageInput}
                    </p>
                )}
            </div>

            {/* Financial Stats */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center space-x-2 mb-2 text-slate-500">
                        <Wallet size={16} />
                        <span className="text-xs font-medium">Monthly Income</span>
                    </div>
                    {isEditing ? (
                        <input 
                            type="number" 
                            value={incomeInput}
                            onChange={(e) => setIncomeInput(e.target.value)}
                            className="w-full bg-slate-50 p-2 rounded-lg text-lg font-bold border border-indigo-100 focus:ring-2 focus:ring-indigo-200 outline-none"
                            placeholder="0"
                        />
                    ) : (
                        <p className="text-xl font-bold text-slate-800">{currencySymbol}{parseFloat(incomeInput) || 0}</p>
                    )}
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center space-x-2 mb-2 text-slate-500">
                        <Target size={16} />
                        <span className="text-xs font-medium">Expense Target</span>
                    </div>
                     {isEditing ? (
                        <input 
                            type="number" 
                            value={targetInput}
                            onChange={(e) => setTargetInput(e.target.value)}
                            className="w-full bg-slate-50 p-2 rounded-lg text-lg font-bold border border-indigo-100 focus:ring-2 focus:ring-indigo-200 outline-none"
                            placeholder="0"
                        />
                    ) : (
                        <p className="text-xl font-bold text-slate-800">{currencySymbol}{parseFloat(targetInput) || 0}</p>
                    )}
                </div>
            </div>

            {/* Expense Progress */}
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-end mb-2">
                    <h4 className="font-bold text-slate-800">Personal Expense Progress</h4>
                    <span className="text-xs font-medium text-slate-500">{currencySymbol}{totalPersonalExpense} / {currencySymbol}{parseFloat(targetInput) || 0}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                        className={`h-full rounded-full transition-all duration-500 ${progress > 90 ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Based on this month's personal bills</p>
            </div>

            {/* AI Financial Planner Entry */}
            <div 
                onClick={() => onAIRequest('personal')}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 p-1 rounded-3xl cursor-pointer shadow-lg shadow-indigo-200 active:scale-[0.98] transition-transform"
            >
                <div className="bg-slate-900/10 backdrop-blur-sm p-5 rounded-[22px] flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white">
                            <Bot size={20} />
                        </div>
                        <div className="text-white">
                            <h4 className="font-bold">AI Personal Financial Advisor</h4>
                            <p className="text-xs opacity-80">Analyze income/expense, plan savings</p>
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