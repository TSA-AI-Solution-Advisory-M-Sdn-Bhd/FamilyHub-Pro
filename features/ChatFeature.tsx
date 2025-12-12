import React, { useState, useRef, useEffect } from 'react';
import { Contact, ChatMessage } from '../types';
import { Phone, Video, Mic, Send, Image as ImageIcon, MoreVertical } from 'lucide-react';

interface ChatFeatureProps {
    contacts: Contact[];
    currentUser: string;
}

const ChatFeature: React.FC<ChatFeatureProps> = ({ contacts, currentUser }) => {
    const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: '1', senderId: '2', text: 'Check the electricity bill this month, it seems high.', timestamp: Date.now() - 3600000, isMe: false },
        { id: '2', senderId: '1', text: 'Okay, checking now.', timestamp: Date.now() - 3500000, isMe: true },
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

    // Chat List View
    if (!selectedContactId) {
        return (
            <div className="p-4 pb-24">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-800">Family Contacts</h2>
                    <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                        <MoreVertical size={18} className="text-slate-500" />
                    </div>
                </div>
                
                {/* Status Stories (Quick Call) */}
                <div className="flex space-x-4 overflow-x-auto no-scrollbar mb-8 py-2">
                     <div className="flex flex-col items-center space-y-1">
                        <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                            <PlusIcon />
                        </div>
                        <span className="text-xs text-slate-500">Add</span>
                    </div>
                    {contacts.map(contact => (
                        <div key={contact.id} className="flex flex-col items-center space-y-1 cursor-pointer">
                            <div className="w-14 h-14 rounded-full p-0.5 border-2 border-indigo-500">
                                <img src={contact.avatar} alt={contact.name} className="w-full h-full rounded-full object-cover" />
                            </div>
                            <span className="text-xs text-slate-700 font-medium">{contact.name}</span>
                        </div>
                    ))}
                </div>

                <div className="space-y-1">
                    {contacts.map(contact => (
                        <div key={contact.id} onClick={() => setSelectedContactId(contact.id)} className="flex items-center space-x-4 p-3 hover:bg-white rounded-2xl transition-colors cursor-pointer">
                            <img src={contact.avatar} alt={contact.name} className="w-12 h-12 rounded-full object-cover bg-slate-200" />
                            <div className="flex-1 border-b border-slate-100 pb-3">
                                <div className="flex justify-between items-center">
                                    <h4 className="font-bold text-slate-800">{contact.name}</h4>
                                    <span className="text-xs text-slate-400">10:30</span>
                                </div>
                                <p className="text-sm text-slate-500 truncate mt-1">{contact.lastMessage}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Active Chat View
    return (
        <div className="flex flex-col h-screen bg-slate-50 pb-safe">
            {/* Header */}
            <div className="bg-white px-4 py-3 flex justify-between items-center shadow-sm z-10">
                <div className="flex items-center space-x-3">
                    <button onClick={() => setSelectedContactId(null)} className="text-slate-500">
                        <ChevronLeftIcon />
                    </button>
                    <img src={activeContact?.avatar} className="w-10 h-10 rounded-full" alt="avatar" />
                    <div>
                        <h4 className="font-bold text-slate-800 text-sm">{activeContact?.name}</h4>
                        <p className="text-[10px] text-green-500 font-medium">Online</p>
                    </div>
                </div>
                <div className="flex space-x-4 text-indigo-600">
                    <Phone size={22} className="cursor-pointer hover:opacity-70"/>
                    <Video size={22} className="cursor-pointer hover:opacity-70"/>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ paddingBottom: '80px' }}>
                {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] p-3 rounded-2xl text-sm ${msg.isMe ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-slate-700 shadow-sm rounded-tl-none'}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white p-3 border-t border-slate-100 fixed bottom-16 left-0 right-0 max-w-lg mx-auto">
                <div className="flex items-center space-x-2">
                     <button className="p-2 bg-slate-100 rounded-full text-slate-500">
                        <ImageIcon size={20} />
                    </button>
                    <input 
                        type="text" 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Send message..."
                        className="flex-1 bg-slate-50 rounded-full px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-200"
                    />
                     <button className="p-2 bg-slate-100 rounded-full text-slate-500">
                        <Mic size={20} />
                    </button>
                    {inputText && (
                         <button onClick={handleSend} className="p-2 bg-indigo-600 rounded-full text-white animate-fadeIn">
                            <Send size={18} />
                        </button>
                    )}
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