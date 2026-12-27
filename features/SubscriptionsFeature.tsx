import React, { useState } from 'react';
import { Subscription, AppSettings } from '../types';
import { CreditCard, CalendarDays, Bot, Plus, Trash2, Edit3, X } from 'lucide-react';
import Modal from '../components/Modal';
import { getCurrencySymbol } from '../constants';
import { formatMoney, sumIn, useRates } from '../services/rates';
import CurrencySelect from '../components/CurrencySelect';
import RateNote from '../components/RateNote';
import { t } from '../services/i18n';

interface SubscriptionsFeatureProps {
  subscriptions: Subscription[];
  initialTab: Subscription['category'];
  onAddSubscription: (sub: Subscription) => void;
  onUpdateSubscription: (sub: Subscription) => void;
  onDeleteSubscription: (id: string) => void;
  onAIRequest: () => void;
  settings: AppSettings;
}

const SubscriptionsFeature: React.FC<SubscriptionsFeatureProps> = ({ 
    subscriptions, 
    initialTab,
    onAddSubscription,
    onUpdateSubscription,
    onDeleteSubscription,
    onAIRequest,
    settings
}) => {
  const [activeTab, setActiveTab] = useState<'family' | 'personal'>(initialTab);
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
  
  const rates = useRates(filteredSubs.some(sub => sub.currency !== settings.currency));
  const totalMonthly = sumIn(rates, filteredSubs.map(sub => ({
    currency: sub.currency, amount: sub.cycle === 'monthly' ? sub.cost : sub.cost / 12,
  })), settings.currency);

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
      if (editingId && window.confirm(t('Are you sure you want to delete this subscription?'))) {
          onDeleteSubscription(editingId);
          setIsModalOpen(false);
      }
  };

  // Helper to display currency symbol or code
  const getCurrencyDisplay = (code: string) => {
      return getCurrencySymbol(code);
  };

  return (
    <div className="p-4 pb-24 lg:p-8 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800">{t('Subscriptions')}</h2>
            <button 
                onClick={onAIRequest}
                aria-label={t('Ask AI about subscriptions')}
                className="w-10 h-10 rounded-full glass text-indigo-700 flex items-center justify-center"
            >
                <Bot size={20} />
            </button>
        </div>

        {/* Tabs */}
        <div className="glass-inset p-1 rounded-xl flex mb-6 sm:max-w-md">
            <button 
                onClick={() => setActiveTab('family')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'family' ? 'glass-raised text-slate-800 ' : 'text-slate-600'}`}
            >
                {t('Family Subs')}
            </button>
            <button 
                onClick={() => setActiveTab('personal')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'personal' ? 'glass-raised text-slate-800 ' : 'text-slate-600'}`}
            >
                {t('Personal Subs')}
            </button>
        </div>

        {/* Total Card */}
        <div className="glass-tint p-6 rounded-3xl mb-8">
            <p className="text-indigo-100 text-sm mb-1">{activeTab === 'family' ? t('Family subscriptions, about per month') : t('Personal subscriptions, about per month')}</p>
            <h3 className="text-4xl font-bold">{formatMoney({ amount: Math.round(totalMonthly.amount * 100) / 100, currency: settings.currency })}</h3>
            <RateNote total={totalMonthly} className="text-xs text-indigo-100 mt-1" />
            <div className="mt-6 flex items-center space-x-2 text-xs bg-white/20 w-fit px-3 py-1.5 rounded-full">
                <CreditCard size={14} />
                <span>{t('{count} Active Services', { count: filteredSubs.length })}</span>
            </div>
        </div>

        {/* List */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSubs.map(sub => (
                <div 
                    key={sub.id} 
                    onClick={() => handleOpenEdit(sub)}
                    className="glass p-4 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
                >
                    <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl glass-inset flex items-center justify-center text-xl font-bold text-slate-700">
                            {sub.serviceName.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800">{sub.serviceName}</h4>
                            <div className="flex items-center text-xs text-slate-600 space-x-2 mt-1">
                                <CalendarDays size={12} />
                                <span>{t('Renewal: {renewalDate}', { renewalDate: sub.renewalDate })}</span>
                            </div>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-slate-800">{getCurrencyDisplay(sub.currency)}{sub.cost}</p>
                        <p className="text-[10px] text-slate-600">/{sub.cycle === 'monthly' ? t('Mo') : t('Yr')}</p>
                    </div>
                </div>
            ))}
            {filteredSubs.length === 0 && <div className="col-span-full text-center text-slate-600 py-10 glass rounded-2xl">{activeTab === 'family' ? t('No family subscriptions yet') : t('No personal subscriptions yet')}</div>}
        </div>

        <button 
            onClick={handleOpenAdd}
            className="w-full mt-8 border-2 border-dashed border-white bg-white/30 text-slate-700 py-4 rounded-2xl font-medium hover:bg-white/60 transition-colors flex items-center justify-center space-x-2"
        >
            <Plus size={20} />
            <span>{t('Add New Subscription')}</span>
        </button>

        {/* Add/Edit Modal */}
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('Edit Subscription') : t('Add Subscription')}>
            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t('Service Name')}</label>
                    <input 
                        type="text" 
                        value={formData.serviceName} 
                        onChange={(e) => setFormData({...formData, serviceName: e.target.value})}
                        className="w-full glass-field p-3 rounded-xl"
                        placeholder={t('e.g. Netflix, Spotify...')}
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Cost')}</label>
                        <input 
                            type="number" 
                            value={formData.cost}
                            onChange={(e) => setFormData({...formData, cost: parseFloat(e.target.value)})}
                            className="w-full glass-field p-3 rounded-xl font-bold"
                        />
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-slate-600 mb-1">{t('Currency')}</label>
                         <CurrencySelect
                            aria-label={t('Currency')}
                            value={formData.currency || settings.currency}
                            onChange={currency => setFormData({...formData, currency})}
                            className="w-full glass-field p-3 rounded-xl"
                         />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Next Renewal')}</label>
                        <input 
                            type="date" 
                            value={formData.renewalDate} 
                            onChange={(e) => setFormData({...formData, renewalDate: e.target.value})}
                            className="w-full glass-field p-3 rounded-xl"
                        />
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-slate-600 mb-1">{t('Cycle')}</label>
                         <select 
                            value={formData.cycle}
                            onChange={(e) => setFormData({...formData, cycle: e.target.value as any})}
                            className="w-full glass-field p-3 rounded-xl"
                         >
                             <option value="monthly">{t('Monthly')}</option>
                             <option value="yearly">{t('Yearly')}</option>
                         </select>
                    </div>
                </div>
                <div>
                     <label className="block text-xs font-medium text-slate-600 mb-1">{t('Category')}</label>
                     <div className="flex glass-inset p-1 rounded-xl">
                        <button 
                            onClick={() => setFormData({...formData, category: 'family'})}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formData.category === 'family' ? 'glass-raised text-indigo-600' : 'text-slate-600'}`}
                        >
                            {t('Family')}
                        </button>
                        <button 
                             onClick={() => setFormData({...formData, category: 'personal'})}
                             className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${formData.category === 'personal' ? 'glass-raised text-indigo-600' : 'text-slate-600'}`}
                        >
                            {t('Personal')}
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
                            <span>{t('Delete')}</span>
                        </button>
                    )}
                    <button 
                        onClick={handleSave}
                        className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20"
                    >
                        {t('Save')}
                    </button>
                </div>
            </div>
        </Modal>
    </div>
  );
};

export default SubscriptionsFeature;