import React from 'react';
import { Property, Reminder, Bill, ViewState, UserProfile, AppSettings } from '../types';
import { MapPin, Bell, Zap, TrendingUp, User, PieChart, Stethoscope, GraduationCap, CheckCircle2, UsersRound, Landmark } from 'lucide-react';
import PersonalAssistantWidget from '../components/PersonalAssistantWidget';
import { meetingYear } from '../services/meeting/model';
import LanguageSelect from '../components/LanguageSelect';
import { t, tName } from '../services/i18n';

interface DashboardProps {
  properties: Property[];
  currentPropertyId: string;
  onPropertyChange: (id: string) => void;
  reminders: Reminder[];
  bills: Bill[];
  onChangeView: (view: ViewState) => void;
  userProfile: UserProfile;
  onAddBill: (bill: Bill) => void;
  onAddReminder: (reminder: Reminder) => void;
  settings: AppSettings;
  onChangeLanguage: (code: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({
  properties,
  currentPropertyId,
  onPropertyChange,
  reminders,
  bills,
  onChangeView,
  userProfile,
  onAddBill,
  onAddReminder,
  settings,
  onChangeLanguage
}) => {
  const currentProperty = properties.find(p => p.id === currentPropertyId);
  
  // Get Today's Date in Local Time (YYYY-MM-DD)
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // Filter reminders by current property AND today's date
  const todaysReminders = reminders
    .filter(r => r.propertyId === currentPropertyId && !r.completed && r.date === todayStr)
    .sort((a, b) => a.time.localeCompare(b.time));
    
  const unpaidBills = bills.filter(b => b.propertyId === currentPropertyId && !b.isPaid && b.category === 'family');

  const getReminderIcon = (type: string) => {
      if (type === 'Medical') return <Stethoscope size={16} className="text-red-500" />;
      if (type === 'Tutoring') return <GraduationCap size={16} className="text-blue-500" />;
      return <Bell size={16} className="text-slate-600" />;
  };

  const getReminderStyle = (type: string) => {
      if (type === 'Medical') return 'glass border-l-4 border-l-red-400';
      if (type === 'Tutoring') return 'glass border-l-4 border-l-blue-400';
      return 'glass border-l-4 border-l-amber-400';
  };

  return (
    <div className="p-4 pb-24 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Property Selector Header */}
      <header className="flex justify-between items-center gap-3 glass p-4 rounded-2xl">
        <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-indigo-100 flex-shrink-0">
                {currentProperty?.imageUrl ? (
                    <img src={currentProperty.imageUrl} alt={tName(currentProperty.name)} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <MapPin className="text-indigo-600" size={20} />
                    </div>
                )}
            </div>
            <div className="min-w-0">
                <p className="text-xs text-slate-600 font-medium">{t('Property')}</p>
                <select 
                    value={currentPropertyId}
                    onChange={(e) => onPropertyChange(e.target.value)}
                    className="text-sm font-bold text-slate-800 bg-transparent outline-none cursor-pointer w-full sm:max-w-xs truncate"
                >
                    {properties.map(p => (
                        <option key={p.id} value={p.id}>{tName(p.name)}</option>
                    ))}
                </select>
            </div>
        </div>
        
        <div className="flex items-center space-x-3 shrink-0">
             {/* The desktop sidebar has its own */}
             <LanguageSelect value={settings.language} onChange={onChangeLanguage} small className="lg:hidden" />
             <button 
                onClick={() => onChangeView(ViewState.PROFILE)}
                aria-label={t('My profile')}
                className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-200 transition-colors"
            >
                <PieChart size={16} className="text-emerald-600" />
            </button>
            <button 
                onClick={() => onChangeView(ViewState.ADMIN)}
                aria-label={t('Admin')}
                className="w-8 h-8 glass-inset rounded-full flex items-center justify-center cursor-pointer hover:bg-indigo-100 transition-colors"
            >
                <User size={16} className="text-slate-600 hover:text-indigo-600" />
            </button>
        </div>
      </header>

      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-8">
      <div className="space-y-6 lg:col-span-2">

      {/* Quick Actions / Stats */}
      <div className="grid grid-cols-2 gap-4">
        <button onClick={() => onChangeView(ViewState.BILLS)} className="text-left glass-tint p-4 rounded-2xl cursor-pointer hover:scale-[1.02] transition-transform">
            <div className="flex justify-between items-start mb-2">
                <Zap className="opacity-80" size={20} />
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{t('Pending')}</span>
            </div>
            <h3 className="text-2xl font-bold">{unpaidBills.length}</h3>
            <p className="text-xs opacity-90">{t('Unpaid Family Bills')}</p>
        </button>
        <button onClick={() => onChangeView(ViewState.SUBSCRIPTIONS)} className="text-left glass p-4 rounded-2xl cursor-pointer hover:bg-white/75 transition-colors">
            <div className="flex justify-between items-start mb-2">
                <TrendingUp className="text-emerald-500" size={20} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800">{t('Subs')}</h3>
            <p className="text-xs text-slate-600">{t('Manage All')}</p>
        </button>
        <button onClick={() => onChangeView(ViewState.MEETING)} className="text-left glass p-4 rounded-2xl cursor-pointer hover:bg-white/75 transition-colors">
            <UsersRound className="text-indigo-600 mb-2" size={20} />
            <h3 className="text-2xl font-bold text-slate-800">{t('Meeting')}</h3>
            <p className="text-xs text-slate-600">{t('Look back on {year}, plan {next}', { year: meetingYear(), next: meetingYear() + 1 })}</p>
        </button>
        <button onClick={() => onChangeView(ViewState.TAX)} className="text-left glass p-4 rounded-2xl cursor-pointer hover:bg-white/75 transition-colors">
            <Landmark className="text-indigo-600 mb-2" size={20} />
            <h3 className="text-2xl font-bold text-slate-800">{t('Tax')}</h3>
            <p className="text-xs text-slate-600">{t('Malaysian income tax return')}</p>
        </button>
      </div>

      {/* Today's Schedule */}
      <section>
        <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold text-slate-800">{t('Today\'s Reminders')}</h2>
            <button onClick={() => onChangeView(ViewState.CALENDAR)} className="text-xs text-indigo-700 font-medium">{t('View All')}</button>
        </div>
        <div className="space-y-3">
            {todaysReminders.length > 0 ? todaysReminders.map(reminder => (
                <div key={reminder.id} className={`flex items-center p-3 rounded-2xl ${getReminderStyle(reminder.type)}`}>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            {reminder.type === 'Medical' && <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold">{t('Medical')}</span>}
                            {reminder.type === 'Tutoring' && <span className="text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-bold">{t('Tutoring')}</span>}
                        </div>
                        <h4 className="font-semibold text-slate-800 text-sm">{reminder.title}</h4>
                        <div className="flex items-center text-xs text-slate-600 mt-1 space-x-2">
                            <span>{reminder.time}</span>
                            <span>{tName(reminder.person)}</span>
                        </div>
                    </div>
                    {getReminderIcon(reminder.type)}
                </div>
            )) : (
                <div className="text-center py-8 text-slate-600 glass rounded-2xl">
                    <p className="text-sm">{t('No reminders today')}</p>
                </div>
            )}
        </div>
      </section>
      </div>

      {/* Family Hub Message Teaser */}
      <section onClick={() => onChangeView(ViewState.CHAT)} className="cursor-pointer">
        <h2 className="text-lg font-bold text-slate-800 mb-3">{t('Family Message Board')}</h2>
        <div className="glass p-4 rounded-2xl flex items-center space-x-4">
            <div className="flex -space-x-2">
                <img className="w-8 h-8 rounded-full border-2 border-white" src="https://ui-avatars.com/api/?name=Dad&background=6366f1&color=fff" alt={t('Dad')} />
                <img className="w-8 h-8 rounded-full border-2 border-white" src="https://ui-avatars.com/api/?name=Mom&background=ec4899&color=fff" alt={t('Mom')} />
            </div>
            <div className="flex-1 min-w-0 glass-inset p-2 rounded-lg text-xs text-slate-700 truncate">
                {t('Mom: Remember to check the house keys today...')}
            </div>
        </div>
      </section>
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

export default Dashboard;