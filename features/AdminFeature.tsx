import React, { useState, useRef } from 'react';
import { Property, Contact, ViewState, AppSettings, UserProfile, Bill, Reminder, InventoryItem } from '../types';
import { Home, Trash2, Plus, Users, ChevronRight, Settings, Mail, Loader2, Camera, Key, Globe, Coins, Brain } from 'lucide-react';
import Modal from '../components/Modal';
import InstallApp from '../components/InstallApp';
import Accounts from '../components/Accounts';
import SignOutButton from '../components/SignOutButton';
import { AppUser } from '../services/session';
import { readImage } from '../services/image';
import CurrencySelect from '../components/CurrencySelect';
import LanguageSelect from '../components/LanguageSelect';
import RatesCard from '../components/RatesCard';
import { Text, t, tName } from '../services/i18n';

interface AdminFeatureProps {
    user: AppUser | null;
    properties: Property[];
    contacts: Contact[];
    appSettings: AppSettings;
    userProfile: UserProfile;
    onAddProperty: (p: Property) => void;
    onUpdateProperty: (p: Property) => void;
    onDeleteProperty: (id: string) => void;
    /** What is deleted together with a home */
    belongingsOf: (propertyId: string) => { bills: Bill[]; reminders: Reminder[]; items: InventoryItem[] };
    onInviteMember: (email: string, role: Contact['role']) => void;
    onRemoveMember: (id: string) => void;
    onChangeView: (view: ViewState) => void;
    onUpdateSettings: (settings: AppSettings) => void;
}

const ROLES: Record<NonNullable<Contact['role']>, Text> = { spouse: 'Spouse', parent: 'Parent', child: 'Child', other: 'Other' };

