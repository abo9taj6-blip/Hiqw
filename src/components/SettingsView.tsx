import React from 'react';
import { motion } from 'motion/react';
import {
  X,
  ChevronLeft,
  Info,
  ShieldCheck,
  Scale,
  Mail,
  Lock,
  LogOut,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface SettingsViewProps {
  currentUser: FirebaseUser | null;
  isAdmin: boolean;
  onClose: () => void;
  onOpenPage: (page: 'about' | 'privacy' | 'terms' | 'contact' | 'admin') => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const SettingsView = ({
  currentUser,
  isAdmin,
  onClose,
  onOpenPage,
  onOpenLogin,
  onLogout,
}: SettingsViewProps) => (
  <div className="fixed inset-0 z-[400] flex justify-start" dir="rtl">
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs"
    />

    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-[72%] max-w-[280px] bg-slate-50 h-full shadow-2xl flex flex-col font-sans text-right overflow-hidden"
    >
      {/* Minimal Close Bar (No Title) */}
      <div className="flex justify-end px-3.5 pt-3.5 pb-1 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200/70 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
          title="إغلاق القائمة"
        >
          <X size={17} />
        </button>
      </div>

      {/* Scrollable Drawer Content */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-4 pt-2 space-y-4 custom-scrollbar">
        {/* Branding Hero Card */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white rounded-3xl p-4 shadow-md flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-white/15 rounded-full p-1 overflow-hidden border border-white/25 mb-2 shadow-md">
            <img
              src="/logo.svg"
              alt="دليل صلاح الدين"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <h2 className="text-lg font-display font-black mb-0.5">
            دليل <span className="text-amber-300">صلاح الدين</span>
          </h2>
          <p className="text-[11px] font-bold opacity-90 leading-relaxed">
            دليل الأطباء والعيادات التخصصية
          </p>
        </div>

        {/* App Information */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-black text-slate-400 px-1 block">
            معلومات التطبيق
          </span>
          <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-2xs">
            {[
              { icon: <Info size={16} className="text-indigo-500" />, label: 'من نحن', page: 'about' as const },
              { icon: <ShieldCheck size={16} className="text-emerald-500" />, label: 'سياسة الخصوصية', page: 'privacy' as const },
              { icon: <Scale size={16} className="text-amber-500" />, label: 'شروط الاستخدام', page: 'terms' as const },
              { icon: <Mail size={16} className="text-rose-500" />, label: 'اتصل بنا', page: 'contact' as const },
            ].map((item, i, arr) => (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPage(item.page);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 text-right hover:bg-slate-50 transition-all cursor-pointer ${
                  i < arr.length - 1 ? 'border-b border-slate-100' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-slate-50 rounded-lg flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-xs font-black text-slate-700">
                    {item.label}
                  </span>
                </div>
                <ChevronLeft size={15} className="text-slate-300" />
              </button>
            ))}
          </div>
        </div>

        {/* Admin Controls */}
        {currentUser && isAdmin ? (
          <div className="space-y-1.5">
            <span className="text-[11px] font-black text-slate-400 px-1 block">
              لوحة التحكم والإدارة
            </span>
            <div className="bg-white rounded-2xl border border-slate-200/70 p-3 space-y-2 shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPage('admin');
                }}
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-2 font-black shadow-sm active:scale-95 transition-all text-xs cursor-pointer"
              >
                <Lock size={15} /> لوحة التحكم
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center gap-2 font-black active:scale-95 transition-all text-xs cursor-pointer"
              >
                <LogOut size={15} /> تسجيل الخروج
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <span className="text-[11px] font-black text-slate-400 px-1 block">
              الحساب والإدارة
            </span>
            <div className="bg-white rounded-2xl border border-slate-200/70 p-3 shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogin();
                }}
                className="w-full h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center gap-2 font-black active:scale-95 transition-all text-xs cursor-pointer"
              >
                <Lock size={15} /> دخول الإدارة
              </button>
            </div>
          </div>
        )}

        <div className="text-center pt-1 pb-3 opacity-60">
          <p className="text-[10px] font-bold text-slate-400">
            جميع الحقوق محفوظة © دليل صلاح الدين {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </motion.aside>
  </div>
);
