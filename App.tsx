
import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { BottomNav, Sidebar } from './components/Navigation';
import PwaStatus from './components/PwaStatus';
import Dashboard from './features/Dashboard';
import { useHashView } from './hooks/useHashView';
import { flushOutbox, queueWrite } from './services/outbox';
import { loadLocal, saveLocal } from './services/storage';
import { ViewState, Property, Reminder, InventoryItem, Bill, Subscription, Contact, UserProfile, AppSettings, IncomeData, TaxData, MeetingEntry } from './types';
import { EMPTY_INCOME, monthlyLines, monthlyTotals, targetOf } from './services/income';
import { getRates, refreshRates } from './services/rates';
import { useIncomeRates } from './hooks/useIncomeRates';
import { supabase, toCamelCase } from './services/supabaseClient';
import { AppUser, SESSION_RENEWED_EVENT, privateKey } from './services/session';
import { browserLanguage, setLanguage, t, useLanguage } from './services/i18n';

// Loaded on first visit; the service worker precaches them for offline use
const CalendarFeature = lazy(() => import('./features/CalendarFeature'));
const InventoryFeature = lazy(() => import('./features/InventoryFeature'));
const BillsFeature = lazy(() => import('./features/BillsFeature'));
const SubscriptionsFeature = lazy(() => import('./features/SubscriptionsFeature'));
const ChatFeature = lazy(() => import('./features/ChatFeature'));
const AdminFeature = lazy(() => import('./features/AdminFeature'));
const AIAssistantFeature = lazy(() => import('./features/AIAssistantFeature'));
const ProfileFeature = lazy(() => import('./features/ProfileFeature'));
const TaxFeature = lazy(() => import('./features/TaxFeature'));
const MeetingFeature = lazy(() => import('./features/MeetingFeature'));

// --- Mock Data Initialization (Fallback) ---
const MOCK_PROPERTIES: Property[] = [
  { id: '1', name: 'Happy Home (Main)', address: '123 Maple Street, NY', imageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=300&q=80' },
];
const MOCK_REMINDERS: Reminder[] = [];
const MOCK_ITEMS: InventoryItem[] = [];
const MOCK_BILLS: Bill[] = [];
const MOCK_SUBS: Subscription[] = [];
const MOCK_MEETING_ENTRIES: MeetingEntry[] = [];
const MOCK_CONTACTS: Contact[] = [
    { id: '1', name: 'Family Group', avatar: 'https://ui-avatars.com/api/?name=Family&background=6366f1&color=fff', lastMessage: 'Welcome to FamilyHub!', online: true }
];

const DEFAULT_PROFILE: UserProfile = { 
  id: 'admin', 
  name: 'Admin User', 
  monthlyIncome: 0, 
  monthlyExpenseTarget: 5000, 
  language: 'en'
};

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'CNY', language: browserLanguage(), aiProvider: 'gemini', aiApiKey: '', aiModel: 'gemini-2.5-flash'
};

