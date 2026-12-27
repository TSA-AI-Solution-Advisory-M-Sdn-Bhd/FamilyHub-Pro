import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { t } from '../services/i18n';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

// A native <dialog> always sits above the navigation, keeps keyboard focus
// inside, and closes with Escape. It is rendered in <body> so that spacing
// classes on the page (space-y-*) cannot shift it.
const Dialog: React.FC<Omit<ModalProps, 'isOpen'>> = ({ onClose, title, children }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="font-sans m-auto mb-4 sm:mb-auto glass-chrome text-slate-900 w-[calc(100%-2rem)] max-w-sm sm:max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-6 animate-slideUp backdrop:bg-slate-900/25"
    >
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-slate-800">{title}</h3>
        <button onClick={onClose} aria-label={t('Close')} className="p-2 glass-inset rounded-full text-slate-600 hover:bg-white/70">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>,
    document.body
  );
};

const Modal: React.FC<ModalProps> = ({ isOpen, ...props }) => (isOpen ? <Dialog {...props} /> : null);

export default Modal;
