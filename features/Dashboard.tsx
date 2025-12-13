import React from 'react';
import { Property, Reminder, Bill, ViewState, UserProfile, AppSettings } from '../types';
import { MapPin, Bell, Zap, TrendingUp, User, PieChart, Stethoscope, GraduationCap, CheckCircle2 } from 'lucide-react';
import PersonalAssistantWidget from '../components/PersonalAssistantWidget';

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
  settings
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
      return <Bell size={16} className="text-slate-400" />;
  };

  const getReminderStyle = (type: string) => {
      if (type === 'Medical') return 'border-l-4 border-red-400 bg-red-50/50';
      if (type === 'Tutoring') return 'border-l-4 border-blue-400 bg-blue-50/50';
      return 'border-l-4 border-amber-400 bg-white';
  };

  return (
    <div className="space-y-6 pb-20 p-4 relative min-h-screen">
      {/* Property Selector Header */}
      <header className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-indigo-100 flex-shrink-0">
                {currentProperty?.imageUrl ? (
                    <img src={currentProperty.imageUrl} alt={currentProperty.name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <MapPin className="text-indigo-600" size={20} />
                    </div>
                )}
            </div>
            <div>
                <p className="text-xs text-slate-500 font-medium">Property</p>
                <select 
                    value={currentPropertyId}
                    onChange={(e) => onPropertyChange(e.target.value)}
                    className="text-sm font-bold text-slate-800 bg-transparent outline-none cursor-pointer max-w-[150px] truncate"
                >
                    {properties.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                </select>
            </div>
        </div>
        
        <div className="flex space-x-3">
             <div 
                onClick={() => onChangeView(ViewState.PROFILE)}
                className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-200 transition-colors"
            >
                <PieChart size={16} className="text-emerald-600" />
            </div>
            <div 
                onClick={() => onChangeView(ViewState.ADMIN)}
                className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-indigo-100 transition-colors"
            >
                <User size={16} className="text-slate-500 hover:text-indigo-600" />
            </div>
        </div>
      </header>

      {/* Quick Actions / Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div onClick={() => onChangeView(ViewState.BILLS)} className="bg-gradient-to-br from-indigo-500 to-indigo-600 p-4 rounded-2xl text-white shadow-lg shadow-indigo-200 cursor-pointer hover:scale-[1.02] transition-transform">
            <div className="flex justify-between items-start mb-2">
                <Zap className="opacity-80" size={20} />
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">Pending</span>
            </div>
            <h3 className="text-2xl font-bold">{unpaidBills.length}</h3>
            <p className="text-xs opacity-90">Unpaid Family Bills</p>
        </div>
        <div onClick={() => onChangeView(ViewState.SUBSCRIPTIONS)} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 cursor-pointer hover:border-indigo-200 transition-colors">
            <div className="flex justify-between items-start mb-2">
                <TrendingUp className="text-emerald-500" size={20} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800">Subs</h3>
            <p className="text-xs text-slate-500">Manage All</p>
        </div>
      </div>

      {/* Today's Schedule */}
      <section>
        <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold text-slate-800">Today's Reminders</h2>
            <button onClick={() => onChangeView(ViewState.CALENDAR)} className="text-xs text-indigo-600 font-medium">View All</button>
        </div>
        <div className="space-y-3">
            {todaysReminders.length > 0 ? todaysReminders.map(reminder => (
                <div key={reminder.id} className={`flex items-center p-3 rounded-xl shadow-sm ${getReminderStyle(reminder.type)}`}>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            {reminder.type === 'Medical' && <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold uppercase">Medical</span>}
                            {reminder.type === 'Tutoring' && <span className="text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-bold uppercase">Tutoring</span>}
                        </div>
                        <h4 className="font-semibold text-slate-800 text-sm">{reminder.title}</h4>
                        <div className="flex items-center text-xs text-slate-500 mt-1 space-x-2">
                            <span>{reminder.time}</span>
                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                            <span>{reminder.person}</span>
                        </div>
                    </div>
                    {getReminderIcon(reminder.type)}
                </div>
            )) : (
                <div className="text-center py-8 text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                    <p className="text-sm">No reminders today</p>
                </div>
            )}
        </div>
      </section>

      {/* Family Hub Message Teaser */}
      <section onClick={() => onChangeView(ViewState.CHAT)} className="cursor-pointer">
        <h2 className="text-lg font-bold text-slate-800 mb-3">Family Message Board</h2>
        <div className="bg-white p-4 rounded-2xl shadow-sm flex items-center space-x-4 border border-slate-100">
            <div className="flex -space-x-2">
                <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/32/32?random=1" alt="Dad" />
                <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/32/32?random=2" alt="Mom" />
            </div>
            <div className="flex-1 bg-slate-50 p-2 rounded-lg text-xs text-slate-600 truncate">
                Mom: Remember to check the house keys today...
            </div>
        </div>
      </section>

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