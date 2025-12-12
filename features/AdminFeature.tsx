
import React, { useState, useRef } from 'react';
import { Property, Contact, ViewState, SystemPrompts, AppSettings, UserProfile } from '../types';
import { Home, Trash2, Plus, Users, ChevronRight, Settings, MessageSquare, Mail, Loader2, Image as ImageIcon, Camera, Globe, Coins, Brain, Key, Crown } from 'lucide-react';
import Modal from '../components/Modal';
import { WORLD_CURRENCIES, WORLD_LANGUAGES } from '../constants';

interface AdminFeatureProps {
    properties: Property[];
    contacts: Contact[];
    systemPrompts: SystemPrompts;
    appSettings: AppSettings;
    userProfile: UserProfile;
    onAddProperty: (p: Property) => void;
    onDeleteProperty: (id: string) => void;
    onInviteMember: (email: string, role: Contact['role']) => void;
    onChangeView: (view: ViewState) => void;
    onUpdateSystemPrompts: (prompts: SystemPrompts) => void;
    onUpdateSettings: (settings: AppSettings) => void;
}

const AdminFeature: React.FC<AdminFeatureProps> = ({ 
    properties, 
    contacts, 
    systemPrompts,
    appSettings,
    userProfile,
    onAddProperty, 
    onDeleteProperty,
    onInviteMember,
    onChangeView,
    onUpdateSystemPrompts,
    onUpdateSettings
}) => {
    // Property Modal State
    const [isAddPropModalOpen, setIsAddPropModalOpen] = useState(false);
    const [newProp, setNewProp] = useState({ name: '', address: '', imageUrl: '' });
    const propertyFileRef = useRef<HTMLInputElement>(null);

    // AI Config Modal State
    const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
    const [tempPrompts, setTempPrompts] = useState<SystemPrompts>(systemPrompts);

    // Invite Member Modal State
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<Contact['role']>('spouse');
    const [isInviting, setIsInviting] = useState(false);

    // Settings Modal
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [tempSettings, setTempSettings] = useState<AppSettings>(appSettings);

    const handleSaveProperty = () => {
        if (newProp.name) {
            onAddProperty({
                id: Date.now().toString(),
                name: newProp.name,
                address: newProp.address,
                imageUrl: newProp.imageUrl
            });
            setIsAddPropModalOpen(false);
            setNewProp({ name: '', address: '', imageUrl: '' });
        }
    };

    const handlePropertyImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setNewProp(prev => ({ ...prev, imageUrl: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSavePrompts = () => {
        onUpdateSystemPrompts(tempPrompts);
        setIsPromptModalOpen(false);
    };

    const handleSaveSettings = () => {
        onUpdateSettings(tempSettings);
        setIsSettingsModalOpen(false);
    };

    const handleSendInvite = () => {
        if (!inviteEmail.includes('@')) {
            alert('Please enter a valid email address');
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

    const handleOpenInvite = () => {
        if (!userProfile.isPro && contacts.length > 1) {
            // Already has user + someone else (or just strictly enforce Pro for any invite)
            alert("Upgrade to Family Plan to invite Parents, Kids, and Spouse.");
            return;
        }
        setIsInviteModalOpen(true);
    };

    return (
        <div className="p-4 pb-24 bg-slate-50 min-h-screen">
             <div className="flex items-center space-x-3 mb-8">
                <button onClick={() => onChangeView(ViewState.HOME)} className="p-2 bg-white rounded-full text-slate-500 shadow-sm">
                    <ChevronRight className="rotate-180" size={20} />
                </button>
                <h2 className="text-xl font-bold text-slate-800">Admin Dashboard</h2>
            </div>

            {/* Admin Profile Card */}
            <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl shadow-slate-200 mb-8 flex items-center space-x-4 relative overflow-hidden">
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-2xl font-bold z-10">
                    {userProfile.name.charAt(0)}
                </div>
                <div className="z-10">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                        {userProfile.name}
                        {userProfile.isPro && <Crown size={16} className="text-amber-400 fill-amber-400" />}
                    </h3>
                    <p className="text-slate-400 text-xs">{userProfile.isPro ? 'Pro Subscription' : 'Free Plan'}</p>
                </div>
                <div 
                    onClick={() => { setTempSettings(appSettings); setIsSettingsModalOpen(true); }}
                    className="ml-auto p-2 bg-white/10 rounded-full cursor-pointer hover:bg-white/20 z-10"
                >
                    <Settings size={20} />
                </div>
                {userProfile.isPro && <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/30 blur-3xl rounded-full"></div>}
            </div>

            {/* Settings Quick Access */}
            <section className="mb-8">
                <div className="flex items-center space-x-2 mb-4">
                    <Settings size={18} className="text-slate-600" />
                    <h3 className="font-bold text-slate-800">Global Settings</h3>
                </div>
                <div 
                    onClick={() => { setTempSettings(appSettings); setIsSettingsModalOpen(true); }}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center cursor-pointer hover:bg-slate-50 transition-colors"
                >
                    <div>
                        <h4 className="font-bold text-slate-800 text-sm">App Configuration</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Currency, Language, AI Model</p>
                    </div>
                    <ChevronRight size={16} className="text-slate-300" />
                </div>
            </section>

            {/* AI Config */}
            <section className="mb-8">
                <div className="flex items-center space-x-2 mb-4">
                    <MessageSquare size={18} className="text-purple-600" />
                    <h3 className="font-bold text-slate-800">AI Personalities</h3>
                </div>
                <div 
                    onClick={() => { setTempPrompts(systemPrompts); setIsPromptModalOpen(true); }}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center cursor-pointer hover:bg-purple-50 transition-colors"
                >
                    <div>
                        <h4 className="font-bold text-slate-800 text-sm">System Prompts</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Configure personas for Finance & Counseling</p>
                    </div>
                    <ChevronRight size={16} className="text-slate-300" />
                </div>
            </section>

            {/* Properties Management */}
            <section className="mb-8">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center space-x-2">
                        <Home size={18} className="text-indigo-600" />
                        <h3 className="font-bold text-slate-800">Property Management</h3>
                    </div>
                    <button 
                        onClick={() => setIsAddPropModalOpen(true)}
                        className="text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full"
                    >
                        + Add Property
                    </button>
                </div>
                <div className="space-y-3">
                    {properties.map(p => (
                        <div key={p.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center">
                            <div className="w-12 h-12 rounded-lg bg-slate-100 mr-3 overflow-hidden flex-shrink-0">
                                {p.imageUrl ? (
                                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                        <Home size={20} />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <h4 className="font-bold text-slate-800 text-sm">{p.name}</h4>
                                <p className="text-xs text-slate-400 mt-0.5 max-w-[200px] truncate">{p.address || 'No address'}</p>
                            </div>
                            {properties.length > 1 && (
                                <button 
                                    onClick={() => onDeleteProperty(p.id)}
                                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Family Members */}
            <section>
                <div className="flex items-center space-x-2 mb-4">
                    <Users size={18} className="text-emerald-600" />
                    <h3 className="font-bold text-slate-800">Family Members</h3>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <div className="space-y-4">
                        {contacts.map(c => (
                            <div key={c.id} className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <img src={c.avatar} className="w-10 h-10 rounded-full bg-slate-100" />
                                    <div>
                                        <div className="text-sm font-medium text-slate-700 flex items-center gap-1">
                                            {c.name}
                                            {c.role && <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">{c.role}</span>}
                                        </div>
                                        {c.email && <div className="text-[10px] text-slate-400">{c.email}</div>}
                                    </div>
                                </div>
                                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-md">Member</span>
                            </div>
                        ))}
                         <div className="border-t border-slate-50 pt-3 mt-2 text-center">
                            <button 
                                onClick={handleOpenInvite}
                                className="text-xs text-indigo-600 font-medium w-full py-1 flex items-center justify-center gap-1"
                            >
                                <Plus size={14} /> Invite Family (Parents, Kids, Spouse)
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Add Property Modal */}
            <Modal isOpen={isAddPropModalOpen} onClose={() => setIsAddPropModalOpen(false)} title="Add New Property">
                <div className="space-y-4">
                    {/* Photo Upload */}
                    <div 
                        onClick={() => propertyFileRef.current?.click()}
                        className="w-full h-32 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors overflow-hidden relative"
                    >
                         {newProp.imageUrl ? (
                             <img src={newProp.imageUrl} className="w-full h-full object-cover" />
                         ) : (
                             <div className="flex flex-col items-center text-slate-400">
                                 <Camera size={24} className="mb-2" />
                                 <span className="text-xs">Add Property Photo</span>
                             </div>
                         )}
                         <input ref={propertyFileRef} type="file" accept="image/*" className="hidden" onChange={handlePropertyImageUpload} />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Property Name</label>
                        <input 
                            type="text" 
                            value={newProp.name} 
                            onChange={(e) => setNewProp({...newProp, name: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                            placeholder="e.g. Downtown Apartment"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Full Address</label>
                        <input 
                            type="text" 
                            value={newProp.address} 
                            onChange={(e) => setNewProp({...newProp, address: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                            placeholder="Street / Unit"
                        />
                    </div>
                    <button 
                        onClick={handleSaveProperty}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold mt-2 shadow-lg shadow-indigo-200"
                    >
                        Save
                    </button>
                </div>
            </Modal>
            
            {/* Invite Member Modal */}
            <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Family Member">
                <div className="space-y-6">
                    <div className="text-center">
                        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Mail size={24} />
                        </div>
                        <p className="text-sm text-slate-600">
                            Enter their email. They will get access to your properties and shared calendar.
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Email Address</label>
                        <input 
                            type="email" 
                            value={inviteEmail} 
                            onChange={(e) => setInviteEmail(e.target.value)}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                            placeholder="member@example.com"
                        />
                    </div>

                     <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Role</label>
                        <select 
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value as any)}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none"
                        >
                            <option value="spouse">Spouse / Partner</option>
                            <option value="parent">Parent</option>
                            <option value="child">Child</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <button 
                        onClick={handleSendInvite}
                        disabled={isInviting}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-200 flex items-center justify-center space-x-2 disabled:opacity-70"
                    >
                        {isInviting ? (
                            <>
                                <Loader2 className="animate-spin" size={18} />
                                <span>Sending...</span>
                            </>
                        ) : (
                            <span>Send Invite</span>
                        )}
                    </button>
                </div>
            </Modal>

            {/* Global Settings Modal */}
            <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="App Configuration">
                 <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
                    {/* Currency */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Coins size={18} />
                            <h3>Currency</h3>
                        </div>
                        <select 
                            value={tempSettings.currency}
                            onChange={(e) => setTempSettings({...tempSettings, currency: e.target.value})}
                            className="w-full p-3 bg-slate-50 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                        >
                             {WORLD_CURRENCIES.map(curr => (
                                <option key={curr.code} value={curr.code}>{curr.code} - {curr.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Language */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Globe size={18} />
                            <h3>Language</h3>
                        </div>
                         <select 
                            value={tempSettings.language}
                            onChange={(e) => setTempSettings({...tempSettings, language: e.target.value})}
                            className="w-full p-3 bg-slate-50 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                        >
                            {WORLD_LANGUAGES.map(lang => (
                                <option key={lang.code} value={lang.code}>{lang.name}</option>
                            ))}
                        </select>
                    </div>

                    <hr className="border-slate-100" />

                    {/* AI Configuration */}
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-slate-700 font-bold">
                            <Brain size={18} />
                            <h3>AI Configuration</h3>
                        </div>
                        
                        <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                             {/* Provider */}
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">AI Provider</label>
                                <select 
                                    value={tempSettings.aiProvider}
                                    onChange={(e) => setTempSettings({...tempSettings, aiProvider: e.target.value as any})}
                                    className="w-full p-3 bg-white rounded-xl outline-none border border-slate-200 focus:border-indigo-200"
                                >
                                    <option value="gemini">Google Gemini</option>
                                    <option value="openai">OpenAI (ChatGPT)</option>
                                    <option value="custom">Custom (Other)</option>
                                </select>
                            </div>

                            {/* API Key */}
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">API Key</label>
                                <div className="relative">
                                    <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input 
                                        type="password"
                                        value={tempSettings.aiApiKey}
                                        onChange={(e) => setTempSettings({...tempSettings, aiApiKey: e.target.value})}
                                        placeholder={tempSettings.aiProvider === 'gemini' ? "Using default key if empty" : "sk-..."}
                                        className="w-full pl-10 p-3 bg-white rounded-xl outline-none border border-slate-200 focus:border-indigo-200"
                                    />
                                </div>
                            </div>

                             {/* Model Selection */}
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Model Name</label>
                                <div className="relative">
                                    <input 
                                        type="text"
                                        value={tempSettings.aiModel}
                                        onChange={(e) => setTempSettings({...tempSettings, aiModel: e.target.value})}
                                        placeholder={tempSettings.aiProvider === 'gemini' ? "gemini-2.5-flash" : "gpt-4o"}
                                        className="w-full p-3 bg-white rounded-xl outline-none border border-slate-200 focus:border-indigo-200"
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
                                <p className="text-[10px] text-slate-400 mt-1">Enter the exact model ID (e.g., gemini-2.5-flash, gpt-4o)</p>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={handleSaveSettings}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-200"
                    >
                        Save Configuration
                    </button>
                 </div>
            </Modal>

            {/* Edit Prompts Modal */}
            <Modal isOpen={isPromptModalOpen} onClose={() => setIsPromptModalOpen(false)} title="AI Personalities">
                <div className="space-y-4 max-h-[70vh] overflow-y-auto">
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Financial Planner AI (Family)</label>
                        <textarea 
                            value={tempPrompts.financialFamily} 
                            onChange={(e) => setTempPrompts({...tempPrompts, financialFamily: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 h-20 text-xs"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Financial Advisor AI (Personal)</label>
                        <textarea 
                            value={tempPrompts.financialPersonal} 
                            onChange={(e) => setTempPrompts({...tempPrompts, financialPersonal: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 h-20 text-xs"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Counselor AI</label>
                         <textarea 
                            value={tempPrompts.counselor} 
                            onChange={(e) => setTempPrompts({...tempPrompts, counselor: e.target.value})}
                            className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 h-20 text-xs"
                        />
                    </div>
                    <button 
                        onClick={handleSavePrompts}
                        className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold mt-2 shadow-lg shadow-indigo-200"
                    >
                        Save Personalities
                    </button>
                </div>
            </Modal>
        </div>
    );
};

export default AdminFeature;
