
import React, { useState, useEffect } from 'react';
import { UserProfile, Bill, AppSettings, Reminder } from '../types';
import { User, Wallet, Target, Bot, ChevronRight, TrendingUp, Globe, Crown, CheckCircle2 } from 'lucide-react';
import PersonalAssistantWidget from '../components/PersonalAssistantWidget';
import { WORLD_LANGUAGES, getCurrencySymbol } from '../constants';
import Modal from '../components/Modal';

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
    const [isSubModalOpen, setIsSubModalOpen] = useState(false);
    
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

    const handleSubscribe = (plan: 'monthly' | 'yearly') => {
        // Mock Payment Processing
        const expiry = new Date();
        if (plan === 'monthly') expiry.setMonth(expiry.getMonth() + 1);
        else expiry.setFullYear(expiry.getFullYear() + 1);

        onUpdateProfile({
            ...profile,
            isPro: true,
            subscriptionPlan: plan,
            subscriptionExpiry: expiry.toISOString().split('T')[0]
        });
        setIsSubModalOpen(false);
        alert(`Successfully subscribed to ${plan} plan! You can now invite family members.`);
    };

    // Correctly get currency symbol based on global settings
    const currencySymbol = getCurrencySymbol(settings.currency);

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
                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            {nameInput}
                            {profile.isPro && <Crown size={16} className="text-amber-500 fill-amber-500" />}
                        </h3>
                    )}
                    <p className="text-xs text-slate-500">{profile.isPro ? `${profile.subscriptionPlan === 'monthly' ? 'Monthly' : 'Yearly'} Member` : 'Free User'}</p>
                </div>
            </div>

            {/* Subscription Banner */}
            {!profile.isPro ? (
                 <div 
                    onClick={() => setIsSubModalOpen(true)}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 p-4 rounded-2xl text-white shadow-lg shadow-orange-200 cursor-pointer hover:scale-[1.01] transition-transform"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/20 p-2 rounded-lg">
                                <Crown size={20} className="text-white" />
                            </div>
                            <div>
                                <h4 className="font-bold">Upgrade to Family Plan</h4>
                                <p className="text-[10px] opacity-90">Invite Parents, Kids & Spouse</p>
                            </div>
                        </div>
                        <ChevronRight />
                    </div>
                </div>
            ) : (
                <div className="bg-slate-900 text-slate-300 p-4 rounded-2xl text-xs flex justify-between items-center">
                    <span>Family Plan Active</span>
                    <span>Expires: {profile.subscriptionExpiry}</span>
                </div>
            )}

            {/* Language Settings */}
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

            {/* Subscription Modal */}
            <Modal isOpen={isSubModalOpen} onClose={() => setIsSubModalOpen(false)} title="Family Plan Subscription">
                <div className="space-y-4">
                    <div className="text-center mb-6">
                        <div className="inline-block p-4 rounded-full bg-amber-100 text-amber-500 mb-2">
                            <Crown size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Unlock Family Features</h3>
                        <p className="text-sm text-slate-500 mt-1">Share calendars, manage bills together, and add Parents, Kids & Spouse.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div onClick={() => handleSubscribe('monthly')} className="border-2 border-slate-100 hover:border-indigo-500 rounded-2xl p-4 cursor-pointer transition-colors text-center">
                            <div className="text-lg font-bold text-slate-800">$4.99</div>
                            <div className="text-xs text-slate-500">/ Month</div>
                        </div>
                        <div onClick={() => handleSubscribe('yearly')} className="border-2 border-indigo-500 bg-indigo-50 rounded-2xl p-4 cursor-pointer transition-colors text-center relative overflow-hidden">
                            <div className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 absolute top-0 right-0 rounded-bl-lg">SAVE 20%</div>
                            <div className="text-lg font-bold text-indigo-900">$49.99</div>
                            <div className="text-xs text-indigo-600">/ Year</div>
                        </div>
                    </div>

                    <div className="space-y-2 mt-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                            <CheckCircle2 size={16} className="text-green-500" />
                            <span>Unlimited Family Members</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                            <CheckCircle2 size={16} className="text-green-500" />
                            <span>Shared Family Calendar</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                            <CheckCircle2 size={16} className="text-green-500" />
                            <span>Advanced AI Financial Reports</span>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default ProfileFeature;
