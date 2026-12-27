import { AppSettings } from '../types';
import { readImage } from './image';

export interface AiMessage { role: 'user' | 'model'; text: string }
/** A photo or PDF as a data URL */
export interface AiFile { name: string; dataUrl: string }

export const hasAiKey = (settings: AppSettings) =>
  Boolean(settings.aiApiKey || (settings.aiProvider !== 'openai' && import.meta.env.VITE_GOOGLE_AI_KEY));

const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** Shrinks a photo, or takes a PDF as it is */
export const readAiFile = async (file: File): Promise<AiFile> => {
  if (file.type !== 'application/pdf') return { name: file.name, dataUrl: await readImage(file, 2000) };
  if (file.size > MAX_PDF_BYTES) throw new Error('PDF too large');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, dataUrl: reader.result as string });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
};

const parse = (raw: string) => JSON.parse(raw.replace(/^\s*```(?:json)?|```\s*$/g, ''));

/** Asks the provider chosen in Admin and returns the JSON object it answers with */
export const askForJson = async (settings: AppSettings, instructions: string, messages: AiMessage[], file?: AiFile | null): Promise<any> => {
  const history = messages.slice(0, -1);
  const { text } = messages[messages.length - 1];

  if (settings.aiProvider === 'openai') {
    const attachment = file && (file.dataUrl.startsWith('data:application/pdf')
      ? { type: 'file', file: { filename: file.name, file_data: file.dataUrl } }
      : { type: 'image_url', image_url: { url: file.dataUrl } });
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.aiApiKey}` },
      body: JSON.stringify({
        model: settings.aiModel || 'gpt-4o',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: instructions },
          ...history.map(message => ({ role: message.role === 'model' ? 'assistant' : 'user', content: message.text })),
          { role: 'user', content: [{ type: 'text', text }, ...(attachment ? [attachment] : [])] },
        ],
      }),
    });
    if (!response.ok) throw new Error(`OpenAI answered ${response.status}`);
    return parse((await response.json()).choices[0].message.content);
  }

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: settings.aiApiKey || import.meta.env.VITE_GOOGLE_AI_KEY });
  const attachment = file && {
    inlineData: { mimeType: file.dataUrl.slice(5, file.dataUrl.indexOf(';')), data: file.dataUrl.split(',')[1] },
  };
  const response = await ai.models.generateContent({
    model: settings.aiModel || 'gemini-2.5-flash',
    contents: [
      ...history.map(message => ({ role: message.role, parts: [{ text: message.text }] })),
      { role: 'user', parts: [...(attachment ? [attachment] : []), { text }] },
    ],
    config: { systemInstruction: instructions, responseMimeType: 'application/json' },
  });
  return parse(response.text || '{}');
};
