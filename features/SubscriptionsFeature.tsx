import React, { useState } from 'react';
import { Subscription, AppSettings } from '../types';
import { CreditCard, CalendarDays, Bot, Plus, Trash2, Edit3, X } from 'lucide-react';
import Modal from '../components/Modal';
import { WORLD_CURRENCIES, getCurrencySymbol } from '../constants';

interface SubscriptionsFeatureProps {
  subscriptions: Subscription[];
  onAddSubscription: (sub: Subscription) => void;
  onUpdateSubscription: (sub: Subscription) => void;
  onDeleteSubscription: (id: string) => void;
  onAIRequest: (mode: 'family' | 'personal') => void;
  settings: AppSettings;
}

const SubscriptionsFeature: React.FC<SubscriptionsFeatureProps> = ({ 
    subscriptions, 
    onAddSubscription,
    onUpdateSubscription,
    onDeleteSubscription,
    onAIRequest,
    settings
}) => {
  const [activeTab, setActiveTab] = useState<'family' | 'personal'>('family');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Subscription>>({
      serviceName: '',
      cost: 0,
      currency: settings.currency,
      cycle: 'monthly',
      renewalDate: new Date().toISOString().split('T')[0],
      category: 'family'
  });

  const filteredSubs = subscriptions.filter(s => s.category === activeTab);
  
  // Total Calculation (Note: Simply summing up mixed currencies for MVP display, ideally convert)
  const totalMonthly = filteredSubs.reduce((acc, sub) => {
    return acc + (sub.cycle === 'monthly' ? sub.cost : sub.cost / 12);
  }, 0);

  const handleOpenAdd = () => {
      setEditingId(null);
      setFormData({
          serviceName: '',
          cost: 0,
          currency: settings.currency,
          cycle: 'monthly',
          renewalDate: new Date().toISOString().split('T')[0],
          category: activeTab
      });
      setIsModalOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
      setEditingId(sub.id);
      setFormData({ ...sub });
      setIsModalOpen(true);
  };

  const handleSave = () => {
      if (!formData.serviceName || !formData.cost) return;

      const subData = {
          id: editingId || Date.now().toString(),
          serviceName: formData.serviceName,
          cost: Number(formData.cost),
          currency: formData.currency || settings.currency,
          cycle: formData.cycle as 'monthly' | 'yearly',
          renewalDate: formData.renewalDate!,
          category: formData.category as 'family' | 'personal',
          icon: ''
      };

      if (editingId) {
          onUpdateSubscription(subData as Subscription);
      } else {
          onAddSubscription(subData as Subscription);
      }
      setIsModalOpen(false);
  };

  const handleDelete = () => {
      if (editingId && window.confirm("Are you sure you want to delete this subscription?")) {
          onDeleteSubscription(editingId);
          setIsModalOpen(false);
      }
  };

  // Helper to display currency symbol or code
  const getCurrencyDisplay = (code: string) => {
      return getCurrencySymbol(code);
  };

  const displayCurrency = settings.currency; // For the "Total" card, just using global setting symbol as placeholder

  return (
    <div className="p-4 pb-24 animate-fadeIn">
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800">Subscriptions</h2>
            <button 
                onClick={() => onAIRequest(activeTab)}
                className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-sm"
            >
                <Bot size={20} />
            </button>
        </div>

        {/* Tabs */}
        <div className="bg-slate-200 p-1 rounded-xl flex mb-6">
            <button 
                onClick={() => setActiveTab('family')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'family' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
            >
                Family Subs
            </button>
            <button 
                onClick={() => setActiveTab('personal')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'personal' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
            >
                Personal Subs
            </button>
        </div>

        {/* Total Card */}
        <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl shadow-slate-200 mb-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-[60px] opacity-40"></div>
            <p className="text-slate-400 text-sm mb-1">{activeTab === 'family' ? 'Family' : 'Personal'} Est. Monthly</p>
            <h3 className="text-4xl font-bold">{getCurrencyDisplay(displayCurrency)}{totalMonthly.toFixed(0)}<span className="text-lg font-normal text-slate-500">.00</span></h3>
            <div className="mt-6 flex items-center space-x-2 text-xs bg-white/10 w-fit px-3 py-1.5 rounded-full backdrop-blur-md">
                <CreditCard size={14} />
                <span>{filteredSubs.length} Active Services</span>
            </div>
        </div>

        {/* List */}
        <div className="space-y-4">
            {filteredSubs.map(sub => (
                <div 
                    key={sub.id} 
                    onClick={() => handleOpenEdit(sub)}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
                >
                    <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-xl font-bold text-slate-600">
                            {sub.serviceName.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800">{sub.serviceName}</h4>
                            <div className="flex items-center text-xs text-slate-500 space-x-2 mt-1">
                                <CalendarDays size={12} />
                                <span>Renewal: {sub.renewalDate}</span>
                            </div>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-slate-800">{getCurrencyDisplay(sub.currency)}{sub.cost}</p>
                        <p className="text-[10px] text-slate-400">/{sub.cycle === 'monthly' ? 'Mo' : 'Yr'}</p>
                    </div>
                </div>
            ))}
            {filteredSubs.length === 0 && <div className="text-center text-slate-400 py-10">No {activeTab === 'family' ? 'Family' : 'Personal'} subscriptions found</div>}
        </div>

        <button 
            onClick={handleOpenAdd}
            className="w-full mt-8 border-2 border-dashed border-slate-200 text-slate-400 py-4 rounded-2xl font-medium hover:bg-slate-50 transition-colors flex items-center justify-center space-x-2"
        >
            <Plus size={20} />
            <span>Add New Subscription</span>
        </button>

        {/* Add/Edit Modal */}
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Subscription" : "Add Subscription"}>
            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Service Name</label>
                    <input 
                        type="text" 
                        value={formData.serviceName} 
                        onChange={(e) => setFormData({...formData, serviceName: e.target.value})}
                        className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                        placeholder="e.g. Netflix, Spotify..."
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Cost</label>
                        <input 
                            type="number" 
                            value={formData.cost}
                            onChange={(e) => setFormData({...formData, cost: parseFloat(e.target.value)})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 font-bold"
                        />
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-slate-500 mb-1">Currency</label>
                         <select 
                            value={formData.currency}
                            onChange={(e) => setFormData({...formData, currency: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none"
                         >
                            {WORLD_CURRENCIES.map(curr => (
                                <option key={curr.code} value={curr.code}>{curr.code} - {curr.name}</option>
                            ))}
                         </select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Next Renewal</label>
                        <input 
                            type="date" 
                            value={formData.renewalDate} 
                            onChange={(e) => setFormData({...formData, renewalDate: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-slate-500 mb-1">Cycle</label>
                         <select 
                            value={formData.cycle}
                            onChange={(e) => setFormData({...formData, cycle: e.target.value as any})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none"
                         >
                             <option value="monthly">Monthly</option>
                             <option value="yearly">Yearly</option>
                         </select>
                    </div>
                </div>
                <div>
                     <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                     <div className="flex bg-slate-100 p-1 rounded-xl">
                        <button 
                            onClick={() => setFormData({...formData, category: 'family'})}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formData.category === 'family' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400'}`}
                        >
                            Family
                        </button>
                        <button 
                             onClick={() => setFormData({...formData, category: 'personal'})}
                             className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formData.category === 'personal' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400'}`}
                        >
                            Personal
                        </button>
                     </div>
                </div>

                <div className="flex gap-3 pt-2">
                    {editingId && (
                        <button 
                            onClick={handleDelete}
                            className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center space-x-2"
                        >
                            <Trash2 size={18} />
                            <span>Delete</span>
                        </button>
                    )}
                    <button 
                        onClick={handleSave}
                        className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-200"
                    >
                        Save
                    </button>
                </div>
            </div>
        </Modal>
    </div>
  );
};

export default SubscriptionsFeature;