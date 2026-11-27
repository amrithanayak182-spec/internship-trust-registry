'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (opts: { title: string; description?: string; variant?: ToastVariant }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      variant = 'info',
    }: {
      title: string;
      description?: string;
      variant?: ToastVariant;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2 pointer-events-none px-4 sm:px-0">
        {items.map((item) => {
          const Icon =
            item.variant === 'success'
              ? CheckCircle2
              : item.variant === 'error'
              ? XCircle
              : item.variant === 'warning'
              ? AlertTriangle
              : Info;
          const borderClass =
            item.variant === 'success'
              ? 'border-emerald-200 bg-white'
              : item.variant === 'error'
              ? 'border-red-200 bg-white'
              : item.variant === 'warning'
              ? 'border-amber-200 bg-white'
              : 'border-blue-200 bg-white';
          const iconClass =
            item.variant === 'success'
              ? 'text-[#16A34A]'
              : item.variant === 'error'
              ? 'text-[#DC2626]'
              : item.variant === 'warning'
              ? 'text-[#F59E0B]'
              : 'text-[#2563EB]';

          return (
            <div
              key={item.id}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all',
                borderClass
              )}
            >
              <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconClass)} />
              <div className="flex-1 text-sm">
                <p className="font-semibold text-[#0F172A]">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-slate-600">{item.description}</p>
                )}
              </div>
              <button
                onClick={() => dismiss(item.id)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
