import React from 'react';
import { motion } from 'motion/react';

export const SplashScreen = () => (
  <motion.div
    key="splash-screen"
    initial={{ opacity: 1 }}
    exit={{ opacity: 0, scale: 1.04 }}
    transition={{ duration: 0.35, ease: 'easeInOut' }}
    className="fixed inset-0 z-[9999] flex flex-col items-center justify-between py-12 px-6 bg-gradient-to-b from-[#022c22] via-[#064e3b] to-[#0d9488] text-white font-sans overflow-hidden select-none"
    dir="rtl"
  >
    <div className="w-full h-8" />

    <div className="flex flex-col items-center justify-center text-center space-y-6 my-auto">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative flex items-center justify-center"
      >
        <div className="absolute w-52 h-52 rounded-full bg-emerald-400/20 animate-pulse blur-xl" />
        <div className="w-40 h-40 rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center p-3 shadow-2xl">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-b from-emerald-600 to-teal-800 p-3 shadow-2xl flex flex-col items-center justify-center border border-white/30">
            <img
              src="/logo.svg"
              alt="دليل صلاح الدين"
              className="w-16 h-16 object-contain drop-shadow-md mb-1"
            />
            <span className="text-[11px] font-black text-white tracking-tight">
              دليل صلاح الدين
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        className="space-y-1.5"
      >
        <h1 className="text-3xl font-display font-black text-white tracking-wide drop-shadow-lg">
          دليل صلاح الدين
        </h1>
        <p className="text-sm font-bold text-emerald-100/90">
          دليل الأطباء والعيادات التخصصية في صلاح الدين
        </p>
      </motion.div>

      <div className="w-7 h-7 border-2 border-white/20 border-t-white rounded-full animate-spin" />
    </div>

    <div className="text-[11px] font-bold text-emerald-200/70 tracking-wider">
      تطبيق دليل صلاح الدين الطبي
    </div>
  </motion.div>
);
