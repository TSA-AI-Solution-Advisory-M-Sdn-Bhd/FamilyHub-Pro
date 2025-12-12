
import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import Dashboard from './features/Dashboard';
import CalendarFeature from './features/CalendarFeature';
import InventoryFeature from './features/InventoryFeature';
import BillsFeature from './features/BillsFeature';
import SubscriptionsFeature from './features/SubscriptionsFeature';
import ChatFeature from './features/ChatFeature';
import AdminFeature from './features/AdminFeature';
import AIAssistantFeature from './features/AIAssistantFeature';
import ProfileFeature from './features/ProfileFeature';
import { ViewState, Property, Reminder, InventoryItem, Bill, Subscription, Contact, SystemPrompts, UserProfile, AppSettings } from './types';
import { supabase, toCamelCase, toSnakeCase } from './services/supabaseClient';

// --- Mock Data Initialization (Fallback) ---
const MOCK_PROPERTIES: Property[] = [
  { id: '1', name: 'Happy Home (Main)', address: '123 Maple Street, NY', imageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=300&q=80' },
];
const MOCK_REMINDERS: Reminder[] = [];
const MOCK_ITEMS: InventoryItem[] = [];
const MOCK_BILLS: Bill[] = [];
const MOCK_SUBS: Subscription[] = [];
const MOCK_CONTACTS: Contact[] = [
    { id: '1', name: 'Family Group', avatar: 'https://ui-avatars.com/api/?name=Family&background=6366f1&color=fff', lastMessage: 'Welcome to FamilyHub!', online: true }
];

const DEFAULT_PROFILE: UserProfile = { 
  id: 'admin', 
  name: 'Admin User', 
  monthlyIncome: 0, 
  monthlyExpenseTarget: 5000, 
  language: 'en',
  subscriptionPlan: 'free',
  isPro: false
};

const DEFAULT_SETTINGS: AppSettings = {
  currency: 'CNY', language: 'en', aiProvider: 'gemini', aiApiKey: '', aiModel: 'gemini-2.5-flash'
};

const DEFAULT_PROMPTS: SystemPrompts = {
  financialFamily: 'You are a professional family financial planner. Please analyze the family expense structure, bills, and subscriptions, and provide suggestions for optimizing family spending.',
  financialPersonal: 'You are a personal financial coach. Please analyze spending habits based on personal income, bills, and subscriptions to help the user achieve savings goals.',
  counselor: 'You are a warm family counselor. Please listen to the user\'s family troubles and provide empathetic, supportive responses to help maintain family harmony.'
};

// --- Storage & Sync Helper ---
// This hook manages LocalStorage (for speed/offline) AND Supabase (for sync)
const useSyncedState = <T extends { id: string }>(
    key: string, 
    tableName: string, 
    defaultValue: T[]
): [T[], React.Dispatch<React.SetStateAction<T[]>>, (item: T) => void, (item: T) => void, (id: string) => void] => {
  
  // 1. Initialize from LocalStorage
  const [data, setData] = useState<T[]>(() => {
    const stickyValue = window.localStorage.getItem(key);
    return stickyValue !== null ? JSON.parse(stickyValue) : defaultValue;
  });

  // 2. Persist to LocalStorage whenever data changes
  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(data));
  }, [key, data]);

  // 3. Supabase Sync Logic
  useEffect(() => {
      if (!supabase) return;

      // Fetch initial data from DB
      const fetchData = async () => {
          const { data: dbData, error } = await supabase.from(tableName).select('*');
          if (!error && dbData) {
              // Merge strategy: Server wins on load. 
              // Convert Snake (DB) -> Camel (App)
              setData(toCamelCase(dbData));
          }
      };
      fetchData();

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

      return () => { supabase.removeChannel(channel); };
  }, [tableName]);

  // 4. Action Wrappers (Update Local + Send to DB)
  const add = async (item: T) => {
      // Optimistic Update
      setData(prev => [item, ...prev]); 
      if (supabase) {
          const { error } = await supabase.from(tableName).insert(toSnakeCase(item));
          if (error) console.error(`Supabase Insert Error (${tableName}):`, error);
      }
  };

  const update = async (item: T) => {
      // Optimistic Update
      setData(prev => prev.map(i => i.id === item.id ? item : i));
      if (supabase) {
           const { error } = await supabase.from(tableName).update(toSnakeCase(item)).eq('id', item.id);
           if (error) console.error(`Supabase Update Error (${tableName}):`, error);
      }
  };

  const remove = async (id: string) => {
      // Optimistic Update
      setData(prev => prev.filter(i => i.id !== id));
      if (supabase) {
          const { error } = await supabase.from(tableName).delete().eq('id', id);
          if (error) console.error(`Supabase Delete Error (${tableName}):`, error);
      }
  };

  return [data, setData, add, update, remove];
};

// Simplified hook for single object sync (Profile)
const useSyncedObject = <T extends { id: string }>(
    key: string, 
    tableName: string, 
    defaultValue: T
): [T, (item: T) => void] => {
    const [data, setData] = useState<T>(() => {
        const stickyValue = window.localStorage.getItem(key);
        return stickyValue !== null ? JSON.parse(stickyValue) : defaultValue;
    });

    useEffect(() => {
        window.localStorage.setItem(key, JSON.stringify(data));
    }, [key, data]);

    useEffect(() => {
        if (!supabase) return;
        const fetchData = async () => {
            const { data: dbData } = await supabase.from(tableName).select('*').eq('id', defaultValue.id).single();
            if (dbData) setData(toCamelCase(dbData));
        };
        fetchData();
    }, [tableName]);

    const update = async (item: T) => {
        setData(item);
        if (supabase) {
            // Upsert (Insert or Update)
            await supabase.from(tableName).upsert(toSnakeCase(item));
        }
    };

    return [data, update];
};