// --- Storage & Sync Helper ---
// This hook manages LocalStorage (for speed/offline) AND Supabase (for sync)
const useSyncedState = <T extends { id: string }>(
    key: string, 
    tableName: string, 
    defaultValue: T[]
): [T[], React.Dispatch<React.SetStateAction<T[]>>, (item: T) => void, (item: T) => void, (id: string) => void, (item: T) => void] => {
  
  // 1. Initialize from LocalStorage
  const [data, setData] = useState<T[]>(() => loadLocal(key, defaultValue));

  // 2. Persist to LocalStorage whenever data changes
  useEffect(() => {
    saveLocal(key, data);
  }, [key, data]);

  // 3. Supabase Sync Logic
  useEffect(() => {
      if (!supabase) return;

      // Fetch initial data from DB
      const fetchData = async () => {
          // Send offline changes first; until they are through, local data is newer
          if (!(await flushOutbox())) return;
          const { data: dbData, error } = await supabase.from(tableName).select('*');
          if (!error && dbData) {
              // Merge strategy: Server wins on load. 
              // Convert Snake (DB) -> Camel (App)
              setData(toCamelCase(dbData));
          }
      };
      fetchData();
      window.addEventListener('online', fetchData);
      window.addEventListener(SESSION_RENEWED_EVENT, fetchData);

      // Realtime Subscription
      const channel = supabase.channel(`public:${tableName}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, (payload) => {
              if (payload.eventType === 'INSERT') {
                  const newItem = toCamelCase(payload.new) as T;
                  setData(prev => {
                      if (prev.find(i => i.id === newItem.id)) return prev; // Avoid duplicates
                      return [newItem, ...prev];
                  });
              }
              if (payload.eventType === 'UPDATE') {
                  const updatedItem = toCamelCase(payload.new) as T;
                  setData(prev => prev.map(i => i.id === updatedItem.id ? updatedItem : i));
              }
              if (payload.eventType === 'DELETE') {
                  setData(prev => prev.filter(i => i.id !== payload.old.id));
              }
          })
          .subscribe();

      return () => {
          window.removeEventListener('online', fetchData);
          window.removeEventListener(SESSION_RENEWED_EVENT, fetchData);
          supabase.removeChannel(channel);
      };
  }, [tableName]);

  // 4. Action Wrappers (Update Local + Send to DB)
  const add = (item: T) => {
      setData(prev => [item, ...prev]); 
      queueWrite(tableName, 'insert', item.id, item);
  };

  const update = (item: T) => {
      setData(prev => prev.map(i => i.id === item.id ? item : i));
      queueWrite(tableName, 'update', item.id, item);
  };

  const remove = (id: string) => {
      setData(prev => prev.filter(i => i.id !== id));
      queueWrite(tableName, 'delete', id);
  };

  /** Adds the item, or replaces the one with the same id */
  const save = (item: T) => {
      setData(prev => prev.some(i => i.id === item.id) ? prev.map(i => i.id === item.id ? item : i) : [item, ...prev]);
      queueWrite(tableName, 'upsert', item.id, item);
  };

  return [data, setData, add, update, remove, save];
};

// Simplified hook for single object sync (Profile)
const useSyncedObject = <T extends { id: string }>(
    key: string, 
    tableName: string, 
    defaultValue: T
): [T, (item: T) => void] => {
    const [data, setData] = useState<T>(() => loadLocal(key, defaultValue));

    useEffect(() => {
        saveLocal(key, data);
    }, [key, data]);

    useEffect(() => {
        if (!supabase) return;
        const fetchData = async () => {
            if (!(await flushOutbox())) return;
            const { data: dbData } = await supabase.from(tableName).select('*').eq('id', defaultValue.id).maybeSingle();
            if (dbData) setData(toCamelCase(dbData));
        };
        fetchData();
        window.addEventListener('online', fetchData);
        window.addEventListener(SESSION_RENEWED_EVENT, fetchData);
        return () => {
            window.removeEventListener('online', fetchData);
            window.removeEventListener(SESSION_RENEWED_EVENT, fetchData);
        };
    }, [tableName]);

    const update = (item: T) => {
        setData(item);
        queueWrite(tableName, 'upsert', item.id, item);
    };

    return [data, update];
};

// Plain LocalStorage hook for non-synced settings
const useStickyState = <T,>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [value, setValue] = useState<T>(() => loadLocal(key, defaultValue));
  useEffect(() => {
    saveLocal(key, value);
  }, [key, value]);
  return [value, setValue];
};

/** The user is null when the app runs without a database, and so without a sign-in */
const App: React.FC<{ user: AppUser | null }> = ({ user }) => {
  const [currentView, setCurrentView] = useHashView();
  const [aiContextMode, setAiContextMode] = useState<'financial' | 'counselor'>('financial');
  const [subscriptionTab, setSubscriptionTab] = useState<Subscription['category']>('family');
  
  // -- State Management (Synced with Supabase) --
  const [properties, , addProperty, updateProperty, deleteProperty] = useSyncedState<Property>('fh_properties', 'properties', MOCK_PROPERTIES);
  const [reminders, setReminders, addReminder, updateReminder, removeReminder, saveReminder] = useSyncedState<Reminder>('fh_reminders', 'reminders', MOCK_REMINDERS);
  const [bills, setBills, addBill, updateBill, deleteBill] = useSyncedState<Bill>('fh_bills', 'bills', MOCK_BILLS);
  const [subscriptions, setSubscriptions, addSubscription, updateSubscription, deleteSubscription] = useSyncedState<Subscription>('fh_subscriptions', 'subscriptions', MOCK_SUBS);
  const [inventory, setInventory, addItem, updateItem, deleteItem] = useSyncedState<InventoryItem>('fh_inventory', 'inventory', MOCK_ITEMS);
  const [contacts, setContacts, addContact, , removeContact] = useSyncedState<Contact>('fh_contacts', 'contacts', MOCK_CONTACTS);
  
  const [meetingEntries, , , , removeMeetingEntry, saveMeetingEntry] = useSyncedState<MeetingEntry>('fh_meetings', 'meeting_entries', MOCK_MEETING_ENTRIES);

  const [userProfile, updateUserProfile] = useSyncedObject<UserProfile>('fh_profile', 'profiles', user ? { ...DEFAULT_PROFILE, id: user.id, name: user.name } : DEFAULT_PROFILE);

  // -- Local Only Settings --
  const [currentPropertyId, setCurrentPropertyId] = useStickyState<string>('fh_currentPropertyId', '1');
  const [appSettings, setAppSettings] = useStickyState<AppSettings>('fh_settings', DEFAULT_SETTINGS);
  // Income and tax numbers are private, so they never leave this device
  const [taxData, setTaxData] = useStickyState<TaxData>(privateKey('fh_tax', user), { name: '', tin: '', returns: {} });
  const [savedIncome, setIncome] = useStickyState<IncomeData>(privateKey('fh_income', user), EMPTY_INCOME);
  const income = useMemo(() => ({ ...EMPTY_INCOME, ...savedIncome }), [savedIncome]);
  useIncomeRates(income.records, setIncome);

  useLanguage(); // Everything below renders again in the new language
  useEffect(() => { setLanguage(appSettings.language).catch(error => console.error(error)); }, [appSettings.language]);
  const changeLanguage = (language: string) => setAppSettings(current => ({ ...current, language }));

  // --- Handlers ---
  const toggleReminder = (id: string) => {
    const r = reminders.find(r => r.id === id);
    if (r) updateReminder({ ...r, completed: !r.completed });
  };

  const openSubscriptions = (category: Subscription['category']) => {
    setSubscriptionTab(category);
    setCurrentView(ViewState.SUBSCRIPTIONS);
  };

  /** What only shows while this home is selected. Personal bills belong to no home. */
  const belongingsOf = (propertyId: string) => ({
    bills: bills.filter(b => b.propertyId === propertyId && b.category === 'family'),
    reminders: reminders.filter(r => r.propertyId === propertyId),
    items: inventory.filter(i => i.propertyId === propertyId),
  });

  const handleDeleteProperty = (id: string) => {
    const belongings = belongingsOf(id);
    belongings.bills.forEach(b => deleteBill(b.id));
    belongings.reminders.forEach(r => removeReminder(r.id));
    belongings.items.forEach(i => deleteItem(i.id));
    deleteProperty(id);
    if (currentPropertyId === id) {
        setCurrentPropertyId(properties.find(p => p.id !== id)?.id || '');
    }
  };

  const handleInviteMember = (email: string, role: Contact['role']) => {
      const name = email.split('@')[0];
      const newContact: Contact = {
          id: Date.now().toString(),
          name: name.charAt(0).toUpperCase() + name.slice(1),
          email: email,
          avatar: `https://ui-avatars.com/api/?name=${name}&background=random`,
          lastMessage: 'Joined the family group',
          online: true,
          role: role
      };
      addContact(newContact);
      alert(t('{email} is added to the family. The app sends no email, so tell them yourself.', { email }));
  };

  const handleUpdateSettings = (next: AppSettings) => {
    setAppSettings(next);
    if (next.currency === appSettings.currency) return;
    // Income and target keep the currency they were typed in. Only their totals follow the app.
    const typed: IncomeData = {
      ...income, monthly: monthlyLines(income, userProfile, appSettings.currency), target: targetOf(income, userProfile, appSettings.currency),
    };
    setIncome(typed);
    (getRates() ? Promise.resolve() : refreshRates().catch(error => console.error(error))).then(() => {
      const totals = monthlyTotals(getRates(), typed, userProfile, next.currency);
      if (totals.income.missing.length || totals.target.missing.length) return;
      updateUserProfile({ ...userProfile, monthlyIncome: Math.round(totals.income.amount * 100) / 100, monthlyExpenseTarget: Math.round(totals.target.amount * 100) / 100 });
    });
  };

  const handleAIRequest = (mode: 'financial' | 'counselor') => {
      setAiContextMode(mode);
      setCurrentView(ViewState.AI_ASSISTANT);
  };

  const renderContent = () => {
    switch (currentView) {
      case ViewState.HOME:
        return (
          <Dashboard 
            properties={properties}
            currentPropertyId={currentPropertyId}
            onPropertyChange={setCurrentPropertyId}
            reminders={reminders}
            bills={bills}
            onChangeView={setCurrentView}
            userProfile={userProfile}
            onAddBill={addBill}
            onAddReminder={addReminder}
            settings={appSettings}
            onChangeLanguage={changeLanguage}
          />
        );
      case ViewState.CALENDAR:
        return (
          <CalendarFeature 
            reminders={reminders}
            onToggleReminder={toggleReminder}
            onAddReminder={addReminder}
            onUpdateReminder={updateReminder}
            onDeleteReminder={removeReminder}
            contacts={contacts}
            currentPropertyId={currentPropertyId}
          />
        );
      case ViewState.INVENTORY:
        return (
          <InventoryFeature 
            items={inventory}
            currentPropertyId={currentPropertyId}
            onAddItem={addItem}
            onUpdateItem={updateItem}
            onDeleteItem={deleteItem}
          />
        );
      case ViewState.BILLS:
        return (
          <BillsFeature 
            bills={bills}
            subscriptions={subscriptions}
            currentPropertyId={currentPropertyId}
            properties={properties}
            reminders={reminders}
            onAddBill={addBill}
            onUpdateBill={updateBill}
            onDeleteBill={deleteBill}
            onAddSubscription={addSubscription}
            onOpenSubscriptions={openSubscriptions}
            onSaveReminder={saveReminder}
            onDeleteReminder={removeReminder}
            onAIRequest={() => handleAIRequest('financial')}
            settings={appSettings}
          />
        );
      case ViewState.SUBSCRIPTIONS:
        return (
            <SubscriptionsFeature 
                subscriptions={subscriptions} 
                initialTab={subscriptionTab}
                onAddSubscription={addSubscription}
                onUpdateSubscription={updateSubscription}
                onDeleteSubscription={deleteSubscription}
                onAIRequest={() => handleAIRequest('financial')}
                settings={appSettings}
            />
        );
      case ViewState.PROFILE:
          return (
              <ProfileFeature 
                profile={userProfile}
                onUpdateProfile={updateUserProfile}
                onAIRequest={() => handleAIRequest('financial')}
                bills={bills}
                settings={appSettings}
                onAddBill={addBill}
                onAddReminder={addReminder}
                currentPropertyId={currentPropertyId}
                income={income}
                onChangeIncome={setIncome}
                onOpenSettings={() => setCurrentView(ViewState.ADMIN)}
                onOpenTax={() => setCurrentView(ViewState.TAX)}
                onChangeLanguage={changeLanguage}
              />
          );
      case ViewState.AI_ASSISTANT:
        return (
            <AIAssistantFeature 
                bills={bills}
                subscriptions={subscriptions}
                profile={userProfile}
                income={income}
                initialMode={aiContextMode}
                settings={appSettings}
            />
        );
      case ViewState.CHAT:
        return (
            <ChatFeature contacts={contacts} currentUser="1" />
        );
      case ViewState.ADMIN:
        return (
            <AdminFeature 
                user={user}
                properties={properties} 
                contacts={contacts}
                appSettings={appSettings}
                onAddProperty={addProperty}
                onUpdateProperty={updateProperty}
                onDeleteProperty={handleDeleteProperty}
                belongingsOf={belongingsOf}
                onInviteMember={handleInviteMember}
                onRemoveMember={removeContact}
                onChangeView={setCurrentView}
                onUpdateSettings={handleUpdateSettings}
                userProfile={userProfile}
            />
        );
      case ViewState.TAX:
        return (
            <TaxFeature
                data={taxData}
                onChange={setTaxData}
                bills={bills}
                subscriptions={subscriptions}
                profile={userProfile}
                settings={appSettings}
                income={income}
                reminders={reminders}
                currentPropertyId={currentPropertyId}
                onSaveReminder={saveReminder}
                onRemoveReminder={removeReminder}
                onOpenSettings={() => setCurrentView(ViewState.ADMIN)}
                onOpenProfile={() => setCurrentView(ViewState.PROFILE)}
            />
        );
      case ViewState.MEETING:
        return (
            <MeetingFeature
                entries={meetingEntries}
                onSave={saveMeetingEntry}
                onRemove={removeMeetingEntry}
                bills={bills}
                subscriptions={subscriptions}
                reminders={reminders}
                contacts={contacts}
                profile={userProfile}
                settings={appSettings}
                currentPropertyId={currentPropertyId}
                onSaveReminder={saveReminder}
                onRemoveReminder={removeReminder}
            />
        );
      default:
        return <div className="p-10">{t('Page under construction...')}</div>;
    }
  };

  return (
    <div className="h-dvh flex text-slate-900 font-sans">
      <Sidebar currentView={currentView} language={appSettings.language} onChangeLanguage={changeLanguage} />
      <div className="flex-1 min-w-0 flex flex-col pt-safe">
        <PwaStatus />
        {/* The key resets the scroll position when the screen changes */}
        <main key={currentView} className="flex-1 min-h-0 overflow-y-auto">
          <Suspense fallback={<div className="h-full flex items-center justify-center text-slate-400"><Loader2 className="animate-spin" /></div>}>
            {renderContent()}
          </Suspense>
        </main>
        {currentView !== ViewState.ADMIN && <BottomNav currentView={currentView} />}
      </div>
    </div>
  );
};

export default App;
