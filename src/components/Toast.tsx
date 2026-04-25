import React, { useEffect } from 'react';
import { Check, AlertCircle } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'ai';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-xl flex items-center gap-3 z-50 animate-bounce-in text-sm font-medium ${
      type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'
    }`}>
      {type === 'error' ? <AlertCircle size={18} /> : <Check size={18} className={type === 'success' ? 'text-emerald-400' : 'text-purple-400'} />}
      {message}
    </div>
  );
};