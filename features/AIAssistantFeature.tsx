import React, { useState, useRef, useEffect } from 'react';
import { Bill, SystemPrompts, Subscription, UserProfile, AppSettings } from '../types';
import { Send, Bot, HeartHandshake, TrendingUp, User, Mic, Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface AIAssistantFeatureProps {
  bills: Bill[];
  subscriptions: Subscription[];
  profile: UserProfile;
  systemPrompts: SystemPrompts;
  initialMode?: 'family' | 'personal' | 'counselor';
  settings: AppSettings;
}

type AIMode = 'family' | 'personal' | 'counselor';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const AIAssistantFeature: React.FC<AIAssistantFeatureProps> = ({ 
    bills, 
    subscriptions,
    profile,
    systemPrompts,
    initialMode = 'family',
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

  useEffect(() => {
      let welcomeText = '';
      if (mode === 'family') welcomeText = 'I am your Family Financial Planner. I have organized your family bills and subscriptions. How can I help you analyze them?';
      else if (mode === 'personal') welcomeText = `Hello ${profile.name}, I am your Personal Financial Coach. Let's plan your personal income and expenses.`;
      else welcomeText = 'I am your Family Counselor. Feel free to share any troubles or family matters with me.';

      setMessages([
          { 
              id: Date.now().toString(), 
              role: 'model', 
              text: welcomeText
          }
      ]);
  }, [mode]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleListening = () => {
    if (isListening) return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = settings.language === 'zh' ? 'zh-CN' : 'en-US'; 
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
      alert("Voice input not supported in this browser");
    }
  };

  const getSystemInstruction = () => {
      let systemInstruction = '';
      if (mode === 'family') {
          systemInstruction = systemPrompts.financialFamily;
          const familyBills = bills.filter(b => b.category === 'family');
          const familySubs = subscriptions.filter(s => s.category === 'family');
          const summary = familyBills.map(b => `- ${b.dueDate}: ${b.type} (${b.amount}${settings.currency}) ${b.isPaid ? 'Paid' : 'Unpaid'}`).join('\n');
          const subSummary = familySubs.map(s => `- Sub: ${s.serviceName} (${s.cost}${settings.currency}/${s.cycle})`).join('\n');
          systemInstruction += `\n\n[Family Financial Data]\nFamily Bills:\n${summary}\nFamily Subscriptions:\n${subSummary}`;
      } else if (mode === 'personal') {
          systemInstruction = systemPrompts.financialPersonal;
          const personalBills = bills.filter(b => b.category === 'personal');
          const personalSubs = subscriptions.filter(s => s.category === 'personal');
          const summary = personalBills.map(b => `- ${b.dueDate}: ${b.type} (${b.amount}${settings.currency})`).join('\n');
          const subSummary = personalSubs.map(s => `- Sub: ${s.serviceName} (${s.cost}${settings.currency}/${s.cycle})`).join('\n');
          systemInstruction += `\n\n[Personal Financial Data]\nUser: ${profile.name}\nMonthly Income: ${profile.monthlyIncome}\nTarget: ${profile.monthlyExpenseTarget}\nPersonal Bills:\n${summary}\nPersonal Subscriptions:\n${subSummary}`;
      } else {
          systemInstruction = systemPrompts.counselor;
      }
      return systemInstruction;
  };

  const handleSend = async () => {
    if ((!inputText.trim() && !selectedImage) || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: inputText || (selectedImage ? '[Image Sent]' : '') };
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
                ...messages.filter(m => m.id !== '0').map(m => ({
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
            const apiKey = settings.aiApiKey || process.env.API_KEY;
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

            const history = messages.filter(m => m.id !== '0').map(m => ({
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

            const text = response.text || "Sorry, I cannot answer right now.";
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text }]);
        }

    } catch (error) {
      console.error("AI Error", error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Connection to AI failed. Please check your settings and API Key." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 pb-safe">
      {/* Header & Mode Switcher */}
      <div className="bg-white px-4 py-3 shadow-sm z-10 border-b border-slate-100">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Bot className="text-indigo-600" />
            AI Smart Assistant
        </h2>
        <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
                onClick={() => setMode('family')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-[10px] font-bold transition-all ${mode === 'family' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
            >
                <TrendingUp size={14} />
                <span>Family</span>
            </button>
            <button 
                onClick={() => setMode('personal')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-[10px] font-bold transition-all ${mode === 'personal' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400'}`}
            >
                <User size={14} />
                <span>Personal</span>
            </button>
            <button 
                onClick={() => setMode('counselor')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-[10px] font-bold transition-all ${mode === 'counselor' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-400'}`}
            >
                <HeartHandshake size={14} />
                <span>Counselor</span>
            </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ paddingBottom: '160px' }}>
        {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'model' && (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 shrink-0 ${mode === 'counselor' ? 'bg-pink-100 text-pink-600' : 'bg-indigo-100 text-indigo-600'}`}>
                        <Bot size={18} />
                    </div>
                )}
                <div className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                    ? 'bg-slate-800 text-white rounded-tr-none' 
                    : 'bg-white text-slate-700 shadow-sm border border-slate-100 rounded-tl-none'
                }`}>
                    {msg.text}
                </div>
            </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 bg-slate-100`}>
                    <Bot size={18} className="text-slate-400" />
                </div>
                <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm border border-slate-100 flex space-x-1 items-center h-10">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white p-3 border-t border-slate-100 fixed bottom-16 left-0 right-0 max-w-lg mx-auto z-20">
            {/* Image Preview */}
            {selectedImage && (
                <div className="mb-2 relative inline-block animate-fadeIn">
                    <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded-lg border border-slate-200" />
                    <button 
                        onClick={() => setSelectedImage(null)}
                        className="absolute -top-2 -right-2 bg-slate-800 text-white rounded-full p-0.5 shadow-md"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}

            <div className="flex items-end space-x-2">
                 <div className="flex-1 bg-slate-50 rounded-2xl px-4 py-2 flex items-center gap-2 border border-transparent focus-within:border-indigo-100 transition-all">
                     <button onClick={() => fileInputRef.current?.click()} className="text-slate-400 hover:text-indigo-600 transition-colors">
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
                        placeholder={mode === 'counselor' ? "Share your worries..." : "Ask me anything..."}
                        className="flex-1 bg-transparent text-sm outline-none resize-none max-h-24 py-2 no-scrollbar"
                        rows={1}
                        disabled={isLoading}
                     />

                     <button 
                        onClick={toggleListening} 
                        className={`${isListening ? 'text-red-500 animate-pulse' : 'text-slate-400 hover:text-indigo-600'} transition-colors`}
                     >
                        <Mic size={20} />
                     </button>
                 </div>

                 <button 
                    onClick={handleSend}
                    disabled={(!inputText.trim() && !selectedImage) || isLoading}
                    className={`p-3 rounded-full text-white transition-all shadow-md flex-shrink-0 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
            </div>
      </div>
    </div>
  );
};

export default AIAssistantFeature;