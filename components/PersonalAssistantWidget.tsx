import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Mic, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import { parseAssistantCommand } from '../services/geminiService';
import { readImage } from '../services/image';
import { formatMoney } from '../services/rates';
import { Bill, Reminder, AppSettings } from '../types';
import { formatDate, locale, t } from '../services/i18n';

interface PersonalAssistantWidgetProps {
  onAddBill: (bill: Bill) => void;
  onAddReminder: (reminder: Reminder) => void;
  currentPropertyId: string;
  settings: AppSettings;
}

interface Message {
    id: string;
    role: 'user' | 'assistant';
    text: string;
    image?: string;
}

const PersonalAssistantWidget: React.FC<PersonalAssistantWidgetProps> = ({ onAddBill, onAddReminder, currentPropertyId, settings }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (text: string, imageBase64?: string) => {
      if (!text && !imageBase64) return;

      const userMsg: Message = { 
          id: Date.now().toString(), 
          role: 'user', 
          text: text || (imageBase64 ? t('[Image Sent]') : ''),
          image: imageBase64
      };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      try {
          const result = await parseAssistantCommand(text, imageBase64 ? imageBase64.split(',')[1] : undefined, settings);
          
          let responseText = result.chatResponse || t('Done!');

          if (result.action === 'ADD_BILL' && result.billData) {
              const newBill: Bill = {
                  id: Date.now().toString(),
                  category: 'family', // Default to family for assistant
                  type: result.billData.type || 'other',
                  title: result.billData.title || t('Bill from Assistant'),
                  amount: result.billData.amount || 0,
                  currency: result.billData.currency || settings.currency,
                  dueDate: result.billData.dueDate || new Date().toISOString().split('T')[0],
                  isPaid: false,
                  propertyId: currentPropertyId,
                  imageUrl: imageBase64
              };
              onAddBill(newBill);
              responseText += ` ${t('I’ve added a bill for {amount}.', { amount: formatMoney(newBill) })}`;
          } else if (result.action === 'ADD_REMINDER' && result.reminderData) {
              const newReminder: Reminder = {
                  id: Date.now().toString(),
                  title: result.reminderData.title || t('New Reminder'),
                  date: result.reminderData.date || new Date().toISOString().split('T')[0],
                  time: result.reminderData.time || '09:00',
                  type: result.reminderData.type || 'Other',
                  person: result.reminderData.person || 'Everyone',
                  completed: false,
                  propertyId: currentPropertyId,
                  repeat: 'none'
              };
              onAddReminder(newReminder);
              responseText += ` ${t('Reminder set for {date}.', { date: formatDate(newReminder.date) })}`;
          }

          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', text: responseText }]);

      } catch (error) {
          console.error(error);
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', text: t('Sorry, something went wrong processing your request.') }]);
      } finally {
          setIsLoading(false);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = ''; // Allow picking the same file again
      if (file) {
          readImage(file).then(
              image => handleSendMessage(input, image),
              () => alert(t('This image format is not supported by your browser.'))
          );
      }
  };

  const toggleListening = () => {
    if (isListening) return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = locale();
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
            handleSendMessage(transcript);
        }
      };
      recognition.start();
    } else {
      alert(t('Voice input not supported'));
    }
  };

  return (
      <>
        {/* Floating Trigger Button */}
        {!isOpen && (
            <button 
                onClick={() => setIsOpen(true)}
                aria-label={t('Open personal assistant')}
                className="fixed bottom-nav right-4 lg:bottom-8 lg:right-8 w-14 h-14 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full shadow-xl flex items-center justify-center text-white z-40 hover:scale-105 transition-transform animate-bounce-slow"
            >
                <Sparkles size={24} />
            </button>
        )}

        {/* Chat Window */}
        {isOpen && (
            <div className="fixed bottom-nav right-4 lg:bottom-8 lg:right-8 w-[calc(100%-2rem)] max-w-80 lg:max-w-96 h-96 lg:h-[32rem] max-h-[70dvh] glass-chrome rounded-3xl z-50 flex flex-col overflow-hidden animate-slideUp">
                {/* Header */}
                <div className="bg-indigo-700/85 text-white p-3 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <h3 className="font-bold text-sm">{t('Personal Assistant')}</h3>
                    </div>
                    <button aria-label={t('Close assistant')} onClick={() => setIsOpen(false)} className="text-indigo-100 hover:text-white">
                        <X size={18} />
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {[{ id: '0', role: 'assistant', text: t('Hi! I can help you add bills or schedule reminders. Just type, speak, or upload a photo!') } as Message, ...messages].map((msg) => (
                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] p-2.5 rounded-2xl text-xs ${
                                msg.role === 'user' 
                                ? 'bg-indigo-600 text-white rounded-tr-none' 
                                : 'glass text-slate-700 rounded-tl-none'
                            }`}>
                                {msg.image && <img src={msg.image} className="w-full h-24 object-cover rounded-lg mb-2" />}
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                             <div className="glass-raised p-2 rounded-2xl rounded-tl-none flex space-x-1 items-center">
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-2 border-t border-slate-900/10 flex items-center gap-1">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        aria-label={t('Attach image')}
                        className="p-2 text-slate-600 hover:text-indigo-600 rounded-full hover:bg-white/70"
                    >
                        <ImageIcon size={18} />
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />

                    <input 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(input)}
                        placeholder={t('Type or speak...')}
                        className="flex-1 min-w-0 glass-field rounded-full px-3 py-1.5 text-xs"
                    />

                    <button 
                        onClick={toggleListening}
                        aria-label={t('Voice input')}
                        className={`p-2 rounded-full ${isListening ? 'text-red-500 animate-pulse' : 'text-slate-600 hover:text-indigo-600'}`}
                    >
                        <Mic size={18} />
                    </button>
                    <button 
                        onClick={() => handleSendMessage(input)}
                        aria-label={t('Send')}
                        disabled={!input.trim()}
                        className="p-2 bg-indigo-600 text-white rounded-full disabled:opacity-50"
                    >
                        <Send size={14} />
                    </button>
                </div>
            </div>
        )}
      </>
  );
};

export default PersonalAssistantWidget;