// Plain LocalStorage hook for non-synced settings
const useStickyState = <T,>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [value, setValue] = useState<T>(() => {
    const stickyValue = window.localStorage.getItem(key);
    return stickyValue !== null ? JSON.parse(stickyValue) : defaultValue;
  });
  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.HOME);
  const [aiContextMode, setAiContextMode] = useState<'family' | 'personal' | 'counselor'>('family');
  
  // -- State Management (Synced with Supabase) --
  const [properties, , addProperty, , deleteProperty] = useSyncedState<Property>('fh_properties', 'properties', MOCK_PROPERTIES);
  const [reminders, setReminders, addReminder, updateReminder, ] = useSyncedState<Reminder>('fh_reminders', 'reminders', MOCK_REMINDERS);
  const [bills, setBills, addBill, updateBill, ] = useSyncedState<Bill>('fh_bills', 'bills', MOCK_BILLS);
  const [subscriptions, setSubscriptions, addSubscription, updateSubscription, deleteSubscription] = useSyncedState<Subscription>('fh_subscriptions', 'subscriptions', MOCK_SUBS);
  const [inventory, setInventory, addItem, updateItem, deleteItem] = useSyncedState<InventoryItem>('fh_inventory', 'inventory', MOCK_ITEMS);
  const [contacts, setContacts, addContact, , ] = useSyncedState<Contact>('fh_contacts', 'contacts', MOCK_CONTACTS);
  
  const [userProfile, updateUserProfile] = useSyncedObject<UserProfile>('fh_profile', 'profiles', DEFAULT_PROFILE);

  // -- Local Only Settings --
  const [currentPropertyId, setCurrentPropertyId] = useStickyState<string>('fh_currentPropertyId', '1');
  const [appSettings, setAppSettings] = useStickyState<AppSettings>('fh_settings', DEFAULT_SETTINGS);
  const [systemPrompts, setSystemPrompts] = useStickyState<SystemPrompts>('fh_prompts', DEFAULT_PROMPTS);

  // --- Handlers ---
  const toggleReminder = (id: string) => {
    const r = reminders.find(r => r.id === id);
    if (r) updateReminder({ ...r, completed: !r.completed });
  };

  const handlePayBill = (id: string) => {
    const b = bills.find(b => b.id === id);
    if (b) updateBill({ ...b, isPaid: true });
  };

  const handleDeleteProperty = (id: string) => {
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
      alert(`Invitation sent to ${email} as ${role}.`);
  };

  const handleAIRequest = (mode: 'family' | 'personal' | 'counselor') => {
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
          />
        );
      case ViewState.CALENDAR:
        return (
          <CalendarFeature 
            reminders={reminders}
            onToggleReminder={toggleReminder}
            onAddReminder={addReminder}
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
            onAddBill={addBill}
            onAddSubscription={addSubscription}
            onPayBill={handlePayBill}
            onAddReminder={addReminder}
            onAIRequest={handleAIRequest}
            settings={appSettings}
          />
        );
      case ViewState.SUBSCRIPTIONS:
        return (
            <SubscriptionsFeature 
                subscriptions={subscriptions} 
                onAddSubscription={addSubscription}
                onUpdateSubscription={updateSubscription}
                onDeleteSubscription={deleteSubscription}
                onAIRequest={handleAIRequest}
                settings={appSettings}
            />
        );
      case ViewState.PROFILE:
          return (
              <ProfileFeature 
                profile={userProfile}
                onUpdateProfile={updateUserProfile}
                onAIRequest={handleAIRequest}
                bills={bills}
                settings={appSettings}
                onAddBill={addBill}
                onAddReminder={addReminder}
                currentPropertyId={currentPropertyId}
              />
          );
      case ViewState.AI_ASSISTANT:
        return (
            <AIAssistantFeature 
                bills={bills}
                subscriptions={subscriptions}
                profile={userProfile}
                systemPrompts={systemPrompts}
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
                properties={properties} 
                contacts={contacts}
                systemPrompts={systemPrompts}
                appSettings={appSettings}
                onAddProperty={addProperty}
                onDeleteProperty={handleDeleteProperty}
                onInviteMember={handleInviteMember}
                onChangeView={setCurrentView}
                onUpdateSystemPrompts={setSystemPrompts}
                onUpdateSettings={setAppSettings}
                userProfile={userProfile}
            />
        );
      default:
        return <div className="p-10">Page under construction...</div>;
    }
  };

  const shouldShowNav = currentView !== ViewState.ADMIN;

  return (
    <div 
      className="bg-slate-50 min-h-screen text-slate-900 font-sans max-w-lg mx-auto shadow-2xl overflow-hidden relative"
      style={{ transform: 'translate(0)' }} 
    >
      <main className="h-full overflow-y-auto no-scrollbar">
        {renderContent()}
      </main>

      {shouldShowNav && (
          <Navigation currentView={currentView} onChangeView={setCurrentView} />
      )}
    </div>
  );
};

export default App;
