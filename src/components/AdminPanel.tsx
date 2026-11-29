import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Bell,
  Stethoscope,
  ImageIcon,
  Plus,
  X,
  Trash2,
  FileOutput,
  FileInput,
  Search,
  ChevronDown,
  ArrowRight,
  Edit3,
  SlidersHorizontal,
  RotateCcw,
  Phone,
  Settings,
  Loader2,
  MapPin,
} from 'lucide-react';
import {
  Doctor,
  BannerAd,
  Notification,
  DoctorSpecialty,
  AppSettings,
} from '../types';
import { DEFAULT_DOCTOR_SPECIALTIES } from '../data/specialties';
import { SALAHADDIN_CITIES } from '../data/cities';
import { excelService } from '../services/excelService';
import { firebaseService } from '../services/firebaseService';
import { normalizeArabic, safeLocalStorageSet } from '../utils/arabic';

export type AdminViewType =
  | 'main'
  | 'doctors'
  | 'banners'
  | 'notifications'
  | 'settings';

interface AdminPanelProps {
  adminView: AdminViewType;
  setAdminView: (view: AdminViewType) => void;
  isAdding: boolean;
  setIsAdding: (v: boolean) => void;
  editingItem: any;
  setEditingItem: (v: any) => void;
  formData: any;
  setFormData: (v: any) => void;
  adminSearch: string;
  setAdminSearch: (v: string) => void;
  isUploadingImage: boolean;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, field?: string) => void;
  saveItem: () => void;
  startAdd: () => void;
  startEdit: (item: any) => void;
  deleteItem: (id: string, type: string) => void;
  doctors: Doctor[];
  setDoctors: React.Dispatch<React.SetStateAction<Doctor[]>>;
  banners: BannerAd[];
  notifications: Notification[];
  doctorSpecialtiesList: DoctorSpecialty[];
  setDoctorSpecialtiesList: React.Dispatch<React.SetStateAction<DoctorSpecialty[]>>;
  appSettings: AppSettings;
  saveSettings: (v: AppSettings) => Promise<void>;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminPanel = (props: AdminPanelProps) => {
  const {
    adminView,
    setAdminView,
    isAdding,
    setIsAdding,
    editingItem,
    setEditingItem,
    formData,
    setFormData,
    adminSearch,
    setAdminSearch,
    isUploadingImage,
    handleFileUpload,
    saveItem,
    startAdd,
    startEdit,
    deleteItem,
    doctors = [],
    setDoctors,
    banners = [],
    notifications = [],
    doctorSpecialtiesList = [],
    setDoctorSpecialtiesList,
    appSettings,
    saveSettings,
    notify,
  } = props;

  const [doctorSubTab, setDoctorSubTab] = useState<'doctors' | 'specialties'>('doctors');
  const [newSpecialtyName, setNewSpecialtyName] = useState('');
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [editingSpecialtyId, setEditingSpecialtyId] = useState<string | null>(null);
  const [editingSpecialtyName, setEditingSpecialtyName] = useState('');
  const [settingsForm, setSettingsForm] = useState<AppSettings>({
    contactWhatsapp: appSettings.contactWhatsapp || '',
    listingWhatsapp: appSettings.listingWhatsapp || '',
    contactEmail: appSettings.contactEmail || '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm({
      contactWhatsapp: appSettings.contactWhatsapp || '',
      listingWhatsapp: appSettings.listingWhatsapp || '',
      contactEmail: appSettings.contactEmail || '',
    });
  }, [appSettings]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddSpecialty = async () => {
    const trimmed = newSpecialtyName.trim().slice(0, 120);
    if (!trimmed) {
      notify('يرجى كتابة اسم التخصص', 'error');
      return;
    }
    const trimmedNorm = normalizeArabic(trimmed);
    if (doctorSpecialtiesList.some((s) => normalizeArabic(s.name) === trimmedNorm)) {
      notify('هذا التخصص موجود مسبقاً في القائمة', 'info');
      return;
    }
    const newSpec: DoctorSpecialty = {
      id: `spec-${Date.now()}`,
      name: trimmed,
      order: doctorSpecialtiesList.length + 1,
      createdAt: Date.now(),
    };
    try {
      setDoctorSpecialtiesList((prev) => {
        const next = [...prev, newSpec];
        safeLocalStorageSet('cached_doctor_specialties', next);
        return next;
      });
      await firebaseService.saveDocument('doctor_specialties', newSpec.id, newSpec);
      setNewSpecialtyName('');
      notify('تمت إضافة التخصص بنجاح', 'success');
    } catch (e: any) {
      notify('فشل حفظ التخصص: ' + (e?.message || String(e)), 'error');
    }
  };

  const handleUpdateSpecialty = async (id: string) => {
    const trimmed = editingSpecialtyName.trim().slice(0, 120);
    if (!trimmed) {
      notify('يرجى كتابة اسم التخصص الجديد', 'error');
      return;
    }

    const trimmedNorm = normalizeArabic(trimmed);
    if (
      doctorSpecialtiesList.some(
        (s) => s.id !== id && normalizeArabic(s.name) === trimmedNorm
      )
    ) {
      notify('يوجد تخصص آخر بنفس الاسم في القائمة', 'info');
      return;
    }

    const oldSpec = doctorSpecialtiesList.find((s) => s.id === id);
    const oldNorm = normalizeArabic(oldSpec?.name || '');

    try {
      setDoctorSpecialtiesList((prev) => {
        const next = prev.map((s) => (s.id === id ? { ...s, name: trimmed } : s));
        safeLocalStorageSet('cached_doctor_specialties', next);
        return next;
      });
      await firebaseService.updateDocument('doctor_specialties', id, { name: trimmed });

      let updatedCount = 0;
      if (oldNorm) {
        const affectedDoctors = doctors.filter(
          (d) =>
            normalizeArabic(d.subtitle || '') === oldNorm &&
            (d.subtitle || '').trim() !== trimmed
        );

        if (affectedDoctors.length > 0) {
          const batchPayloads = affectedDoctors.map((doc) => {
            const safeDesc = String(doc.description || '').trim().slice(0, 3000);
            const cleanDoctor: Record<string, any> = {
              id: doc.id,
              name: String(doc.name || '').trim().slice(0, 200),
              subtitle: trimmed,
              category: 'doctor',
              description: safeDesc,
              location: String(doc.location || '').trim().slice(0, 300),
              phone1: String(doc.phone1 || '').trim().slice(0, 40),
              ...(doc.city ? { city: String(doc.city).trim().slice(0, 120) } : {}),
              ...(doc.phone2 ? { phone2: String(doc.phone2).trim().slice(0, 40) } : {}),
              ...(doc.reservationPhone
                ? { reservationPhone: String(doc.reservationPhone).trim().slice(0, 40) }
                : {}),
              ...(doc.image ? { image: String(doc.image).slice(0, 900000) } : {}),
              ...(typeof doc.isVerified === 'boolean' ? { isVerified: doc.isVerified } : {}),
              ...(typeof doc.showInHome === 'boolean' ? { showInHome: doc.showInHome } : {}),
              createdAt: doc.createdAt !== undefined ? doc.createdAt : Date.now(),
            };
            return {
              collectionPath: 'doctors',
              id: doc.id,
              data: cleanDoctor,
              type: 'replace' as const,
            };
          });

          for (let i = 0; i < batchPayloads.length; i += 400) {
            await firebaseService.batchWriteDocuments(batchPayloads.slice(i, i + 400));
          }

          const affectedIds = new Set(affectedDoctors.map((d) => d.id));
          setDoctors((prev) => {
            const next = prev.map((d) =>
              affectedIds.has(d.id) ? { ...d, subtitle: trimmed } : d
            );
            safeLocalStorageSet('cached_doctors', next);
            return next;
          });
          updatedCount = affectedDoctors.length;
        }
      }

      setEditingSpecialtyId(null);
      setEditingSpecialtyName('');
      notify(
        updatedCount > 0
          ? `تم تعديل التخصص وتحديث ${updatedCount} طبيب تلقائياً`
          : 'تم تعديل اسم التخصص بنجاح',
        'success'
      );
    } catch (e: any) {
      notify('فشل تعديل التخصص: ' + (e?.message || String(e)), 'error');
    }
  };

  const handleDeleteSpecialty = async (id: string) => {
    try {
      setDoctorSpecialtiesList((prev) => {
        const next = prev.filter((s) => s.id !== id);
        safeLocalStorageSet('cached_doctor_specialties', next);
        return next;
      });
      await firebaseService.deleteDocument('doctor_specialties', id);
      notify('تم حذف التخصص بنجاح', 'success');
    } catch (e: any) {
      notify('فشل حذف التخصص: ' + (e?.message || String(e)), 'error');
    }
  };

  const handleResetDefaultSpecialties = async () => {
    try {
      const defaultList: DoctorSpecialty[] = DEFAULT_DOCTOR_SPECIALTIES.map((s, i) => ({
        id: `spec-default-${i + 1}`,
        name: s.name,
        order: i + 1,
        createdAt: Date.now() + i,
      }));
      setDoctorSpecialtiesList(defaultList);
      safeLocalStorageSet('cached_doctor_specialties', defaultList);
      await firebaseService.batchWriteDocuments(
        defaultList.map((item) => ({
          collectionPath: 'doctor_specialties',
          id: item.id,
          data: item,
          type: 'set',
        }))
      );
      notify('تم استعادة وحفظ قائمة التخصصات الافتراضية بنجاح', 'success');
    } catch {
      notify('فشل استعادة التخصصات', 'error');
    }
  };

  const handleExportExcel = () => {
    try {
      if (adminView === 'doctors') {
        excelService.exportToExcel(doctors, 'دليل_أطباء_صلاح_الدين');
      } else {
        notify('يرجى فتح قسم الأطباء والعيادات للتصدير', 'info');
      }
    } catch (err: any) {
      notify('حدث خطأ أثناء التصدير: ' + (err?.message || 'خطأ غير معروف'), 'error');
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (adminView === 'doctors') {
        const importedDoctors = await excelService.importFromExcel(file);
        if (!importedDoctors || importedDoctors.length === 0) {
          notify('لم يتم العثور على أطباء صالحين في الملف', 'error');
          return;
        }
        const prepared: Doctor[] = importedDoctors
          .map((doc: any, idx: number) => {
            const rawId = String(doc.id || '').trim();
            const safeId = /^[a-zA-Z0-9_-]{1,128}$/.test(rawId)
              ? rawId
              : `doc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
            const baseDesc = String(doc.description || '').trim();
            const legacyHours = String(doc.workingDays || '').trim();
            const combinedDesc =
              legacyHours && !baseDesc.includes(legacyHours)
                ? [baseDesc, `أوقات الدوام: ${legacyHours}`].filter(Boolean).join('\n')
                : baseDesc;

            return {
              id: safeId,
              name: String(doc.name || '').trim().slice(0, 200),
              subtitle: String(doc.subtitle || '').trim().slice(0, 200),
              city: String(doc.city || '').trim().slice(0, 120),
              category: 'doctor' as const,
              description: combinedDesc.slice(0, 3000),
              location: String(doc.location || '').trim().slice(0, 300),
              phone1: String(doc.phone1 || '').trim().slice(0, 40),
              ...(doc.phone2 ? { phone2: String(doc.phone2).trim().slice(0, 40) } : {}),
              ...(doc.reservationPhone
                ? { reservationPhone: String(doc.reservationPhone).trim().slice(0, 40) }
                : {}),
              ...(doc.image &&
              typeof doc.image === 'string' &&
              !doc.image.includes('[TRUNCATED]') &&
              (/^(https?:\/\/|data:image\/)/i.test(doc.image.trim()))
                ? { image: doc.image.trim().slice(0, 900000) }
                : {}),
              showInHome: doc.showInHome !== false,
            };
          })
          .filter((d) => d.name.length > 0);

        for (let i = 0; i < prepared.length; i += 400) {
          const slice = prepared.slice(i, i + 400);
          await firebaseService.batchWriteDocuments(
            slice.map((item) => ({
              collectionPath: 'doctors',
              id: item.id,
              data: item,
              type: 'replace',
            }))
          );
        }

        setDoctors((prev) => {
          const prevMap = new Map(prev.map((d) => [d.id, d]));
          prepared.forEach((item) => prevMap.set(item.id, item));
          const next = Array.from(prevMap.values());
          safeLocalStorageSet('cached_doctors', next);
          return next;
        });
        notify(`تم استيراد وحفظ ${prepared.length} طبيب بنجاح`, 'success');
      }
    } catch (err: any) {
      notify(`حدث خطأ أثناء معالجة الملف: ${err?.message || 'خطأ في قراءة الملف'}`, 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const navSections = [
    {
      id: 'doctors' as const,
      label: 'الأطباء والعيادات',
      subtitle: 'إدارة ملفات الأطباء والمدن والتخصصات الطبية المعتمدة',
      icon: <Stethoscope size={24} />,
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      accentBg: 'bg-emerald-500/10 text-emerald-600',
      count: doctors.length,
    },
    {
      id: 'banners' as const,
      label: 'الإعلانات والبنرات',
      subtitle: 'شريط البنرات الطبية الترويجية بأعلى الصفحة الرئيسية',
      icon: <ImageIcon size={24} />,
      badgeColor: 'bg-slate-200 text-slate-800 border-slate-300',
      accentBg: 'bg-slate-500/10 text-slate-600',
      count: banners.length,
    },
    {
      id: 'notifications' as const,
      label: 'الإشعارات',
      subtitle: 'إرسال التنبيهات الطبية والإعلانات الفورية للمستخدمين',
      icon: <Bell size={24} />,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
      accentBg: 'bg-rose-500/10 text-rose-600',
      count: notifications.length,
    },
    {
      id: 'settings' as const,
      label: 'إعدادات التواصل',
      subtitle: 'إدارة أرقام الواتساب والبريد الإلكتروني لصفحة اتصل بنا',
      icon: <Settings size={24} />,
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
      accentBg: 'bg-teal-500/10 text-teal-600',
      count: null,
    },
  ];

  const currentSection = navSections.find((s) => s.id === adminView);

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSettings(settingsForm);
      notify('تم حفظ إعدادات التواصل بنجاح', 'success');
    } catch {
      notify('فشل حفظ الإعدادات', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div
      className="flex flex-col min-h-screen bg-slate-100 text-slate-900 font-sans pb-16 text-right"
      dir="rtl"
    >
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-3 max-w-5xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            {adminView !== 'main' ? (
              <button
                onClick={() => {
                  setAdminView('main');
                  setIsAdding(false);
                  setEditingItem(null);
                  setFormData({});
                  setAdminSearch('');
                  setEditingSpecialtyId(null);
                  setEditingSpecialtyName('');
                }}
                className="h-11 px-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-2xl flex items-center gap-2 font-black text-xs sm:text-sm transition-all active:scale-95 shadow-2xs shrink-0 cursor-pointer"
              >
                <ArrowRight size={20} />
                <span>رجوع</span>
              </button>
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 border-2 border-emerald-500/20 shadow-2xs">
                <ShieldCheck size={26} />
              </div>
            )}

            <div className="flex flex-col min-w-0">
              <h1 className="text-sm sm:text-base md:text-lg font-display font-black truncate text-slate-900">
                {adminView === 'main'
                  ? 'لوحة تحكم دليل صلاح الدين'
                  : currentSection?.label || 'إدارة القسم'}
              </h1>
              <p className="text-xs font-bold text-slate-500 truncate mt-0.5">
                {adminView === 'main'
                  ? 'إدارة الأطباء والتخصصات والمدن والبنرات والإشعارات'
                  : currentSection?.count !== null && currentSection?.count !== undefined
                  ? `${currentSection.count} عنصر مسجل حالياً`
                  : 'تعديل الإعدادات العامة للتطبيق'}
              </p>
            </div>
          </div>

          {adminView !== 'main' && adminView !== 'settings' && !isAdding && (
            <button
              onClick={startAdd}
              className="h-11 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 active:scale-95 transition-all shadow-md cursor-pointer shrink-0"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">إضافة عنصر</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-3.5 sm:p-6">
        {adminView === 'main' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">
            {navSections.map((sec) => (
              <motion.div
                key={sec.id}
                whileHover={{ scale: 1.01, y: -2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  setAdminView(sec.id);
                  setIsAdding(false);
                  setEditingItem(null);
                  setFormData({});
                  setAdminSearch('');
                  setDoctorSubTab('doctors');
                  setEditingSpecialtyId(null);
                  setEditingSpecialtyName('');
                }}
                className="bg-white border-2 border-slate-200/80 rounded-3xl p-5 shadow-2xs hover:shadow-md hover:border-emerald-500/50 transition-all cursor-pointer flex flex-col justify-between min-h-[144px] group text-right"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl ${sec.accentBg} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}
                  >
                    {sec.icon}
                  </div>
                  {sec.count !== null && (
                    <span className={`text-xs font-black px-3 py-1 rounded-xl border ${sec.badgeColor}`}>
                      {sec.count} عنصر
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <h3 className="font-display font-black text-base sm:text-lg text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {sec.label}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-1 leading-relaxed line-clamp-2">
                    {sec.subtitle}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        ) : adminView === 'settings' ? (
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5 max-w-2xl mx-auto"
          >
            <div>
              <h3 className="font-display font-black text-base text-slate-900">
                إعدادات التواصل والدعم الفني
              </h3>
              <p className="text-xs text-slate-400 font-bold mt-0.5">
                تظهر هذه البيانات في صفحة «اتصل بنا»
              </p>
            </div>

            <div className="space-y-4">
              <AdminInput
                placeholder="رقم واتساب الدعم والتواصل (مثال: 07740100909)"
                value={settingsForm.contactWhatsapp || ''}
                onChange={(v) => setSettingsForm({ ...settingsForm, contactWhatsapp: v })}
              />
              <AdminInput
                placeholder="البريد الإلكتروني للتواصل"
                type="email"
                value={settingsForm.contactEmail || ''}
                onChange={(v) => setSettingsForm({ ...settingsForm, contactEmail: v })}
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </form>
        ) : (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Search & Excel Toolbar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:flex-1">
                <input
                  type="text"
                  placeholder="ابحث بالاسم أو المدينة أو التفاصيل..."
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  className="w-full h-11 pr-10 pl-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-right"
                />
                <Search
                  size={18}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
              </div>

              {adminView === 'doctors' && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={handleExportExcel}
                    className="flex-1 sm:flex-initial h-11 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shrink-0"
                  >
                    <FileOutput size={16} />
                    <span>تصدير Excel</span>
                  </button>

                  <label className="flex-1 sm:flex-initial h-11 px-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-2xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shrink-0">
                    <FileInput size={16} />
                    <span>استيراد Excel</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={handleImportExcel}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {adminView === 'doctors' && !isAdding && (
              <div className="flex items-center gap-2 p-1.5 bg-slate-200/70 rounded-2xl border border-slate-200">
                <button
                  onClick={() => setDoctorSubTab('doctors')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    doctorSubTab === 'doctors'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stethoscope size={18} />
                  <span>قائمة الأطباء والعيادات ({doctors.length})</span>
                </button>
                <button
                  onClick={() => setDoctorSubTab('specialties')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    doctorSubTab === 'specialties'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <SlidersHorizontal size={18} />
                  <span>إدارة التخصصات الطبية ({doctorSpecialtiesList.length})</span>
                </button>
              </div>
            )}

            {/* Add / Edit Form */}
            {isAdding && (
              <div className="bg-white p-5 sm:p-7 rounded-3xl border-2 border-emerald-500/30 shadow-lg space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                      <Plus size={22} />
                    </div>
                    <div>
                      <h3 className="font-display font-black text-slate-900 text-base">
                        {editingItem ? 'تعديل البيانات الحالية' : 'إضافة عنصر جديد بالقسم'}
                      </h3>
                      <p className="text-xs text-slate-400 font-bold">
                        أدخل البيانات المطلوبة ثم انقر على حفظ البيانات
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setIsAdding(false);
                      setEditingItem(null);
                      setFormData({});
                    }}
                    className="w-11 h-11 bg-slate-100 text-slate-600 rounded-2xl flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-5">
                  {adminView !== 'notifications' && (
                    <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border-2 border-slate-200/80">
                      <div className="w-20 h-20 bg-white rounded-2xl shadow-2xs overflow-hidden flex items-center justify-center relative border-2 border-slate-300 shrink-0">
                        {isUploadingImage ? (
                          <Loader2 className="animate-spin text-emerald-600" size={26} />
                        ) : formData.image ? (
                          <img
                            src={formData.image}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        ) : (
                          <ImageIcon className="text-slate-400" size={30} />
                        )}
                        <input
                          type="file"
                          onChange={(e) => handleFileUpload(e, 'image')}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          accept="image/*"
                          disabled={isUploadingImage}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-slate-900">
                          {adminView === 'banners' ? 'صورة البنر الإعلاني' : 'صورة الطبيب / العيادة'}
                        </p>
                        <p className="text-xs text-slate-500 font-bold mt-1">
                          {isUploadingImage
                            ? 'جاري ضغط وتجهيز الصورة...'
                            : 'انقر فوق المربع لاختيار صورة'}
                        </p>
                        {formData.image && !isUploadingImage && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, image: '' })}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-black text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>إزالة الصورة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <AdminInput
                      placeholder={
                        adminView === 'notifications'
                          ? 'عنوان الإشعار الرئيسي'
                          : adminView === 'banners'
                          ? 'عنوان الإعلان الترويجي'
                          : 'اسم الطبيب أو العيادة'
                      }
                      value={
                        adminView === 'doctors'
                          ? formData.name || formData.title || ''
                          : formData.title || formData.name || ''
                      }
                      onChange={(v) =>
                        setFormData({
                          ...formData,
                          ...(adminView === 'doctors' ? { name: v } : { title: v }),
                        })
                      }
                    />

                    {adminView === 'doctors' && (
                      <>
                        <div className="space-y-1.5 text-right">
                          <label className="text-xs font-black text-slate-700">
                            التخصص الطبي المعتمد:
                          </label>
                          <div className="relative">
                            <select
                              value={formData.subtitle || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__CUSTOM__') {
                                  setFormData({ ...formData, subtitle: '', _isCustomSpecialty: true });
                                } else {
                                  setFormData({ ...formData, subtitle: val, _isCustomSpecialty: false });
                                }
                              }}
                              className="w-full h-12 px-4 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-500 font-bold text-xs sm:text-sm text-slate-800 outline-none cursor-pointer appearance-none text-right"
                              dir="rtl"
                            >
                              <option value="">-- اختر التخصص الطبي --</option>
                              {doctorSpecialtiesList.map((spec) => (
                                <option key={spec.id} value={spec.name}>
                                  {spec.name}
                                </option>
                              ))}
                              <option value="__CUSTOM__">إدخال تخصص جديد يدوياً...</option>
                            </select>
                            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                              <ChevronDown size={18} />
                            </div>
                          </div>

                          {(formData._isCustomSpecialty ||
                            (formData.subtitle &&
                              !doctorSpecialtiesList.some((s) => s.name === formData.subtitle))) && (
                            <div className="pt-1.5">
                              <AdminInput
                                placeholder="اكتب اسم التخصص الجديد..."
                                value={formData.subtitle || ''}
                                onChange={(v) => setFormData({ ...formData, subtitle: v })}
                              />
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5 text-right">
                          <label className="text-xs font-black text-slate-700">
                            المدينة / القضاء (صلاح الدين):
                          </label>
                          <div className="relative">
                            <select
                              value={formData.city || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__CUSTOM_CITY__') {
                                  setFormData({ ...formData, city: '', _isCustomCity: true });
                                } else {
                                  setFormData({ ...formData, city: val, _isCustomCity: false });
                                }
                              }}
                              className="w-full h-12 px-4 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-500 font-bold text-xs sm:text-sm text-slate-800 outline-none cursor-pointer appearance-none text-right"
                              dir="rtl"
                            >
                              <option value="">-- اختر المدينة أو القضاء --</option>
                              {SALAHADDIN_CITIES.map((city) => (
                                <option key={city} value={city}>
                                  {city}
                                </option>
                              ))}
                              <option value="__CUSTOM_CITY__">إدخال مدينة / ناحية يدوياً...</option>
                            </select>
                            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                              <ChevronDown size={18} />
                            </div>
                          </div>

                          {(formData._isCustomCity ||
                            (formData.city && !SALAHADDIN_CITIES.includes(formData.city))) && (
                            <div className="pt-1.5">
                              <AdminInput
                                placeholder="اكتب اسم المدينة أو الناحية..."
                                value={formData.city || ''}
                                onChange={(v) => setFormData({ ...formData, city: v })}
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {adminView === 'banners' && (
                      <>
                        <div className="space-y-1.5 text-right">
                          <label className="text-xs font-black text-slate-700">نوع البنر:</label>
                          <select
                            value={formData.type || 'internal'}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            className="w-full h-12 px-4 rounded-2xl bg-slate-50 border-2 border-slate-200 font-bold text-xs sm:text-sm text-slate-800 outline-none cursor-pointer text-right"
                          >
                            <option value="internal">ربط داخلي بملف طبيب</option>
                            <option value="external">رابط خارجي</option>
                            <option value="text">إعلان نصي</option>
                          </select>
                        </div>

                        {formData.type === 'internal' && (
                          <div className="space-y-1.5 text-right">
                            <label className="text-xs font-black text-slate-700">
                              اختر الطبيب المستهدف:
                            </label>
                            <select
                              value={formData.targetId || ''}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  targetType: 'doctor',
                                  targetId: e.target.value,
                                })
                              }
                              className="w-full h-12 px-4 rounded-2xl bg-slate-50 border-2 border-slate-200 font-bold text-xs sm:text-sm text-slate-800 outline-none cursor-pointer text-right"
                            >
                              <option value="">-- اختر الطبيب --</option>
                              {doctors.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {(formData.type === 'external' || formData.type === 'text') && (
                          <AdminInput
                            placeholder="الرابط (اختياري للإعلان النصي)"
                            value={formData.url || ''}
                            onChange={(v) => setFormData({ ...formData, url: v })}
                          />
                        )}
                      </>
                    )}

                    {adminView === 'doctors' && (
                      <>
                        <AdminInput
                          placeholder="رقم الهاتف الأساسي"
                          value={formData.phone1 || ''}
                          onChange={(v) => setFormData({ ...formData, phone1: v })}
                        />
                        <AdminInput
                          placeholder="رقم الحجز المباشر (اختياري)"
                          value={formData.reservationPhone || ''}
                          onChange={(v) => setFormData({ ...formData, reservationPhone: v })}
                        />
                        <AdminInput
                          placeholder="رقم هاتف ثانوي (اختياري)"
                          value={formData.phone2 || ''}
                          onChange={(v) => setFormData({ ...formData, phone2: v })}
                        />
                        <AdminInput
                          placeholder="العنوان التفصيلي للعيادة (مثال: شارع الأطباء - قرب مستشفى تكريت)"
                          value={formData.location || ''}
                          onChange={(v) => setFormData({ ...formData, location: v })}
                        />
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5 text-right">
                    <label className="text-xs font-black text-slate-700">
                      {adminView === 'notifications'
                        ? 'نص الإشعار والتفاصيل:'
                        : adminView === 'banners'
                        ? 'وصف قصير للبنر:'
                        : 'نبذة عن الطبيب وأوقات الدوام:'}
                    </label>
                    <textarea
                      placeholder={
                        adminView === 'doctors'
                          ? 'اكتب نبذة عن الطبيب وأيام وأوقات الدوام هنا...'
                          : 'اكتب التفاصيل هنا...'
                      }
                      rows={3}
                      value={
                        adminView === 'notifications'
                          ? formData.message || ''
                          : adminView === 'banners'
                          ? formData.content || ''
                          : formData.description || ''
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({
                          ...formData,
                          ...(adminView === 'notifications'
                            ? { message: val }
                            : adminView === 'banners'
                            ? { content: val }
                            : { description: val }),
                        });
                      }}
                      className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 font-bold text-xs sm:text-sm text-slate-800 outline-none focus:border-emerald-500 transition-all text-right resize-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={saveItem}
                      disabled={isUploadingImage}
                      className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                    >
                      حفظ البيانات
                    </button>
                    <button
                      onClick={() => {
                        setIsAdding(false);
                        setEditingItem(null);
                        setFormData({});
                      }}
                      className="px-6 h-12 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-black text-sm transition-all active:scale-95 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Doctor Specialties Sub-Tab */}
            {adminView === 'doctors' && doctorSubTab === 'specialties' && !isAdding && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2 flex-wrap">
                  <div>
                    <h3 className="font-display font-black text-slate-900 text-base">
                      إدارة التخصصات الطبية المعتمدة
                    </h3>
                    <p className="text-xs text-slate-400 font-bold">
                      أضف أو عدّل التخصصات التي تظهر في قوائم تصنيف الأطباء
                    </p>
                  </div>
                  <button
                    onClick={handleResetDefaultSpecialties}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>استعادة التخصصات الافتراضية</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اكتب اسم التخصص الطبي الجديد..."
                    value={newSpecialtyName}
                    onChange={(e) => setNewSpecialtyName(e.target.value)}
                    className="flex-1 h-12 px-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-right"
                  />
                  <button
                    onClick={handleAddSpecialty}
                    className="h-12 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center gap-2 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <Plus size={18} />
                    <span>إضافة</span>
                  </button>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="ابحث في التخصصات..."
                    value={specialtySearch}
                    onChange={(e) => setSpecialtySearch(e.target.value)}
                    className="w-full h-10 pr-9 pl-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 text-right"
                  />
                  <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto">
                  {doctorSpecialtiesList
                    .filter(
                      (s) =>
                        !specialtySearch.trim() ||
                        normalizeArabic(s.name).includes(normalizeArabic(specialtySearch))
                    )
                    .map((spec) => (
                      <div
                        key={spec.id}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-2"
                      >
                        {editingSpecialtyId === spec.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editingSpecialtyName}
                              onChange={(e) => setEditingSpecialtyName(e.target.value)}
                              className="flex-1 h-8 px-2 bg-white border rounded-lg text-xs font-bold text-right"
                            />
                            <button
                              onClick={() => handleUpdateSpecialty(spec.id)}
                              className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-lg"
                            >
                              حفظ
                            </button>
                            <button
                              onClick={() => setEditingSpecialtyId(null)}
                              className="px-2 py-1 bg-slate-200 text-slate-700 text-[10px] font-black rounded-lg"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-bold text-xs text-slate-800 truncate">
                              {spec.name}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => {
                                  setEditingSpecialtyId(spec.id);
                                  setEditingSpecialtyName(spec.name);
                                }}
                                className="w-7 h-7 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center"
                                title="تعديل"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteSpecialty(spec.id)}
                                className="w-7 h-7 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-600 flex items-center justify-center"
                                title="حذف"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Items List */}
            {!isAdding && !(adminView === 'doctors' && doctorSubTab === 'specialties') && (
              <div className="space-y-3">
                {(() => {
                  let items: any[] = [];
                  if (adminView === 'doctors') items = doctors;
                  else if (adminView === 'banners') items = banners;
                  else if (adminView === 'notifications') items = notifications;

                  const qNorm = normalizeArabic(adminSearch);
                  const qRaw = adminSearch.trim();
                  const filtered = items.filter((item) => {
                    if (!qNorm) return true;
                    return (
                      normalizeArabic(item.name || '').includes(qNorm) ||
                      normalizeArabic(item.title || '').includes(qNorm) ||
                      normalizeArabic(item.subtitle || '').includes(qNorm) ||
                      normalizeArabic(item.city || '').includes(qNorm) ||
                      normalizeArabic(item.location || '').includes(qNorm) ||
                      normalizeArabic(item.description || '').includes(qNorm) ||
                      normalizeArabic(item.message || '').includes(qNorm) ||
                      normalizeArabic(item.content || '').includes(qNorm) ||
                      (item.phone1 && String(item.phone1).includes(qRaw)) ||
                      (item.phone2 && String(item.phone2).includes(qRaw)) ||
                      (item.reservationPhone && String(item.reservationPhone).includes(qRaw))
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
                        <p className="text-sm font-black text-slate-500">
                          لا توجد عناصر مسجلة تطابق هذا البحث
                        </p>
                        <button
                          onClick={startAdd}
                          className="mt-4 px-5 py-2.5 bg-emerald-600 text-white rounded-2xl text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer"
                        >
                          <Plus size={16} />
                          <span>إضافة أول عنصر</span>
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 gap-3">
                      {filtered.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs hover:shadow-sm transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-right"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              ) : adminView === 'doctors' ? (
                                <Stethoscope className="text-emerald-600" size={24} />
                              ) : adminView === 'notifications' ? (
                                <Bell className="text-rose-600" size={24} />
                              ) : (
                                <ImageIcon className="text-slate-400" size={24} />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4 className="font-display font-black text-sm sm:text-base text-slate-900 truncate">
                                {item.name || item.title}
                              </h4>

                              {item.subtitle && (
                                <p className="text-xs font-bold text-emerald-600 mt-0.5 truncate">
                                  {item.subtitle}
                                </p>
                              )}

                              {adminView === 'notifications' && item.message && (
                                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                                  {item.message}
                                </p>
                              )}

                              <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400 mt-1 flex-wrap">
                                {item.city && (
                                  <span className="flex items-center gap-1 text-slate-600">
                                    <MapPin size={12} className="text-emerald-600" />
                                    <span>{item.city}</span>
                                  </span>
                                )}
                                {item.phone1 && (
                                  <span className="flex items-center gap-1 tabular-nums" dir="ltr">
                                    <Phone size={12} />
                                    <span>{item.phone1}</span>
                                  </span>
                                )}
                                {item.location && <span>{item.location}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              onClick={() => startEdit(item)}
                              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                              title="تعديل"
                            >
                              <Edit3 size={17} />
                            </button>

                            <button
                              onClick={() => deleteItem(item.id, adminView)}
                              className="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                              title="حذف"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

const AdminInput = ({
  placeholder,
  value,
  onChange,
  type = 'text',
}: {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) => (
  <div className="space-y-1.5 text-right">
    <label className="text-xs font-black text-slate-700">{placeholder}:</label>
    <input
      type={type}
      placeholder={placeholder}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-12 px-4 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-500 font-bold text-xs sm:text-sm text-slate-800 outline-none transition-all text-right"
    />
  </div>
);
