import { Bill, AppSettings } from "../types";
import { aiLanguage, t } from './i18n';

// Helper to clean JSON string
const cleanJsonString = (str: string) => {
  return str.replace(/```json/g, "").replace(/```/g, "").trim();
};

export const analyzeBillImage = async (base64Image: string, settings: AppSettings): Promise<Partial<Bill>> => {
  try {
    const prompt = `
      Analyze this image of a utility bill. 
      Extract the following information:
      1. Type of bill (electricity, water, gas, internet, or other).
      2. Total amount due (as a number).
      3. Currency (ISO code, e.g. MYR, USD, CNY, SGD, EUR). RM means MYR. For $ or ¥ judge by the language, address and names on the bill (e.g. a Malaysian or Chinese company). Leave it out if it is not clear.
      4. Due date (formatted as YYYY-MM-DD).
      
      Return JSON with keys: type, amount, currency, dueDate.
    `;

    if (settings.aiProvider === 'openai') {
        // OpenAI Implementation
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.aiApiKey}`
            },
            body: JSON.stringify({
                model: settings.aiModel || 'gpt-4o',
                messages: [
                    { role: 'system', content: 'You are a helpful assistant that extracts data from bills and outputs JSON.' },
                    { 
                        role: 'user', 
                        content: [
                            { type: 'text', text: prompt },
                            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Image}` } }
                        ] 
                    }
                ],
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(`OpenAI Error: ${err.error?.message || response.statusText}`);
        }

        const json = await response.json();
        const content = json.choices[0].message.content;
        const data = JSON.parse(cleanJsonString(content));
        
        return {
            type: data.type,
            amount: data.amount,
            currency: data.currency || settings.currency,
            dueDate: data.dueDate,
            isPaid: false,
        };

    } else {
        // Default Gemini Implementation
        // Support both settings override AND Vercel environment variable
        const apiKey = settings.aiApiKey || (import.meta as any).env.VITE_GOOGLE_AI_KEY || '';
        
        if (!apiKey) {
            console.warn("No API Key found for Gemini. Please set VITE_GOOGLE_AI_KEY or enter it in Settings.");
        }

        const { GoogleGenAI, Type } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });
        const modelId = settings.aiModel || "gemini-2.5-flash";

        const response = await ai.models.generateContent({
            model: modelId,
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: "image/jpeg",
                            data: base64Image
                        }
                    },
                    { text: prompt }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        type: { type: Type.STRING, enum: ["electricity", "water", "gas", "internet", "other"] },
                        amount: { type: Type.NUMBER },
                        currency: { type: Type.STRING, description: "ISO 4217 Currency Code e.g. USD, CNY" },
                        dueDate: { type: Type.STRING },
                    },
                    required: ["type", "amount", "dueDate"]
                }
            }
        });

        const text = response.text;
        if (!text) throw new Error("No response from AI");
        const data = JSON.parse(cleanJsonString(text));
        
        return {
            type: data.type,
            amount: data.amount,
            currency: data.currency || settings.currency,
            dueDate: data.dueDate,
            isPaid: false,
        };
    }

  } catch (error) {
    console.error("OCR Analysis failed:", error);
    throw error;
  }
};

// Intent Parsing Service
export const parseAssistantCommand = async (input: string, imageBase64: string | undefined, settings: AppSettings): Promise<any> => {
  try {
    const prompt = `
      You are a smart Personal Assistant for a family management app.
      Your goal is to understand the user's intent and extract structured data.
      
      Supported Actions:
      1. ADD_BILL: User wants to add a bill or uploads a bill image.
      2. ADD_REMINDER: User wants to schedule something or add a task.
      3. CHAT: General conversation or if the request is unclear.

      Current Date: ${new Date().toISOString().split('T')[0]}

      Return JSON matching this schema:
      {
        "action": "ADD_BILL" | "ADD_REMINDER" | "CHAT",
        "billData": { "type": "...", "amount": 0, "currency": "...", "title": "...", "dueDate": "YYYY-MM-DD" }, // Only if action is ADD_BILL
        "reminderData": { "title": "...", "date": "YYYY-MM-DD", "time": "HH:MM", "person": "...", "type": "..." }, // Only if action is ADD_REMINDER
        "chatResponse": "..." // A friendly text response to show the user for any action, in the language of the user's message, or in ${aiLanguage()} when there is none
      }
      
      For ADD_BILL: Infer details from text or image. RM means MYR. Default currency to ${settings.currency || 'CNY'} if unknown.
      For ADD_REMINDER: specific person names if mentioned, otherwise 'Everyone'. Default time 09:00 if not specified.
    `;

    if (settings.aiProvider === 'openai') {
         const messages: any[] = [{ role: 'system', content: prompt }];
         const userContent: any[] = [{ type: 'text', text: input || "Analyze this." }];
         
         if (imageBase64) {
             userContent.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } });
         }
         messages.push({ role: 'user', content: userContent });

         const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.aiApiKey}`
            },
            body: JSON.stringify({
                model: settings.aiModel || 'gpt-4o',
                messages: messages,
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) throw new Error("OpenAI Error");
        const json = await response.json();
        return JSON.parse(cleanJsonString(json.choices[0].message.content));

    } else {
        const apiKey = settings.aiApiKey || (import.meta as any).env.VITE_GOOGLE_AI_KEY || '';
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });
        const modelId = settings.aiModel || "gemini-2.5-flash";

        const parts: any[] = [];
        if (imageBase64) {
            parts.push({
                inlineData: {
                    mimeType: "image/jpeg",
                    data: imageBase64
                }
            });
        }
        parts.push({ text: input ? input : "Analyze this image and decide what action to take." });

        const response = await ai.models.generateContent({
            model: modelId,
            contents: { parts },
            config: {
                systemInstruction: prompt,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(cleanJsonString(response.text || "{}"));
    }
  } catch (error) {
      console.error("Assistant intent parsing failed", error);
      return { action: "CHAT", chatResponse: t('Sorry, I had trouble processing that request with the current AI settings.') };
  }
};