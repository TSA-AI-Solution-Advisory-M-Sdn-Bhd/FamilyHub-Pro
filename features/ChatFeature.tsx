import React, { useState, useRef, useEffect } from 'react';
import { Contact, ChatMessage } from '../types';
import { Phone, Video, Mic, Send, Image as ImageIcon, MoreVertical } from 'lucide-react';
import { t, tName } from '../services/i18n';

interface ChatFeatureProps {
    contacts: Contact[];
    currentUser: string;
}

const ChatFeature: React.FC<ChatFeatureProps> = ({ contacts, currentUser }) => {
    const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: '1', senderId: '2', text: t('Check the electricity bill this month, it seems high.'), timestamp: Date.now() - 3600000, isMe: false },
        { id: '2', senderId: '1', text: t('Okay, checking now.'), timestamp: Date.now() - 3500000, isMe: true },
    ]);
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const activeContact = contacts.find(c => c.id === selectedContactId);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, selectedContactId]);

    const handleSend = () => {
        if (!inputText.trim()) return;
        const newMsg: ChatMessage = {
            id: Date.now().toString(),
            senderId: currentUser,
            text: inputText,
            timestamp: Date.now(),
            isMe: true
        };
        setMessages([...messages, newMsg]);
        setInputText('');
    };

    // Phones show the list or the conversation; desktop shows both side by side
    const contactList = (
            <div className={`${activeContact ? 'hidden lg:block' : 'block'} w-full lg:w-80 shrink-0 p-4 glass rounded-3xl overflow-y-auto`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-800">{t('Family Contacts')}</h2>
                    <div className="w-8 h-8 glass-inset rounded-full flex items-center justify-center">
                        <MoreVertical size={18} className="text-slate-600" />
                    </div>
                </div>
                
                {/* Status Stories (Quick Call) */}
                <div className="flex space-x-4 overflow-x-auto no-scrollbar mb-8 py-2">
                     <div className="flex flex-col items-center space-y-1">
                        <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-600">
                            <PlusIcon />
                        </div>
                        <span className="text-xs text-slate-600">{t('Add')}</span>
                    </div>
                    {contacts.map(contact => (
                        <div key={contact.id} className="flex flex-col items-center space-y-1 cursor-pointer">
                            <div className="w-14 h-14 rounded-full p-0.5 border-2 border-indigo-500">
                                <img src={contact.avatar} alt={tName(contact.name)} className="w-full h-full rounded-full object-cover" />
                            </div>
                            <span className="text-xs text-slate-700 font-medium">{tName(contact.name)}</span>
                        </div>
                    ))}
                </div>

                <div className="space-y-1">
                    {contacts.map(contact => (
                        <button key={contact.id} onClick={() => setSelectedContactId(contact.id)} className={`w-full text-left flex items-center space-x-4 p-3 hover:bg-white/60 rounded-2xl transition-colors ${contact.id === selectedContactId ? 'lg:bg-white/70' : ''}`}>
                            <img src={contact.avatar} alt={tName(contact.name)} className="w-12 h-12 rounded-full object-cover glass-inset" />
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center">
                                    <h4 className="font-bold text-slate-800">{tName(contact.name)}</h4>
                                    <span className="text-xs text-slate-600">10:30</span>
                                </div>
                                <p className="text-sm text-slate-600 truncate mt-1">{tName(contact.lastMessage)}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
    );

    if (!activeContact) {
        return (
            <div className="flex h-full gap-4 p-4 pb-nav lg:p-8 max-w-6xl mx-auto">
                {contactList}
                <p className="hidden lg:flex flex-1 items-center justify-center text-sm text-slate-600 glass rounded-3xl">{t('Select a contact to start chatting')}</p>
            </div>
        );
    }

    // Active Chat View
    return (
      <div className="flex h-full gap-4 p-4 pb-nav lg:p-8 max-w-6xl mx-auto">
        {contactList}
        <div className="flex-1 min-w-0 flex flex-col glass rounded-3xl overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex justify-between items-center border-b border-slate-900/10">
                <div className="flex items-center gap-3">
                    <button aria-label={t('Back to contacts')} onClick={() => setSelectedContactId(null)} className="lg:hidden text-slate-600">
                        <ChevronLeftIcon />
                    </button>
                    <img src={activeContact.avatar} className="w-10 h-10 rounded-full" alt={t('avatar')} />
                    <div>
                        <h4 className="font-bold text-slate-800 text-sm">{tName(activeContact.name)}</h4>
                        <p className="text-[10px] text-green-700 font-medium">{t('Online')}</p>
                    </div>
                </div>
                <div className="flex space-x-4 text-indigo-600">
                    <Phone size={22} className="cursor-pointer hover:opacity-70"/>
                    <Video size={22} className="cursor-pointer hover:opacity-70"/>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] p-3 rounded-2xl text-sm ${msg.isMe ? 'bg-indigo-600 text-white rounded-tr-none' : 'glass-raised text-slate-800 rounded-tl-none'}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-slate-900/10">
                <div className="flex items-center space-x-2">
                     <button className="p-2 glass-inset rounded-full text-slate-600">
                        <ImageIcon size={20} />
                    </button>
                    <input 
                        type="text" 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={t('Send message...')}
                        className="flex-1 min-w-0 glass-field rounded-full px-4 py-2 text-sm"
                    />
                     <button className="p-2 glass-inset rounded-full text-slate-600">
                        <Mic size={20} />
                    </button>
                    {inputText && (
                         <button aria-label={t('Send')} onClick={handleSend} className="p-2 bg-indigo-600 rounded-full text-white animate-fadeIn">
                            <Send size={18} />
                        </button>
                    )}
                </div>
            </div>
        </div>
      </div>
    );
};

const PlusIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);

const ChevronLeftIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
);

export default ChatFeature;