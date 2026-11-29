import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

export const ToastContainer = ({ toasts }: { toasts: ToastMessage[] }) => (
  <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[900] flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none" dir="rtl">
    <AnimatePresence>
      {toasts.map((toast) => (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: -16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.95 }}
          className={`px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md flex items-center gap-2.5 text-xs font-black ${
            toast.type === 'success'
              ? 'bg-emerald-600/95 text-white border-emerald-500'
              : toast.type === 'error'
              ? 'bg-rose-600/95 text-white border-rose-500'
              : 'bg-slate-800/95 text-white border-slate-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={16} className="shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle size={16} className="shrink-0" />
          ) : (
            <Info size={16} className="shrink-0" />
          )}
          <span className="leading-snug">{toast.text}</span>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);