const AdminFeature: React.FC<AdminFeatureProps> = ({ 
    user,
    properties, 
    contacts, 
    appSettings,
    userProfile,
    onAddProperty, 
    onUpdateProperty,
    onDeleteProperty,
    belongingsOf,
    onInviteMember,
    onRemoveMember,
    onChangeView,
    onUpdateSettings
}) => {
    // Property Modal State
    const [isPropModalOpen, setIsPropModalOpen] = useState(false);
    const [newProp, setNewProp] = useState({ name: '', address: '', imageUrl: '' });
    const [editingId, setEditingId] = useState<string | null>(null);
    const propertyFileRef = useRef<HTMLInputElement>(null);

    // Invite Member Modal State
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<Contact['role']>('spouse');
    const [isInviting, setIsInviting] = useState(false);

    // Settings Modal
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [tempSettings, setTempSettings] = useState<AppSettings>(appSettings);

    const handleOpenAddProperty = () => {
        setEditingId(null);
        setNewProp({ name: '', address: '', imageUrl: '' });
        setIsPropModalOpen(true);
    };

    const handleOpenEditProperty = (p: Property) => {
        setEditingId(p.id);
        setNewProp({ name: tName(p.name), address: p.address || '', imageUrl: p.imageUrl || '' });
        setIsPropModalOpen(true);
    };

    const handleSaveProperty = () => {
        if (newProp.name) {
            const before = properties.find(p => p.id === editingId);
            const property: Property = {
                id: before?.id ?? Date.now().toString(),
                // The sample home is saved in English and shown in each language, until someone renames it
                name: before && newProp.name === tName(before.name) ? before.name : newProp.name,
                address: newProp.address,
                imageUrl: newProp.imageUrl
            };
            if (before) onUpdateProperty(property);
            else onAddProperty(property);
            setIsPropModalOpen(false);
        }
    };

    const handleDeleteProperty = () => {
        const property = properties.find(p => p.id === editingId);
        if (!property) return;
        const { bills, reminders, items } = belongingsOf(property.id);
        if (window.confirm(t('Delete {name} and everything that belongs to it? Family bills: {bills}, reminders: {reminders}, items: {items}. This cannot be undone.', {
            name: tName(property.name), bills: bills.length, reminders: reminders.length, items: items.length,
        }))) {
            onDeleteProperty(property.id);
            setIsPropModalOpen(false);
        }
    };

    const handleRemoveMember = (contact: Contact) => {
        if (window.confirm(t('Remove {name} from the family? Reminders and meeting notes keep the name.', { name: tName(contact.name) }))) {
            onRemoveMember(contact.id);
        }
    };

    const handlePropertyImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // Allow picking the same file again
        if (file) {
            readImage(file).then(
                image => setNewProp(prev => ({ ...prev, imageUrl: image })),
                () => alert(t('This image format is not supported by your browser.'))
            );
        }
    };

    const handleSaveSettings = () => {
        onUpdateSettings(tempSettings);
        setIsSettingsModalOpen(false);
    };

    const handleSendInvite = () => {
        if (!inviteEmail.includes('@')) {
            alert(t('Please enter a valid email address'));
            return;
        }
        setIsInviting(true);
        // Simulate network delay for sending email
        setTimeout(() => {
            onInviteMember(inviteEmail, inviteRole);
            setIsInviting(false);
            setIsInviteModalOpen(false);
            setInviteEmail('');
            setInviteRole('spouse');
        }, 1500);
    };

    return (
        <div className="p-4 pb-8 lg:p-8 max-w-6xl mx-auto">
             <div className="flex items-center gap-3 mb-8">
                <button aria-label={t('Back to Home')} onClick={() => onChangeView(ViewState.HOME)} className="lg:hidden p-2 glass rounded-full text-slate-700">
                    <ChevronRight className="rotate-180" size={20} />
                </button>
                <h2 className="text-xl font-bold text-slate-800">{t('Admin Dashboard')}</h2>
            </div>

            {/* Admin Profile Card */}
            <div className="glass-tint p-6 rounded-3xl mb-8 flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold">
                    {userProfile.name.charAt(0)}
                </div>
                <div>
                    <h3 className="text-lg font-bold">{tName(userProfile.name)}</h3>
                </div>
                <button 
                    aria-label={t('App Configuration')}
                    onClick={() => { setTempSettings(appSettings); setIsSettingsModalOpen(true); }}
                    className="ml-auto p-2 bg-white/20 rounded-full cursor-pointer hover:bg-white/30"
                >
                    <Settings size={20} />
                </button>
            </div>

            {/* The desktop sidebar has its own */}
            <div className="lg:hidden mb-8 space-y-3 empty:hidden"><InstallApp /><SignOutButton /></div>

            {/* Settings Quick Access */}
            <section className="mb-8">
                <div className="flex items-center space-x-2 mb-4">
                    <Settings size={18} className="text-slate-700" />
                    <h3 className="font-bold text-slate-800">{t('Global Settings')}</h3>
                </div>
                <div 
                    onClick={() => { setTempSettings(appSettings); setIsSettingsModalOpen(true); }}
                    className="glass p-4 rounded-2xl flex justify-between items-center cursor-pointer hover:bg-white/70 transition-colors"
                >
                    <div>
                        <h4 className="font-bold text-slate-800 text-sm">{t('App Configuration')}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{t('Currency, Language, AI Model')}</p>
                    </div>
                    <ChevronRight size={16} className="text-slate-500" />
                </div>
                <RatesCard currency={appSettings.currency} />
            </section>

            <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start">
            {/* Properties Management */}
            <section>
                <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center space-x-2">
                        <Home size={18} className="text-indigo-600" />
                        <h3 className="font-bold text-slate-800">{t('Property Management')}</h3>
                    </div>
                    <button 
                        onClick={() => handleOpenAddProperty()}
                        className="text-xs font-medium text-indigo-700 glass px-3 py-1.5 rounded-full"
                    >
                        {t('+ Add Property')}
                    </button>
                </div>
                <div className="space-y-3">
                    {properties.map(p => (
                        <div 
                            key={p.id} 
                            onClick={() => handleOpenEditProperty(p)}
                            className="glass p-4 rounded-2xl flex items-center cursor-pointer hover:bg-white/70 transition-colors"
                        >
                            <div className="w-12 h-12 rounded-lg glass-inset mr-3 overflow-hidden flex-shrink-0">
                                {p.imageUrl ? (
                                    <img src={p.imageUrl} alt={tName(p.name)} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                                        <Home size={20} />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                {/* A button for the keyboard. The click is handled by the card. */}
                                <h4 className="font-bold text-slate-800 text-sm"><button className="text-left">{tName(p.name)}</button></h4>
                                <p className="text-xs text-slate-600 mt-0.5 max-w-[200px] truncate">{p.address || t('No address')}</p>
                            </div>
                            <ChevronRight size={16} className="text-slate-500" />
                        </div>
                    ))}
                </div>
            </section>

            {/* Family Members */}
            <section>
                <div className="flex items-center space-x-2 mb-4">
                    <Users size={18} className="text-emerald-600" />
                    <h3 className="font-bold text-slate-800">{t('Family Members')}</h3>
                </div>
                <div className="glass p-4 rounded-2xl">
                    <div className="space-y-4">
                        {contacts.map(c => (
                            <div key={c.id} className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <img src={c.avatar} className="w-10 h-10 rounded-full glass-inset" />
                                    <div>
                                        <div className="text-sm font-medium text-slate-700 flex items-center gap-1">
                                            {tName(c.name)}
                                            {c.role && <span className="text-[9px] glass-inset text-slate-600 px-1.5 py-0.5 rounded">{t(ROLES[c.role])}</span>}
                                        </div>
                                        {c.email && <div className="text-[10px] text-slate-600">{c.email}</div>}
                                    </div>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <span className="text-[10px] glass-inset text-slate-600 px-2 py-1 rounded-md">{t('Member')}</span>
                                    {/* The group chat has no role and stays */}
                                    {c.role && (
                                        <button 
                                            onClick={() => handleRemoveMember(c)}
                                            aria-label={t('Remove {name}', { name: tName(c.name) })}
                                            className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                         <div className="border-t border-slate-900/10 pt-3 mt-2 text-center">
                            <button 
                                onClick={() => setIsInviteModalOpen(true)}
                                className="text-xs text-indigo-600 font-medium w-full py-1 flex items-center justify-center gap-1"
                            >
                                <Plus size={14} />{' '}{t('Invite Family (Parents, Kids, Spouse)')}
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {user?.role === 'admin' && <Accounts user={user} />}
            </div>

            {/* Add/Edit Property Modal */}
            <Modal isOpen={isPropModalOpen} onClose={() => setIsPropModalOpen(false)} title={editingId ? t('Edit Property') : t('Add New Property')}>
                <div className="space-y-4">
                    {/* Photo Upload */}
                    <div 
                        onClick={() => propertyFileRef.current?.click()}
                        className="w-full h-32 glass-inset rounded-xl border-2 border-dashed border-slate-400/40 flex flex-col items-center justify-center cursor-pointer hover:bg-white/70 transition-colors overflow-hidden relative"
                    >
                         {newProp.imageUrl ? (
                             <img src={newProp.imageUrl} className="w-full h-full object-cover" />
                         ) : (
                             <div className="flex flex-col items-center text-slate-600">
                                 <Camera size={24} className="mb-2" />
                                 <span className="text-xs">{t('Add Property Photo')}</span>
                             </div>
                         )}
                         <input ref={propertyFileRef} type="file" accept="image/*" className="hidden" onChange={handlePropertyImageUpload} />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Property Name')}</label>
                        <input 
                            type="text" 
                            value={newProp.name} 
                            onChange={(e) => setNewProp({...newProp, name: e.target.value})}
                            className="w-full glass-field p-3 rounded-xl"
                            placeholder={t('e.g. Downtown Apartment')}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Full Address')}</label>
                        <input 
                            type="text" 
                            value={newProp.address} 
                            onChange={(e) => setNewProp({...newProp, address: e.target.value})}
                            className="w-full glass-field p-3 rounded-xl"
                            placeholder={t('Street / Unit')}
                        />
                    </div>
                    <div className="flex gap-3 pt-2">
                        {editingId && properties.length > 1 && (
                            <button 
                                onClick={handleDeleteProperty}
                                className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center space-x-2"
                            >
                                <Trash2 size={18} />
                                <span>{t('Delete')}</span>
                            </button>
                        )}
                        <button 
                            onClick={handleSaveProperty}
                            className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20"
                        >
                            {t('Save')}
                        </button>
                    </div>
                </div>
            </Modal>
            
            {/* Invite Member Modal */}
            <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title={t('Invite Family Member')}>
                <div className="space-y-6">
                    <div className="text-center">
                        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Mail size={24} />
                        </div>
                        <p className="text-sm text-slate-700">
                            {t('Adds them to your family list, the calendar and the family meeting. The app sends no email.')}
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Email Address')}</label>
                        <input 
                            type="email" 
                            value={inviteEmail} 
                            onChange={(e) => setInviteEmail(e.target.value)}
                            className="w-full glass-field p-3 rounded-xl"
                            placeholder={t('member@example.com')}
                        />
                    </div>

                     <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{t('Role')}</label>
                        <select 
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value as any)}
                            className="w-full glass-field p-3 rounded-xl"
                        >
                            <option value="spouse">{t('Spouse / Partner')}</option>
                            <option value="parent">{t('Parent')}</option>
                            <option value="child">{t('Child')}</option>
                            <option value="other">{t('Other')}</option>
                        </select>
                    </div>

                    <button 
                        onClick={handleSendInvite}
                        disabled={isInviting}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20 flex items-center justify-center space-x-2 disabled:opacity-70"
                    >
                        {isInviting ? (
                            <>
                                <Loader2 className="animate-spin" size={18} />
                                <span>{t('Sending...')}</span>
                            </>
                        ) : (
                            <span>{t('Send Invite')}</span>
                        )}
                    </button>
                </div>
            </Modal>

            {/* Global Settings Modal */}
            <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title={t('App Configuration')}>
                 <div className="space-y-6">
                    {/* Currency */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Coins size={18} />
                            <h3>{t('Currency')}</h3>
                        </div>
                        <CurrencySelect
                            aria-label={t('Currency')}
                            value={tempSettings.currency}
                            onChange={currency => setTempSettings({...tempSettings, currency})}
                            className="w-full p-3 glass-field rounded-xl"
                        />
                        <p className="text-xs text-slate-600 mt-1">{t('For totals. Each income, bill and subscription keeps its own currency.')}</p>
                    </div>

                    {/* Language */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Globe size={18} />
                            <h3>{t('Language')}</h3>
                        </div>
                        <LanguageSelect value={tempSettings.language} onChange={language => setTempSettings({...tempSettings, language})} className="w-full" />
                    </div>

                    <hr className="border-slate-900/10" />

                    {/* AI Configuration */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Brain size={18} />
                            <h3>{t('AI Configuration')}</h3>
                        </div>
                        
                        <div className="space-y-4 glass-inset p-4 rounded-xl">
                             {/* Provider */}
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">{t('AI Provider')}</label>
                                <select 
                                    value={tempSettings.aiProvider}
                                    onChange={(e) => setTempSettings({...tempSettings, aiProvider: e.target.value as any})}
                                    className="w-full p-3 glass-field rounded-xl"
                                >
                                    <option value="gemini">{t('Google Gemini')}</option>
                                    <option value="openai">{t('OpenAI (ChatGPT)')}</option>
                                    <option value="custom">{t('Custom (Other)')}</option>
                                </select>
                            </div>

                            {/* API Key */}
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">{t('API Key')}</label>
                                <div className="relative">
                                    <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                                    <input 
                                        type="password"
                                        value={tempSettings.aiApiKey}
                                        onChange={(e) => setTempSettings({...tempSettings, aiApiKey: e.target.value})}
                                        placeholder={tempSettings.aiProvider === 'gemini' ? t('Using default key if empty') : t('sk-...')}
                                        className="w-full pl-10 p-3 glass-field rounded-xl"
                                    />
                                </div>
                            </div>

                             {/* Model Selection */}
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">{t('Model Name')}</label>
                                <div className="relative">
                                    <input 
                                        type="text"
                                        value={tempSettings.aiModel}
                                        onChange={(e) => setTempSettings({...tempSettings, aiModel: e.target.value})}
                                        placeholder={tempSettings.aiProvider === 'gemini' ? t('gemini-2.5-flash') : t('gpt-4o')}
                                        className="w-full p-3 glass-field rounded-xl"
                                        list="model-suggestions"
                                    />
                                    <datalist id="model-suggestions">
                                        <option value="gemini-2.5-flash" />
                                        <option value="gemini-3-pro-preview" />
                                        <option value="gpt-4o" />
                                        <option value="gpt-4-turbo" />
                                        <option value="gpt-3.5-turbo" />
                                    </datalist>
                                </div>
                                <p className="text-[10px] text-slate-600 mt-1">{t('Enter the exact model ID (e.g., gemini-2.5-flash, gpt-4o)')}</p>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={handleSaveSettings}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20"
                    >
                        {t('Save Configuration')}
                    </button>
                 </div>
            </Modal>
        </div>
    );
};

export default AdminFeature;