import React from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

export const OverlayPage = ({
  title,
  children,
  onBack,
}: {
  title: string;
  children: React.ReactNode;
  onBack: () => void;
}) => (
  <motion.div
    initial={{ x: '100%' }}
    animate={{ x: 0 }}
    exit={{ x: '100%' }}
    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    className="fixed inset-0 z-[220] bg-slate-50 flex flex-col font-sans text-right"
    dir="rtl"
  >
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 h-14 flex items-center justify-between shrink-0">
      <button
        type="button"
        onClick={onBack}
        className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors active:scale-95 shrink-0"
        title="رجوع"
      >
        <ChevronRight size={22} />
      </button>

      <h1 className="flex-1 text-center font-display font-black text-sm text-slate-900 truncate px-3">
        {title}
      </h1>

      <div className="w-11 h-11 shrink-0" />
    </header>

    <main className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar pb-10">
      {children}
    </main>
  </motion.div>
);
