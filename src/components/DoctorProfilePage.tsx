import React from 'react';
import { motion } from 'motion/react';
import {
  ChevronRight,
  Phone,
  MapPin,
  FileText,
  Copy,
  Share2,
} from 'lucide-react';
import { Doctor } from '../types';
import { getDoctorCity } from '../data/cities';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorProfilePageProps {
  doctor: Doctor;
  onBack: () => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const DoctorProfilePage = ({ doctor, onBack, onNotify }: DoctorProfilePageProps) => {
  const city = getDoctorCity(doctor);
  const primaryCall = doctor.reservationPhone || doctor.phone1;

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      onNotify('تم نسخ الرقم بنجاح', 'success');
    } catch {
      onNotify('تعذر نسخ الرقم', 'error');
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?doctor=${encodeURIComponent(doctor.id)}`;
    const shareText = [
      doctor.name,
      doctor.subtitle ? `التخصص: ${doctor.subtitle}` : '',
      city ? `المدينة: ${city}` : '',
      doctor.location ? `العنوان: ${doctor.location}` : '',
      primaryCall ? `للحجز: ${primaryCall}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: doctor.name,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall back to copy
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      onNotify('تم نسخ بيانات ورابط الطبيب للمشاركة', 'success');
    } catch {
      onNotify('تعذر المشاركة حالياً', 'error');
    }
  };

  const phoneEntries = [
    doctor.reservationPhone
      ? { label: 'الحجز المباشر', value: doctor.reservationPhone }
      : null,
    doctor.phone1 && doctor.phone1 !== doctor.reservationPhone
      ? { label: 'الهاتف الأساسي', value: doctor.phone1 }
      : null,
    doctor.phone2 ? { label: 'هاتف إضافي', value: doctor.phone2 } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const hasClinicDetails = Boolean(doctor.location || doctor.description);

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[220] bg-slate-50 flex flex-col font-sans text-right"
      dir="rtl"
    >
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 h-14 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors active:scale-95 shrink-0"
          title="رجوع"
        >
          <ChevronRight size={22} />
        </button>

        <span className="font-display font-black text-sm text-slate-900 truncate px-3">
          ملف الطبيب
        </span>

        <button
          type="button"
          onClick={handleShare}
          className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors active:scale-95 shrink-0"
          title="مشاركة ملف الطبيب"
        >
          <Share2 size={18} />
        </button>
      </header>

      {/* Scrollable Profile Body */}
      <main className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-2xl mx-auto p-4 sm:p-5 space-y-3.5 pb-10">
          {/* 1. Identity Card */}
          <section className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
            <div className="flex items-center gap-4">
              <DoctorAvatar
                name={doctor.name}
                image={doctor.image}
                sizeClass="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl"
                iconSize={38}
              />

              <div className="flex-1 min-w-0">
                <h1 className="font-display font-black text-base sm:text-xl text-slate-900 leading-snug">
                  {doctor.name}
                </h1>

                {(doctor.subtitle || city) && (
                  <p className="mt-1.5 text-xs sm:text-sm font-bold text-slate-500 flex items-center flex-wrap gap-1.5">
                    {doctor.subtitle && (
                      <span className="text-emerald-700">{doctor.subtitle}</span>
                    )}
                    {doctor.subtitle && city && (
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {city && <span>{city}</span>}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 2. Contact Numbers FIRST */}
          {phoneEntries.length > 0 && (
            <section className="bg-white rounded-3xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs overflow-hidden">
              {phoneEntries.map((item) => (
                <div
                  key={`${item.label}-${item.value}`}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Phone size={17} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-400 block leading-tight">
                        {item.label}
                      </span>
                      <span
                        className="text-sm font-black text-slate-900 tabular-nums inline-block mt-0.5"
                        dir="ltr"
                      >
                        {item.value}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(item.value)}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                      title="نسخ الرقم"
                    >
                      <Copy size={15} />
                    </button>
                    <a
                      href={`tel:${item.value}`}
                      className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center transition-colors"
                    >
                      اتصل
                    </a>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 3. Clinic Address & About / Notes */}
          {hasClinicDetails && (
            <section className="bg-white rounded-3xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs overflow-hidden">
              {/* Clinic Address FIRST */}
              {doctor.location && (
                <div className="p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <MapPin size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-slate-400 block leading-tight">
                      عنوان العيادة
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed mt-0.5 block">
                      {doctor.location}
                    </span>
                  </div>
                </div>
              )}

              {/* About / Notes (includes schedule details) */}
              {doctor.description && (
                <div className="p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FileText size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-slate-400 block leading-tight">
                      نبذة وتفاصيل
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-700 leading-loose whitespace-pre-wrap mt-0.5">
                      {doctor.description}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}

          <p className="text-center text-[11px] font-bold text-slate-400 pt-1">
            دليل صلاح الدين الطبي
          </p>
        </div>
      </main>
    </motion.div>
  );
};
