import React, { useEffect, useRef, useState } from 'react';

interface SavedTextProps {
  id: string;
  value: string;
  onSave: (value: string) => void;
  rows?: number; // More than one makes it a text area
  placeholder?: string;
}

/** Saves shortly after typing stops, so that the family's devices do not get an update for every letter */
const SavedText: React.FC<SavedTextProps> = ({ id, value, onSave, rows = 1, placeholder }) => {
  const [text, setText] = useState(value);
  const latest = useRef({ text, value, onSave });
  latest.current = { text, value, onSave };

  const save = () => {
    const { text, value, onSave } = latest.current;
    if (text !== value) onSave(text);
  };

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(save, 700);
    return () => clearTimeout(timer);
  }, [text]);

  // Changed on another device or by the assistant
  useEffect(() => { setText(value); }, [value]);

  // Leaving the page before the timer fires must not lose the last words
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => { window.removeEventListener('pagehide', save); save(); };
  }, []);

  const props = {
    id, value: text, placeholder, onBlur: save,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText(event.target.value),
    className: 'w-full glass-field rounded-xl p-3 text-sm',
  };
  return rows > 1 ? <textarea rows={rows} {...props} /> : <input {...props} />;
};

export default SavedText;
