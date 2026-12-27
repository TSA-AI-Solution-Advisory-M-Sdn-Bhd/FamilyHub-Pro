import React, { useState, useRef } from 'react';
import { Bill, Property, Reminder, Subscription, AppSettings } from '../types';
import { Camera, Loader2, AlertCircle, Plus, Receipt, CalendarCheck, Image as ImageIcon, ChevronDown, ChevronUp, Bot } from 'lucide-react';
import { analyzeBillImage } from '../services/geminiService';
import { readImage } from '../services/image';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Modal from '../components/Modal';
import { getCurrencySymbol } from '../constants';
import { formatMoney, sumIn, useRates } from '../services/rates';
import { Text, formatDate, t } from '../services/i18n';
import CurrencySelect from '../components/CurrencySelect';
import RateNote from '../components/RateNote';

interface BillsFeatureProps {
  bills: Bill[];
  subscriptions: Subscription[];
  currentPropertyId: string;
  properties: Property[];
  onAddBill: (bill: Bill) => void;
  onAddSubscription: (sub: Subscription) => void;
  onPayBill: (billId: string) => void;
  onAddReminder: (reminder: Reminder) => void;
  onAIRequest: () => void;
  settings: AppSettings;
}

const getTypeColor = (type: string) => {
  switch (type) {
      case 'electricity': return '#6366f1';
      case 'water': return '#0ea5e9';
      case 'gas': return '#f59e0b';
      case 'subscription': return '#ec4899';
      default: return '#64748b';
  }
};

const getTypeName = (type: string) => {
  const map: Record<string, Text> = {
      electricity: 'Electric',
      water: 'Water',
      gas: 'Gas',
      internet: 'Internet',
      subscription: 'Subscription',
      other: 'Other'
  };
  return map[type] ? t(map[type]) : type;
};

