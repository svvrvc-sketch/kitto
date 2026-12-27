'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const toast = toasts[0];
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => removeToast(toast.id), 3200);
    return () => window.clearTimeout(timer);
  }, [toast, removeToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Render Container */}
      <div aria-live="polite" className="kit-toast-region">
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-2 pl-4 pr-2 py-2 rounded-2xl border toast-animate ${
              toast.type === 'success'
                ? 'bg-[#1B241D]/95 text-stone-100 border-amber-600/50'
                : toast.type === 'error'
                ? 'bg-rose-950/95 text-stone-100 border-rose-900/80'
                : 'bg-[#1B241D]/95 text-stone-100 border-stone-800'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className="text-xs font-medium font-sans break-words">{toast.message}</span>
            </div>
            <button
              aria-label="Bildirishnomani yopish" onClick={() => removeToast(toast.id)}
              className="shrink-0 text-inherit p-1 rounded-lg"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
