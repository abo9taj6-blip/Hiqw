import React from 'react';
import { motion } from 'motion/react';
import {
  X,
  ChevronLeft,
  Settings,
  PlusCircle,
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
  onOpenListingModal: () => void;
  onOpenPage: (page: 'about' | 'privacy' | 'terms' | 'contact' | 'admin') => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const SettingsView = ({
  currentUser,
  isAdmin,
  onClose,
  onOpenListingModal,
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
      className="relative w-[86%] max-w-sm bg-slate-50 h-full shadow-2xl flex flex-col font-sans text-right overflow-hidden"
    >
      {/* Drawer Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3.5 bg-white border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
            <Settings size={17} />
          </div>
          <span className="font-display font-black text-sm text-slate-800">
            الضبط والقائمة
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors"
          title="إغلاق القائمة"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scrollable Drawer Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
        {/* Branding Hero Card */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white rounded-3xl p-5 shadow-md flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-white/15 rounded-full p-1 overflow-hidden border border-white/25 mb-2.5 shadow-md">
            <img
              src="/logo.svg"
              alt="دليل صلاح الدين"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <h2 className="text-xl font-display font-black mb-1">
            دليل <span className="text-amber-300">صلاح الدين</span>
          </h2>
          <p className="text-[11px] font-bold opacity-90">
            دليل الأطباء والعيادات التخصصية في صلاح الدين
          </p>
        </div>

        {/* Add Doctor / Clinic CTA */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenListingModal();
          }}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 rounded-2xl font-display font-black flex items-center justify-center gap-2 active:scale-[0.98] transition-all text-xs sm:text-sm shadow-md shadow-emerald-600/20 cursor-pointer"
        >
          <PlusCircle size={18} /> أضف عيادتك مجاناً
        </button>

        {/* App Information */}
        <div className="space-y-2">
          <span className="text-xs font-black text-slate-400 px-1 block">
            معلومات التطبيق
          </span>
          <div className="bg-white rounded-3xl border border-slate-200/70 overflow-hidden shadow-2xs">
            {[
              { icon: <Info size={17} className="text-indigo-500" />, label: 'من نحن', page: 'about' as const },
              { icon: <ShieldCheck size={17} className="text-emerald-500" />, label: 'سياسة الخصوصية', page: 'privacy' as const },
              { icon: <Scale size={17} className="text-amber-500" />, label: 'شروط الاستخدام', page: 'terms' as const },
              { icon: <Mail size={17} className="text-rose-500" />, label: 'اتصل بنا', page: 'contact' as const },
            ].map((item, i, arr) => (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPage(item.page);
                }}
                className={`w-full flex items-center justify-between px-4 py-3.5 text-right hover:bg-slate-50 transition-all cursor-pointer ${
                  i < arr.length - 1 ? 'border-b border-slate-100' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-50 rounded-xl flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-xs font-black text-slate-700">
                    {item.label}
                  </span>
                </div>
                <ChevronLeft size={16} className="text-slate-300" />
              </button>
            ))}
          </div>
        </div>

        {/* Admin Controls */}
        {currentUser && isAdmin ? (
          <div className="space-y-2">
            <span className="text-xs font-black text-slate-400 px-1 block">
              لوحة التحكم والإدارة
            </span>
            <div className="bg-white rounded-3xl border border-slate-200/70 p-3.5 space-y-2.5 shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPage('admin');
                }}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl flex items-center justify-center gap-2 font-black shadow-sm active:scale-95 transition-all text-xs cursor-pointer"
              >
                <Lock size={16} /> لوحة التحكم (إدارة البيانات)
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full h-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center gap-2 font-black active:scale-95 transition-all text-xs cursor-pointer"
              >
                <LogOut size={16} /> تسجيل الخروج
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <span className="text-xs font-black text-slate-400 px-1 block">
              الحساب والإدارة
            </span>
            <div className="bg-white rounded-3xl border border-slate-200/70 p-3.5 shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogin();
                }}
                className="w-full h-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center gap-2 font-black active:scale-95 transition-all text-xs cursor-pointer"
              >
                <Lock size={16} /> دخول الإدارة
              </button>
            </div>
          </div>
        )}

        <div className="text-center pt-1 pb-4 opacity-60">
          <p className="text-[11px] font-bold text-slate-400">
            جميع الحقوق محفوظة © دليل صلاح الدين {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </motion.aside>
  </div>
);