const BillsFeature: React.FC<BillsFeatureProps> = ({ 
  bills, 
  subscriptions, 
  currentPropertyId, 
  onAddBill, 
  onAddSubscription, 
  onPayBill, 
  onAddReminder, 
  onAIRequest, 
  settings 
}) => {
  const [activeTab, setActiveTab] = useState<'family' | 'personal'>('family');
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const manualFileInputRef = useRef<HTMLInputElement>(null);
  
  // Selected Bill for Details
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addToCalendar, setAddToCalendar] = useState(false);
  const [newBill, setNewBill] = useState<Partial<Bill>>({
      type: 'electricity',
      title: '',
      amount: 0,
      currency: settings.currency, // Default to global setting
      dueDate: new Date().toISOString().split('T')[0],
      imageUrl: '',
      category: 'family'
  });

  const filteredBills = bills.filter(b => {
      if (activeTab === 'family') return b.category === 'family' && b.propertyId === currentPropertyId;
      return b.category === 'personal';
  });

  const projectedSubBills: Bill[] = subscriptions
    .filter(s => s.category === activeTab)
    .map(s => ({
        id: `sub_${s.id}`,
        category: s.category,
        type: 'subscription',
        title: s.serviceName,
        amount: s.cost,
        currency: s.currency,
        dueDate: s.renewalDate, 
        isPaid: false, 
        propertyId: currentPropertyId 
    }));

  const pendingBills = [...filteredBills.filter(b => !b.isPaid), ...projectedSubBills].sort((a,b) => a.dueDate.localeCompare(b.dueDate));
  const historyBills = filteredBills.filter(b => b.isPaid).sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

  // Chart: every amount in the app's currency, at today's rates
  const rates = useRates([...filteredBills, ...projectedSubBills].some(b => b.currency !== settings.currency));
  const totalOf = (items: { amount: number; currency: string }[]) => Math.round(sumIn(rates, items, settings.currency).amount * 100) / 100;
  const currentSubTotal = totalOf(subscriptions
    .filter(s => s.category === activeTab)
    .map(s => ({ currency: s.currency, amount: s.cycle === 'monthly' ? s.cost : s.cost / 12 })));

  const historyByMonth = historyBills.reduce((acc, bill) => {
      const month = bill.dueDate.substring(0, 7); // YYYY-MM
      if (!acc[month]) acc[month] = [];
      acc[month].push(bill);
      return acc;
  }, {} as Record<string, Bill[]>);

  const monthlyData = Object.keys(historyByMonth).sort().slice(-6).map(month => ({
      name: formatDate(`${month}-01`, { month: 'short' }),
      amount: totalOf(historyByMonth[month]),
      subs: currentSubTotal, 
      type: undefined as string | undefined
  }));

  const chartData = monthlyData.length > 0 ? monthlyData : pendingBills.map(b => ({
    name: getTypeName(b.type),
    amount: totalOf([b]),
    type: b.type as string | undefined
  }));
  const chartItems = monthlyData.length > 0 ? [...historyBills, ...projectedSubBills] : pendingBills;

  const toggleMonth = (month: string) => {
      setExpandedMonths(prev => ({...prev, [month]: !prev[month]}));
  };

  const handleManualAdd = () => {
    setUploadError(null);
    setAddToCalendar(false);
    setNewBill({
        type: 'electricity',
        title: '',
        amount: 0,
        currency: settings.currency,
        dueDate: new Date().toISOString().split('T')[0],
        imageUrl: '',
        category: activeTab
    });
    setIsModalOpen(true);
  };

  const handleSaveBill = () => {
      // Unified Add: If type is subscription, add to Subscriptions list
      if (newBill.type === 'subscription') {
          if (!newBill.title || !newBill.amount) {
              alert(t('Subscription name and amount cannot be empty'));
              return;
          }
          const subData: Subscription = {
              id: Date.now().toString(),
              category: activeTab,
              serviceName: newBill.title,
              cost: newBill.amount,
              currency: newBill.currency || settings.currency,
              cycle: 'monthly', // Defaulting to monthly for quick add
              renewalDate: newBill.dueDate!,
              icon: ''
          };
          onAddSubscription(subData);
      } else {
          // Standard Bill
          const billData: Bill = {
              id: Date.now().toString(),
              type: newBill.type as any,
              title: newBill.title,
              amount: newBill.amount || 0,
              currency: newBill.currency || settings.currency,
              dueDate: newBill.dueDate!,
              isPaid: false,
              propertyId: currentPropertyId,
              imageUrl: newBill.imageUrl,
              category: activeTab
          };
          onAddBill(billData);

          if (addToCalendar && newBill.dueDate) {
              onAddReminder({
                  id: Date.now().toString() + '_r',
                  title: t('Bill: {name}', { name: [getTypeName(billData.type), billData.title].filter(Boolean).join(' ') }),
                  date: billData.dueDate,
                  time: '09:00',
                  type: 'Finance',
                  person: activeTab === 'family' ? 'Everyone' : 'Me',
                  completed: false,
                  propertyId: currentPropertyId,
                  repeat: 'none'
              });
          }
      }

      setIsModalOpen(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, isManual = false) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    event.target.value = ''; // Allow picking the same file again

    let image: string;
    try {
      image = await readImage(file);
    } catch {
      setUploadError(t('This image format is not supported by your browser.'));
      setIsUploading(false);
      return;
    }

    if (isManual) {
      setNewBill(prev => ({ ...prev, imageUrl: image }));
      setIsUploading(false);
      return;
    }

    try {
      const result = await analyzeBillImage(image.split(',')[1], settings);
      setNewBill({
        type: (result.type as any) || 'other',
        title: '',
        amount: result.amount || 0,
        currency: result.currency || settings.currency,
        dueDate: result.dueDate || new Date().toISOString().split('T')[0],
        imageUrl: image,
        category: activeTab
      });
      setIsModalOpen(true);
    } catch (err) {
      setUploadError(t('Cannot clearly recognize bill content. Please ensure good lighting.'));
    } finally {
      setIsUploading(false);
    }
  };

  // Helper to display currency symbol or code using constants
  const getCurrencyDisplay = (code: string) => {
      return getCurrencySymbol(code);
  };

  return (
    <div className="p-4 pb-24 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">{t('Bill Management')}</h2>
         <button 
            onClick={onAIRequest}
            className="flex items-center space-x-1 text-xs font-bold glass text-indigo-700 px-3 py-1.5 rounded-full"
        >
            <Bot size={14} />
            <span>{t('AI Plan')}</span>
        </button>
      </div>

      <div className="space-y-6 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-6">
      {/* Tabs */}
      <div className="glass-inset p-1 rounded-xl flex sm:flex-1 sm:max-w-md">
          <button 
            onClick={() => setActiveTab('family')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'family' ? 'glass-raised text-slate-800 ' : 'text-slate-600'}`}
          >
              {t('Family Bills')}
          </button>
          <button 
            onClick={() => setActiveTab('personal')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'personal' ? 'glass-raised text-slate-800 ' : 'text-slate-600'}`}
          >
              {t('Personal Bills')}
          </button>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-2">
            <button 
                onClick={handleManualAdd}
                aria-label={t('Add bill')}
                className="w-10 h-10 rounded-xl glass text-slate-700 flex items-center justify-center font-bold active:scale-95 transition-transform"
            >
                <Plus size={20} />
            </button>
            <label className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center space-x-2 text-sm font-medium shadow-lg shadow-indigo-900/20 cursor-pointer active:scale-95 transition-transform">
                {isUploading ? <Loader2 className="animate-spin" size={16}/> : <Camera size={16} />}
                <span>{isUploading ? t('Scanning') : t('Scan Bill')}</span>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, false)} disabled={isUploading} />
            </label>
      </div>
      </div>

      {uploadError && (
          <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-3 text-red-600">
              <AlertCircle size={20} />
              <p className="text-xs">{uploadError}</p>
          </div>
      )}

      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-8">
      {/* Expense Chart */}
      <div className="glass p-4 rounded-2xl h-64 lg:h-80 flex flex-col">
        <h3 className="text-sm font-medium text-slate-600 mb-4">{monthlyData.length > 0 ? t('Monthly Expenses') : t('Pending Distribution')}</h3>
        <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip formatter={value => formatMoney({ amount: Number(value), currency: settings.currency })} cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                <Bar dataKey="amount" name={t('Bills')} fill="#6366f1" radius={[0, 0, 4, 4]} stackId="a" barSize={30}>
                     {monthlyData.length === 0 && chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.type ? getTypeColor(entry.type) : '#6366f1'} />
                    ))}
                </Bar>
                {/* Stack active subscription costs on top if showing history */}
                {monthlyData.length > 0 && (
                    <Bar dataKey="subs" name={t('Subs')} fill="#ec4899" radius={[4, 4, 0, 0]} stackId="a" barSize={30} />
                )}
            </BarChart>
        </ResponsiveContainer>
        </div>
        {monthlyData.length > 0 && (
            <div className="flex justify-center space-x-4 mt-2 text-[10px] text-slate-600">
                <div className="flex items-center"><span className="w-2 h-2 bg-indigo-500 rounded-full mr-1"></span>{t('Bills')}</div>
                <div className="flex items-center"><span className="w-2 h-2 bg-pink-500 rounded-full mr-1"></span>{t('Subs')}</div>
            </div>
        )}
        <RateNote total={sumIn(rates, chartItems, settings.currency)} className="text-[10px] text-slate-600 mt-2 text-center" />
      </div>

      {/* Pending Bills */}
      <div className="space-y-4 lg:col-start-2 lg:row-start-1 lg:row-span-2">
        <h3 className="text-lg font-bold text-slate-800">{t('Pending Bills (Inc. Subs)')}</h3>
        {pendingBills.length === 0 ? (
            <div className="text-center py-6 text-slate-600 text-sm glass rounded-2xl">{t('No pending bills')}</div>
        ) : (
            pendingBills.map(bill => (
                <BillItem key={bill.id} bill={bill} getTypeColor={getTypeColor} getTypeName={getTypeName} onPayBill={onPayBill} onClick={() => setSelectedBill(bill)} getCurrencyDisplay={getCurrencyDisplay} />
            ))
        )}
      </div>

      {/* History Bills (Accordion) */}
      <div className="space-y-4 pt-4 lg:pt-0">
          <h3 className="text-lg font-bold text-slate-800">{t('History')}</h3>
          {Object.keys(historyByMonth).length === 0 && <div className="text-center py-6 text-slate-600 text-sm glass rounded-2xl">{t('No history records')}</div>}
          {Object.keys(historyByMonth).sort().reverse().map(month => (
              <div key={month} className="glass rounded-2xl overflow-hidden">
                  <div 
                    onClick={() => toggleMonth(month)}
                    className="flex justify-between items-center p-4 cursor-pointer hover:bg-white/70"
                  >
                      <div className="flex items-center space-x-3">
                        <span className="font-bold text-slate-800">{formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}</span>
                        <span className="text-xs text-slate-600 glass-inset px-2 py-0.5 rounded-full">{t('{count} Items', { count: historyByMonth[month].length })}</span>
                      </div>
                      {expandedMonths[month] ? <ChevronUp size={20} className="text-slate-600" /> : <ChevronDown size={20} className="text-slate-600" />}
                  </div>
                  {expandedMonths[month] && (
                      <div className="px-4 pb-4 space-y-3 border-t border-slate-900/10 pt-3">
                        {historyByMonth[month].map(bill => (
                             <BillItem key={bill.id} bill={bill} getTypeColor={getTypeColor} getTypeName={getTypeName} onPayBill={onPayBill} onClick={() => setSelectedBill(bill)} getCurrencyDisplay={getCurrencyDisplay} />
                        ))}
                      </div>
                  )}
              </div>
          ))}
      </div>

      </div>

      {/* Bill Detail Modal */}
      <Modal isOpen={!!selectedBill} onClose={() => setSelectedBill(null)} title={t('Bill Details')}>
        {selectedBill && (
            <div className="space-y-5">
                <div className="w-full glass-inset rounded-xl overflow-hidden relative flex items-center justify-center min-h-[160px]">
                    {selectedBill.imageUrl ? (
                        <img src={selectedBill.imageUrl} alt={t('Bill Receipt')} className="w-full h-auto max-h-[350px] object-contain" />
                    ) : (
                        <div className="py-8 text-slate-600 text-xs flex flex-col items-center">
                            <div className="w-12 h-12 glass-raised rounded-full flex items-center justify-center mb-2"><ReceiptIcon type={selectedBill.type} /></div>
                            <span>{t('No Digital Receipt')}</span>
                        </div>
                    )}
                </div>
                <div className="glass-inset p-4 rounded-xl space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-900/10 pb-2">
                        <span className="text-sm text-slate-600">{t('Type')}</span>
                        <span className="font-bold text-slate-700">{getTypeName(selectedBill.type)}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-900/10 pb-2">
                        <span className="text-sm text-slate-600">{t('Amount')}</span>
                        <span className="font-bold text-2xl text-slate-800">{getCurrencyDisplay(selectedBill.currency)}{selectedBill.amount}</span>
                    </div>
                    {/* Payment Button if not subscription (subs are auto) */}
                    {!selectedBill.id.startsWith('sub_') && !selectedBill.isPaid && (
                        <button 
                            onClick={() => { onPayBill(selectedBill.id); setSelectedBill(prev => prev ? {...prev, isPaid: true} : null); }}
                            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold mt-2"
                        >
                            {t('Confirm Payment')}
                        </button>
                    )}
                </div>
            </div>
        )}
      </Modal>
      
      {/* Unified Add Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('Add Bill/Subscription')}>
         <div className="space-y-4">
            <div 
                onClick={() => manualFileInputRef.current?.click()}
                className="h-32 glass-inset rounded-xl border-2 border-dashed flex items-center justify-center text-slate-600 cursor-pointer overflow-hidden"
            >
                {newBill.imageUrl ? <img src={newBill.imageUrl} className="h-full w-full object-cover" /> : <div className="flex flex-col items-center"><ImageIcon /><span className="text-xs mt-1">{t('Upload Photo (Optional)')}</span></div>}
                <input ref={manualFileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, true)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                     <label className="block text-xs font-medium text-slate-600 mb-1">{t('Type')}</label>
                     <select 
                        value={newBill.type}
                        onChange={(e) => setNewBill({...newBill, type: e.target.value as any})}
                        className="w-full glass-field p-3 rounded-xl"
                     >
                         <option value="electricity">{t('Electric')}</option>
                         <option value="water">{t('Water')}</option>
                         <option value="gas">{t('Gas')}</option>
                         <option value="internet">{t('Internet')}</option>
                         <option value="subscription">{t('Subscription (Auto-add)')}</option>
                         <option value="other">{t('Other')}</option>
                     </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t('Currency')}</label>
                     <CurrencySelect
                        aria-label={t('Currency')}
                        value={newBill.currency || settings.currency}
                        onChange={currency => setNewBill({...newBill, currency})}
                        className="w-full glass-field p-3 rounded-xl"
                     />
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('Amount')}</label>
                <input type="number" value={newBill.amount} onChange={e => setNewBill({...newBill, amount: parseFloat(e.target.value)})} className="w-full p-3 glass-field rounded-xl" />
            </div>

            {newBill.type === 'subscription' && (
                 <div className="bg-indigo-500/10 p-3 rounded-xl text-xs text-indigo-700">
                     {t('Note: Adding a subscription here will automatically add it to the subscription list.')}
                 </div>
            )}

            <div>
                 <label className="block text-xs font-medium text-slate-600 mb-1">{newBill.type === 'subscription' ? t('Service Name') : t('Note (Optional)')}</label>
                 <input type="text" value={newBill.title} onChange={e => setNewBill({...newBill, title: e.target.value})} className="w-full p-3 glass-field rounded-xl" placeholder={newBill.type === 'subscription' ? t('e.g. Netflix') : ''} />
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{newBill.type === 'subscription' ? t('Next Renewal Date') : t('Due Date')}</label>
                <input type="date" value={newBill.dueDate} onChange={e => setNewBill({...newBill, dueDate: e.target.value})} className="w-full p-3 glass-field rounded-xl" />
            </div>

            {newBill.type !== 'subscription' && (
                <div className="flex items-center space-x-3 bg-indigo-500/10 p-3 rounded-xl">
                    <input 
                        type="checkbox" 
                        checked={addToCalendar}
                        onChange={(e) => setAddToCalendar(e.target.checked)}
                        id="reminder-toggle"
                        className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    />
                    <label htmlFor="reminder-toggle" className="text-sm font-medium text-indigo-900 flex items-center">
                        <CalendarCheck size={16} className="mr-2"/>
                        {t('Add to Calendar Reminder')}
                    </label>
                </div>
            )}

            <button onClick={handleSaveBill} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold mt-2">{t('Save')}</button>
         </div>
      </Modal>
    </div>
  );
};

const BillItem = ({ bill, getTypeColor, getTypeName, onPayBill, onClick, getCurrencyDisplay }: any) => (
    <div 
        onClick={onClick}
        className="glass p-4 rounded-2xl flex justify-between items-center cursor-pointer hover:bg-white/70 transition-colors"
    >
        <div className="flex items-center space-x-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white`} style={{ backgroundColor: getTypeColor(bill.type) }}>
                <ReceiptIcon type={bill.type} />
            </div>
            <div>
                <p className="font-bold text-slate-800">{bill.title || getTypeName(bill.type)}</p>
                <p className="text-xs text-slate-600">{bill.dueDate}</p>
            </div>
        </div>
        <div className="text-right">
            <p className="font-bold text-lg text-slate-800">{getCurrencyDisplay(bill.currency)}{bill.amount}</p>
            {bill.id.startsWith('sub_') ? (
                 <span className="text-[10px] text-pink-700 bg-pink-50 px-2 py-1 rounded-full">{t('Sub')}</span>
            ) : !bill.isPaid ? (
                 <button 
                    onClick={(e) => { e.stopPropagation(); onPayBill(bill.id); }}
                    className="mt-1 text-xs bg-indigo-500/10 text-indigo-600 px-3 py-1 rounded-full font-bold"
                >
                    {t('Pay')}
                </button>
            ) : (
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{t('Paid')}</span>
            )}
        </div>
    </div>
);

const ReceiptIcon = ({ type }: { type: string }) => {
    switch(type) {
        case 'electricity': return <span>⚡</span>;
        case 'water': return <span>💧</span>;
        case 'gas': return <span>🔥</span>;
        case 'internet': return <span>🌐</span>;
        case 'subscription': return <span>💳</span>;
        default: return <span>📄</span>;
    }
}

export default BillsFeature;