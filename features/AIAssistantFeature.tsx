import React, { useState, useRef, useEffect } from 'react';
import { Bill, Subscription, UserProfile, AppSettings, IncomeData } from '../types';
import { Send, Bot, HeartHandshake, TrendingUp, Mic, Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { readImage } from '../services/image';
import { FINANCIAL_AGENT_PROMPT, COUNSELOR_AGENT_PROMPT } from '../constants';
import { monthlyLines, targetOf } from '../services/income';
import { Text, aiLanguage, locale, t } from '../services/i18n';

interface AIAssistantFeatureProps {
  bills: Bill[];
  subscriptions: Subscription[];
  profile: UserProfile;
  income: IncomeData;
  initialMode?: 'financial' | 'counselor';
  settings: AppSettings;
}

type AIMode = 'financial' | 'counselor';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const WELCOME: Record<AIMode, Text> = {
  financial: `Hello! I am your AI Financial Planner. I specialize in:

1. Household & Personal Planning
2. Investment & Debt Strategy
3. Financial Product Analysis

I have access to your bills, subscriptions, and profile data. How can I assist?`,
  counselor: `Hello. I am your Counselor. I am here to help with:

1. Emotional Support & Stress
2. Relationship & Family Dynamics
3. Workplace & Personal Boundaries

Your messages go to your AI provider and are not kept in the app. What is on your mind?`,
};

const AIAssistantFeature: React.FC<AIAssistantFeatureProps> = ({ 
    bills, 
    subscriptions,
    profile,
    income,
    initialMode = 'financial',
    settings
}) => {
  const [mode, setMode] = useState<AIMode>(initialMode);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const chooseMode = (next: AIMode) => { setMode(next); setMessages([]); };
  const conversation: Message[] = [{ id: '0', role: 'model', text: t(WELCOME[mode]) }, ...messages];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // Allow picking the same file again
    if (file) {
      readImage(file).then(setSelectedImage, () => alert(t('This image format is not supported by your browser.')));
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
            setInputText(prev => prev + (prev ? ' ' : '') + transcript);
        }
      };
      recognition.start();
    } else {
      alert(t('Voice input not supported in this browser'));
    }
  };

  const getSystemInstruction = () => {
      let systemInstruction = '';
      if (mode === 'financial') {
          systemInstruction = FINANCIAL_AGENT_PROMPT;
          const target = targetOf(income, profile, settings.currency);
          
          // Inject Family Data
          const familyBills = bills.filter(b => b.category === 'family');
          const familySubs = subscriptions.filter(s => s.category === 'family');
          const fSummary = familyBills.map(b => `- ${b.dueDate}: ${b.type} (${b.amount}${b.currency}) ${b.isPaid ? 'Paid' : 'Unpaid'}`).join('\n');
          const fSubSummary = familySubs.map(s => `- Sub: ${s.serviceName} (${s.cost}${s.currency}/${s.cycle})`).join('\n');
          
          // Inject Personal Data
          const personalBills = bills.filter(b => b.category === 'personal');
          const personalSubs = subscriptions.filter(s => s.category === 'personal');
          const pSummary = personalBills.map(b => `- ${b.dueDate}: ${b.type} (${b.amount}${b.currency}) ${b.isPaid ? 'Paid' : 'Unpaid'}`).join('\n');
          const pSubSummary = personalSubs.map(s => `- Sub: ${s.serviceName} (${s.cost}${s.currency}/${s.cycle})`).join('\n');

          systemInstruction += `\n\n[Attached Financial Context]\nUser Profile: ${profile.name} (Monthly income: ${monthlyLines(income, profile, settings.currency).map(line => `${line.amount} ${line.currency} ${line.kind}`).join(', ')}; Target expense: ${target.amount} ${target.currency}; App currency: ${settings.currency})\n\n[Family Financial Data]\nBills:\n${fSummary}\nSubscriptions:\n${fSubSummary}\n\n[Personal Financial Data]\nBills:\n${pSummary}\nSubscriptions:\n${pSubSummary}`;
      } else {
          systemInstruction = COUNSELOR_AGENT_PROMPT;
      }
      return `${systemInstruction}\n\nReply in the language of the user's latest message, or in ${aiLanguage()} when there is none.`;
  };

  const handleSend = async () => {
    if ((!inputText.trim() && !selectedImage) || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: inputText || (selectedImage ? t('[Image Sent]') : '') };
    setMessages(prev => [...prev, userMsg]);
    
    const currentInput = inputText;
    const currentImage = selectedImage;
    
    setInputText('');
    setSelectedImage(null); 
    setIsLoading(true);

    try {
        const systemInstruction = getSystemInstruction();
        const modelId = settings.aiModel || (settings.aiProvider === 'openai' ? 'gpt-4o' : 'gemini-2.5-flash');

        if (settings.aiProvider === 'openai') {
            // OpenAI Provider Logic
            const apiMessages = [
                { role: 'system', content: systemInstruction },
                ...messages.map(m => ({
                    role: m.role === 'model' ? 'assistant' : 'user',
                    content: m.text
                })),
                { 
                    role: 'user', 
                    content: [
                        { type: 'text', text: currentInput || "Here is an image." },
                        ...(currentImage ? [{ type: 'image_url', image_url: { url: currentImage } }] : [])
                    ]
                }
            ];

            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${settings.aiApiKey}`
                },
                body: JSON.stringify({
                    model: modelId,
                    messages: apiMessages
                })
            });

            if (!response.ok) throw new Error("OpenAI API Error");
            const data = await response.json();
            const text = data.choices[0].message.content;
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text }]);

        } else {
            // Gemini Provider Logic
            const apiKey = settings.aiApiKey || import.meta.env.VITE_GOOGLE_AI_KEY;
            const { GoogleGenAI } = await import('@google/genai');
            const ai = new GoogleGenAI({ apiKey });
            
            const userContentParts: any[] = [];
            if (currentImage) {
                const base64Data = currentImage.split(',')[1];
                const mimeType = currentImage.substring(currentImage.indexOf(':') + 1, currentImage.indexOf(';'));
                userContentParts.push({
                    inlineData: {
                        mimeType: mimeType,
                        data: base64Data
                    }
                });
            }
            if (currentInput) {
                userContentParts.push({ text: currentInput });
            }

            const history = messages.map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));

            const response = await ai.models.generateContent({
                model: modelId,
                contents: [
                    ...history,
                    { role: 'user', parts: userContentParts }
                ],
                config: { systemInstruction }
            });

            const text = response.text || t('Sorry, I cannot answer right now.');
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text }]);
        }

    } catch (error) {
      console.error("AI Error", error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: t('Connection to AI failed. Please check your settings and API Key.') }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4 p-4 pb-nav lg:p-8 max-w-4xl mx-auto">
      {/* Header & Mode Switcher */}
      <div className="glass rounded-3xl p-4">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Bot className="text-indigo-600" />
            {t('AI Smart Assistant')}
        </h2>
        <div className="flex glass-inset p-1 rounded-xl">
            <button 
                onClick={() => chooseMode('financial')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'financial' ? 'glass-raised text-indigo-600' : 'text-slate-600'}`}
            >
                <TrendingUp size={14} />
                <span>{t('Financial')}</span>
            </button>
            <button 
                onClick={() => chooseMode('counselor')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'counselor' ? 'glass-raised text-pink-700' : 'text-slate-600'}`}
            >
                <HeartHandshake size={14} />
                <span>{t('Counselor')}</span>
            </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-4">
        {conversation.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'model' && (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 shrink-0 ${mode === 'counselor' ? 'bg-pink-100 text-pink-600' : 'bg-indigo-100 text-indigo-600'}`}>
                        <Bot size={18} />
                    </div>
                )}
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'glass text-slate-800 rounded-tl-none'
                }`}>
                    {msg.text}
                </div>
            </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 glass-inset`}>
                    <Bot size={18} className="text-slate-600" />
                </div>
                <div className="glass p-3 rounded-2xl rounded-tl-none flex space-x-1 items-center h-10">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="glass rounded-3xl p-2">
            {/* Image Preview */}
            {selectedImage && (
                <div className="mb-2 relative inline-block animate-fadeIn">
                    <img src={selectedImage} alt={t('Preview')} className="h-16 w-16 object-cover rounded-lg border border-slate-400/40" />
                    <button 
                        onClick={() => setSelectedImage(null)}
                        className="absolute -top-2 -right-2 bg-slate-800 text-white rounded-full p-0.5 shadow-md"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}

            <div className="flex items-end space-x-2">
                 <div className="flex-1 min-w-0 px-3 flex items-center gap-2">
                     <button aria-label={t('Attach image')} onClick={() => fileInputRef.current?.click()} className="text-slate-600 hover:text-indigo-600 transition-colors">
                        <ImageIcon size={20} />
                     </button>
                     <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                     />

                     <textarea 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyPress={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder={mode === 'counselor' ? t('Share your worries...') : t('Ask me anything...')}
                        className="flex-1 bg-transparent text-sm outline-none resize-none max-h-24 py-2 no-scrollbar"
                        rows={1}
                        disabled={isLoading}
                     />

                     <button 
                        onClick={toggleListening} 
                        aria-label={t('Voice input')}
                        className={`${isListening ? 'text-red-500 animate-pulse' : 'text-slate-600 hover:text-indigo-600'} transition-colors`}
                     >
                        <Mic size={20} />
                     </button>
                 </div>

                 <button 
                    onClick={handleSend}
                    aria-label={t('Send')}
                    disabled={(!inputText.trim() && !selectedImage) || isLoading}
                    className={`p-3 rounded-full text-white transition-all shadow-md flex-shrink-0 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
            </div>
      </div>
    </div>
  );
};

export default AIAssistantFeature;