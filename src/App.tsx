import React, { useState, useEffect, lazy, Suspense, useMemo, useCallback } from 'react';
import {
  Bell,
  Shield,
  Mail,
  ChevronRight,
  Stethoscope,
  Lock,
  ExternalLink,
  AlertCircle,
  Menu,
  MessageCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';

import { Doctor, BannerAd, Notification, AppSettings } from './types';
import { SALAHADDIN_CITIES, getDoctorCity } from './data/cities';
import { firebaseService } from './services/firebaseService';
import { auth } from './lib/firebase';
import { useMedicalDirectory } from './hooks/useMedicalDirectory';
import {
  normalizeArabic,
  formatWhatsAppNumber,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from './utils/arabic';

import { SplashScreen } from './components/SplashScreen';
import { BannerCarousel } from './components/BannerCarousel';
import { DoctorFilters, FilterOption } from './components/DoctorFilters';
import { DoctorCard } from './components/DoctorCard';
import { DoctorProfilePage } from './components/DoctorProfilePage';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { OverlayPage } from './components/OverlayPage';
import { ToastContainer, ToastMessage } from './components/Toast';
import type { AdminViewType } from './components/AdminPanel';

const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('salahaddin_dark_mode');
    } catch {}
  }, []);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (user && user.email !== '9botaj7@gmail.com') {
        await signOut(auth);
        notify('هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.', 'error');
        return;
      }

      setCurrentUser(user);
      if (user) {
        try {
          const profile = await firebaseService.getDocument('users', user.uid);
          if (!profile) {
            await firebaseService.saveDocument('users', user.uid, {
              uid: user.uid,
              email: user.email || '',
              isAdmin: true,
              displayName: user.displayName || 'أدمن',
            });
          }
          setIsAdmin(true);
        } catch {
          setIsAdmin(true);
        }
      } else {
        setIsAdmin(false);
      }
    });
  }, [notify]);

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setShowLoginModal(false);
      notify('تم تسجيل الدخول بنجاح', 'success');
    } catch {
      notify('تعذر تسجيل الدخول بواسطة Google', 'error');
    }
  };

  const logout = () => {
    signOut(auth);
    setSidebarPage(null);
    setShowSideMenu(false);
    setShowNotifications(false);
    notify('تم تسجيل الخروج', 'info');
  };

  const {
    doctors,
    setDoctors,
    doctorSpecialties: doctorSpecialtiesList,
    setDoctorSpecialties: setDoctorSpecialtiesList,
    banners,
    setBanners,
    notifications,
    setNotifications,
    appSettings,
    setAppSettings,
    isLoading,
  } = useMedicalDirectory();

  const [showSplash, setShowSplash] = useState(() => isLoading);
  useEffect(() => {
    if (!isLoading) {
      setShowSplash(false);
      return;
    }
    const timer = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Navigation State
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSideMenu, setShowSideMenu] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedBanner, setSelectedBanner] = useState<BannerAd | null>(null);
  const [sidebarPage, setSidebarPage] = useState<
    'about' | 'privacy' | 'terms' | 'contact' | 'admin' | null
  >(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Search, City & Specialty Filters
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('الكل');
  const [doctorSpecialtyFilter, setDoctorSpecialtyFilter] = useState('الكل');

  // Deep-link support (?doctor=<id>)
  useEffect(() => {
    if (doctors.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const doctorId = params.get('doctor');
    if (doctorId) {
      const match = doctors.find((d) => d.id === doctorId);
      if (match) setSelectedDoctor(match);
    }
  }, [doctors]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (selectedDoctor) {
        url.searchParams.set('doctor', selectedDoctor.id);
      } else {
        url.searchParams.delete('doctor');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {}
  }, [selectedDoctor]);

  // Notifications Read State
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() =>
    safeLocalStorageGet<string[]>('read_notification_ids', [])
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
    [notifications, readNotificationIds]
  );

  const markAllNotificationsAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotificationIds(allIds);
    safeLocalStorageSet('read_notification_ids', allIds);
  };

  const markOneNotificationAsRead = (id: string) => {
    const next = [...readNotificationIds, id];
    setReadNotificationIds(next);
    safeLocalStorageSet('read_notification_ids', next);
  };

  // Scroll to top button
  const [showScrollTop, setShowScrollTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 450);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // City Filter Options (sorted by count descending, then Salahaddin default list)
  const cityOptions: FilterOption[] = useMemo(() => {
    const cityNormToCanonical = new Map<string, string>();
    const countMap = new Map<string, number>();
    SALAHADDIN_CITIES.forEach((c) => {
      countMap.set(c, 0);
      cityNormToCanonical.set(normalizeArabic(c), c);
    });

    const specFilterNorm = normalizeArabic(doctorSpecialtyFilter);

    doctors.forEach((doc) => {
      if (
        doctorSpecialtyFilter !== 'الكل' &&
        normalizeArabic(doc.subtitle || '') !== specFilterNorm
      ) {
        return;
      }
      const rawCity = getDoctorCity(doc);
      if (rawCity) {
        const canonical = cityNormToCanonical.get(normalizeArabic(rawCity)) || rawCity;
        countMap.set(canonical, (countMap.get(canonical) || 0) + 1);
      }
    });

    return Array.from(countMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [doctors, doctorSpecialtyFilter]);

  // Specialty Classification Options (ordered by active doctor count descending, then configured order)
  const specialtyOptions: FilterOption[] = useMemo(() => {
    const orderMap = new Map<string, number>();
    const normToCanonical = new Map<string, string>();
    doctorSpecialtiesList.forEach((s, idx) => {
      const name = s.name?.trim();
      if (name && !orderMap.has(name)) {
        orderMap.set(name, s.order ?? idx + 1);
        const norm = normalizeArabic(name);
        if (!normToCanonical.has(norm)) {
          normToCanonical.set(norm, name);
        }
      }
    });

    const countMap = new Map<string, number>();
    orderMap.forEach((_, name) => countMap.set(name, 0));

    const cityFilterNorm = normalizeArabic(selectedCity);

    doctors.forEach((doc) => {
      if (selectedCity !== 'الكل') {
        const docCity = getDoctorCity(doc);
        if (normalizeArabic(docCity) !== cityFilterNorm) return;
      }
      const spec = (doc.subtitle || '').trim();
      if (spec) {
        const canonical = normToCanonical.get(normalizeArabic(spec)) || spec;
        countMap.set(canonical, (countMap.get(canonical) || 0) + 1);
      }
    });

    return Array.from(countMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return (orderMap.get(a.name) ?? 999) - (orderMap.get(b.name) ?? 999);
      });
  }, [doctors, doctorSpecialtiesList, selectedCity]);

  const filteredDoctors = useMemo(() => {
    const q = normalizeArabic(search);
    const cityNorm = normalizeArabic(selectedCity);
    const specNorm = normalizeArabic(doctorSpecialtyFilter);

    return doctors
      .filter((doc) => {
        if (selectedCity !== 'الكل') {
          const docCity = normalizeArabic(getDoctorCity(doc));
          if (docCity !== cityNorm) return false;
        }
        if (doctorSpecialtyFilter !== 'الكل') {
          if (normalizeArabic(doc.subtitle || '') !== specNorm) return false;
        }
        if (!q) return true;
        return (
          normalizeArabic(doc.name || '').includes(q) ||
          normalizeArabic(doc.subtitle || '').includes(q) ||
          normalizeArabic(getDoctorCity(doc)).includes(q) ||
          normalizeArabic(doc.location || '').includes(q) ||
          normalizeArabic(doc.description || '').includes(q)
        );
      })
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
  }, [doctors, search, selectedCity, doctorSpecialtyFilter]);

  const activeDoctor = useMemo(() => {
    if (!selectedDoctor) return null;
    return doctors.find((d) => d.id === selectedDoctor.id) || selectedDoctor;
  }, [doctors, selectedDoctor]);

  // Admin State
  const [adminView, setAdminView] = useState<AdminViewType>('main');
  const [isAdding, setIsAdding] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [adminSearch, setAdminSearch] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; type: string } | null>(null);

  const normalizeExternalUrl = (raw?: string): string => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const compressCanvasToDataUrl = (canvas: HTMLCanvasElement, maxChars = 320000): string => {
    const qualities = [0.78, 0.66, 0.54, 0.42, 0.32];
    let result = canvas.toDataURL('image/jpeg', qualities[0]);
    for (let i = 1; i < qualities.length && result.length > maxChars; i++) {
      result = canvas.toDataURL('image/jpeg', qualities[i]);
    }
    return result;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field = 'image') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify('الملف المحدد ليس صورة صالحة', 'error');
      return;
    }

    setIsUploadingImage(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setIsUploadingImage(false);
      notify('تعذر قراءة ملف الصورة', 'error');
    };
    reader.onloadend = () => {
      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          const maxDim = adminView === 'banners' ? 840 : 520;

          if (width > height && width > maxDim) {
            height = (height * maxDim) / width;
            width = maxDim;
          } else if (height > maxDim) {
            width = (width * maxDim) / height;
            height = maxDim;
          }

          canvas.width = Math.max(1, Math.round(width));
          canvas.height = Math.max(1, Math.round(height));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setIsUploadingImage(false);
            notify('تعذر معالجة الصورة', 'error');
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const compressedDataUrl = compressCanvasToDataUrl(canvas);
          if (compressedDataUrl.length > 880000) {
            setIsUploadingImage(false);
            notify('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر', 'error');
            return;
          }

          const storageDisabled =
            typeof sessionStorage !== 'undefined' &&
            sessionStorage.getItem('storage_upload_fallback') === '1';

          if (!storageDisabled) {
            try {
              const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, 'image/jpeg', 0.78)
              );
              if (blob) {
                const url = await firebaseService.uploadImageBlob('medical_uploads', blob);
                setFormData((prev: any) => ({ ...prev, [field]: url }));
                notify('تم رفع الصورة بنجاح', 'success');
                return;
              }
            } catch {
              try {
                sessionStorage.setItem('storage_upload_fallback', '1');
              } catch {}
            }
          }

          setFormData((prev: any) => ({ ...prev, [field]: compressedDataUrl }));
          notify('تم ضغط وتجهيز الصورة بنجاح', 'success');
        } finally {
          setIsUploadingImage(false);
        }
      };
      img.onerror = () => {
        setIsUploadingImage(false);
        notify('الملف المحدد ليس صورة صالحة', 'error');
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const startAdd = () => {
    setEditingItem(null);
    const defaults: any = {};
    if (adminView === 'doctors') defaults.category = 'doctor';
    if (adminView === 'banners') {
      defaults.type = 'internal';
      defaults.targetType = 'doctor';
    }
    setFormData(defaults);
    setIsAdding(true);
  };

  const startEdit = (item: any) => {
    setEditingItem(item);
    const nextForm = { ...item };
    if (adminView === 'doctors' && item?.workingDays) {
      const desc = String(item.description || '').trim();
      const hours = String(item.workingDays).trim();
      if (hours && !desc.includes(hours)) {
        nextForm.description = [desc, `أوقات الدوام: ${hours}`].filter(Boolean).join('\n');
      }
      delete nextForm.workingDays;
    }
    setFormData(nextForm);
    setIsAdding(true);
  };

  const deleteItem = async (id: string, type: string) => {
    if (confirmDelete?.id !== id) {
      setConfirmDelete({ id, type });
      return;
    }

    let firestoreCol = '';
    if (type === 'doctors') firestoreCol = 'doctors';
    else if (type === 'banners') firestoreCol = 'banners';
    else if (type === 'notifications') firestoreCol = 'notifications';

    if (type === 'doctors') {
      setDoctors((prev) => {
        const next = prev.filter((i) => i.id !== id);
        safeLocalStorageSet('cached_doctors', next);
        return next;
      });
    } else if (type === 'banners') {
      setBanners((prev) => {
        const next = prev.filter((i) => i.id !== id);
        safeLocalStorageSet('cached_banners', next);
        return next;
      });
    } else if (type === 'notifications') {
      setNotifications((prev) => {
        const next = prev.filter((i) => i.id !== id);
        safeLocalStorageSet('cached_notifications', next);
        return next;
      });
    }

    if (firestoreCol) {
      try {
        await firebaseService.deleteDocument(firestoreCol, id);
        notify('تم الحذف بنجاح', 'success');
      } catch {
        notify('حدث خطأ أثناء الحذف من قاعدة البيانات', 'error');
      }
    }
    setConfirmDelete(null);
  };

  const saveItem = async () => {
    if (adminView === 'notifications') {
      if (!formData.message?.trim()) {
        notify('يرجى كتابة نص رسالة الإشعار', 'error');
        return;
      }
    } else if (adminView === 'banners') {
      const bannerTypeCheck =
        formData.type === 'external' || formData.type === 'text' ? formData.type : 'internal';
      if (!formData.title?.trim() && !formData.name?.trim() && !formData.image) {
        notify('يرجى إدخال عنوان الإعلان أو رفع صورة للبنر', 'error');
        return;
      }
      if (bannerTypeCheck === 'internal' && !String(formData.targetId || '').trim()) {
        notify('يرجى اختيار الطبيب المستهدف للبنر الداخلي', 'error');
        return;
      }
      if (bannerTypeCheck === 'external' && !normalizeExternalUrl(formData.url)) {
        notify('يرجى إدخال رابط خارجي صالح للبنر', 'error');
        return;
      }
    } else if (!formData.name?.trim() && !formData.title?.trim()) {
      notify('يرجى إدخال اسم الطبيب أو العيادة', 'error');
      return;
    }

    const isEdit = !!editingItem;
    let firestoreCol = '';
    if (adminView === 'doctors') firestoreCol = 'doctors';
    else if (adminView === 'banners') firestoreCol = 'banners';
    else if (adminView === 'notifications') firestoreCol = 'notifications';

    if (!firestoreCol) return;

    const str = (val: unknown, maxLen: number) =>
      val === undefined || val === null ? '' : String(val).trim().slice(0, maxLen);

    let dataToSave: any = {};

    if (adminView === 'notifications') {
      const notifTitle = str(formData.title || formData.name, 200) || 'تنبيه طبي من دليل صلاح الدين';
      const notifMessage = str(formData.message || formData.description || formData.content, 3000);
      dataToSave = {
        title: notifTitle,
        message: notifMessage,
        timestamp: typeof editingItem?.timestamp === 'number' ? editingItem.timestamp : Date.now(),
        isRead: typeof formData.isRead === 'boolean' ? formData.isRead : false,
      };
    } else if (adminView === 'banners') {
      const bannerType =
        formData.type === 'external' || formData.type === 'text' ? formData.type : 'internal';
      const bannerTitle = str(formData.title || formData.name, 200);
      const bannerContent = str(formData.content || formData.description || formData.message, 3000);
      const bannerImage = str(formData.image, 900000);
      const bannerTargetId = str(formData.targetId, 128);
      const bannerUrl = str(normalizeExternalUrl(formData.url), 1000);
      const bannerButtonText = str(formData.buttonText, 100);

      dataToSave = {
        type: bannerType,
        ...(bannerTitle ? { title: bannerTitle } : {}),
        ...(bannerContent ? { content: bannerContent } : {}),
        ...(bannerImage ? { image: bannerImage } : {}),
        ...(bannerType === 'internal' ? { targetType: 'doctor' } : {}),
        ...(bannerType === 'internal' && bannerTargetId ? { targetId: bannerTargetId } : {}),
        ...(bannerUrl ? { url: bannerUrl } : {}),
        ...(bannerButtonText ? { buttonText: bannerButtonText } : {}),
        ...(typeof editingItem?.clicks === 'number' ? { clicks: editingItem.clicks } : {}),
      };
    } else if (adminView === 'doctors') {
      const docName = str(formData.name || formData.title, 200);
      const docSubtitle = str(formData.subtitle, 200);
      const docCity = str(formData.city, 120);
      const docDescription = str(formData.description || formData.message || formData.content, 3000);
      const docLocation = str(formData.location, 300);
      const docPhone1 = str(formData.phone1, 40);
      const docPhone2 = str(formData.phone2, 40);
      const docReservationPhone = str(formData.reservationPhone, 40);
      const docImage = str(formData.image, 900000);

      dataToSave = {
        name: docName,
        subtitle: docSubtitle,
        category: 'doctor',
        description: docDescription,
        location: docLocation,
        phone1: docPhone1,
        ...(docCity ? { city: docCity } : {}),
        ...(docPhone2 ? { phone2: docPhone2 } : {}),
        ...(docReservationPhone ? { reservationPhone: docReservationPhone } : {}),
        ...(docImage ? { image: docImage } : {}),
        ...(typeof formData.isVerified === 'boolean' ? { isVerified: formData.isVerified } : {}),
        ...(typeof formData.showInHome === 'boolean' ? { showInHome: formData.showInHome } : {}),
        createdAt: isEdit && editingItem?.createdAt !== undefined ? editingItem.createdAt : Date.now(),
      };
    }

    try {
      let savedId = editingItem?.id;
      if (isEdit) {
        await firebaseService.replaceDocument(firestoreCol, editingItem.id, dataToSave);
      } else {
        savedId = await firebaseService.addDocument(firestoreCol, dataToSave);
      }

      const fullSavedItem = { ...dataToSave, id: savedId };

      if (adminView === 'doctors') {
        setDoctors((prev) => {
          const exists = prev.some((i) => i.id === savedId);
          const next = exists
            ? prev.map((i) => (i.id === savedId ? (fullSavedItem as Doctor) : i))
            : [fullSavedItem as Doctor, ...prev];
          safeLocalStorageSet('cached_doctors', next);
          return next;
        });
      } else if (adminView === 'banners') {
        setBanners((prev) => {
          const exists = prev.some((i) => i.id === savedId);
          const next = exists
            ? prev.map((i) => (i.id === savedId ? (fullSavedItem as BannerAd) : i))
            : [fullSavedItem as BannerAd, ...prev];
          safeLocalStorageSet('cached_banners', next);
          return next;
        });
      } else if (adminView === 'notifications') {
        setNotifications((prev) => {
          const exists = prev.some((i) => i.id === savedId);
          const next = exists
            ? prev.map((i) => (i.id === savedId ? (fullSavedItem as Notification) : i))
            : [fullSavedItem as Notification, ...prev];
          safeLocalStorageSet('cached_notifications', next);
          return next;
        });
      }

      notify('تم حفظ البيانات بنجاح', 'success');
      setIsAdding(false);
      setEditingItem(null);
      setFormData({});
    } catch (error: any) {
      notify('فشل حفظ البيانات: ' + (error?.message || String(error)), 'error');
    }
  };

  const saveSettings = async (newSettings: AppSettings) => {
    const cleanSettings: AppSettings = {
      contactWhatsapp: String(newSettings.contactWhatsapp || '').trim().slice(0, 40),
      contactEmail: String(newSettings.contactEmail || '').trim().slice(0, 200),
      ...(newSettings.listingWhatsapp
        ? { listingWhatsapp: String(newSettings.listingWhatsapp).trim().slice(0, 40) }
        : {}),
    };
    await firebaseService.replaceDocument('settings', 'general', cleanSettings);
    setAppSettings(cleanSettings);
    safeLocalStorageSet('cached_settings', cleanSettings);
  };

  const handleBannerClick = (banner: BannerAd) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === banner.id ? { ...b, clicks: (b.clicks || 0) + 1 } : b))
    );
    if (banner.type === 'external' && banner.url) {
      const safeUrl = normalizeExternalUrl(banner.url);
      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
    } else if (banner.type === 'text') {
      setSelectedBanner(banner);
    } else if (banner.type === 'internal' && banner.targetId) {
      const doc = doctors.find((d) => d.id === banner.targetId);
      if (doc) {
        setSelectedDoctor(doc);
      } else {
        notify('ملف الطبيب المرتبط بهذا الإعلان غير متوفر حالياً', 'info');
      }
    }
  };

  const contactWhatsapp = appSettings.contactWhatsapp || '07740100909';
  const contactEmail = appSettings.contactEmail || 'adel20kh21@gmail.com';

  return (
    <div className="min-h-screen font-sans bg-slate-50 text-slate-800" dir="rtl">
      <ToastContainer toasts={toasts} />

      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>

      <div className="max-w-3xl mx-auto pb-8">
        <div className="space-y-4 pb-8 animate-in fade-in duration-300">
          {/* Sticky Header */}
          <header
            className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-md border-b border-emerald-500/10 shadow-2xs relative overflow-hidden"
            dir="rtl"
          >
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-l from-emerald-500/80 via-emerald-500 to-emerald-500/30" />

            <button
              type="button"
              onClick={() => setShowSideMenu(true)}
              className="w-10 h-10 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-all cursor-pointer active:scale-95 border border-slate-200/60 shrink-0 z-10"
              title="القائمة والضبط"
            >
              <Menu size={20} />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 justify-center cursor-pointer active:scale-95 transition-transform z-10"
            >
              <div className="w-8 h-8 rounded-xl overflow-hidden shadow-sm shrink-0">
                <img
                  src="/logo.svg"
                  alt="دليل صلاح الدين"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-display font-black text-sm sm:text-base text-slate-800 whitespace-nowrap">
                دليل <span className="text-emerald-600">صلاح الدين</span>
              </span>
            </button>

            <div className="flex items-center justify-end z-10">
              <button
                type="button"
                onClick={() => setShowNotifications(true)}
                className="relative w-10 h-10 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-all cursor-pointer active:scale-95 border border-slate-200/60"
                title="الإشعارات والتنبيهات"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-rose-500 text-white rounded-full text-[10px] font-black flex items-center justify-center px-1 shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </header>

            <BannerCarousel banners={banners} onBannerClick={handleBannerClick} />

            {/* Search + City Filter + Specialty Classification + Doctors Grid */}
            <div className="px-3.5 space-y-3" dir="rtl">
              <DoctorFilters
                search={search}
                onSearchChange={setSearch}
                selectedCity={selectedCity}
                onCityChange={setSelectedCity}
                cityOptions={cityOptions}
                selectedSpecialty={doctorSpecialtyFilter}
                onSpecialtyChange={setDoctorSpecialtyFilter}
                specialtyOptions={specialtyOptions}
                totalResults={filteredDoctors.length}
                onResetFilters={() => {
                  setSearch('');
                  setSelectedCity('الكل');
                  setDoctorSpecialtyFilter('الكل');
                }}
              />

              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="bg-white p-3.5 rounded-2xl border border-slate-100 animate-pulse flex items-center gap-3"
                    >
                      <div className="w-14 h-14 bg-slate-100 rounded-xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-36 bg-slate-200 rounded-full" />
                        <div className="h-3 w-48 bg-slate-100 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400 font-bold border border-slate-100 space-y-2">
                  <p>لا يوجد أطباء مطابقين للبحث أو الفلاتر المحددة</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedCity('الكل');
                      setDoctorSpecialtyFilter('الكل');
                    }}
                    className="text-emerald-600 font-black underline cursor-pointer"
                  >
                    عرض جميع الأطباء
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                  {filteredDoctors.map((doc) => (
                    <DoctorCard
                      key={doc.id}
                      doctor={doc}
                      onSelect={(d) => setSelectedDoctor(d)}
                    />
                  ))}
                </div>
              )}
            </div>
        </div>
      </div>

      {/* Notifications Slide-over */}
      <AnimatePresence>
        {showNotifications && (
          <NotificationsView
            notifications={notifications}
            readNotificationIds={readNotificationIds}
            unreadCount={unreadCount}
            onMarkAllRead={markAllNotificationsAsRead}
            onMarkOneRead={markOneNotificationAsRead}
            onBackHome={() => setShowNotifications(false)}
          />
        )}
      </AnimatePresence>

      {/* Side Menu / Settings Drawer */}
      <AnimatePresence>
        {showSideMenu && (
          <SettingsView
            currentUser={currentUser}
            isAdmin={isAdmin}
            onClose={() => setShowSideMenu(false)}
            onOpenPage={(page) => setSidebarPage(page)}
            onOpenLogin={() => setShowLoginModal(true)}
            onLogout={logout}
          />
        )}
      </AnimatePresence>

      {/* Doctor Profile Page */}
      <AnimatePresence>
        {selectedDoctor && activeDoctor && (
          <DoctorProfilePage
            doctor={activeDoctor}
            onBack={() => setSelectedDoctor(null)}
            onNotify={notify}
          />
        )}

        {selectedBanner && (
          <OverlayPage
            title={selectedBanner.title || 'تفاصيل الإعلان'}
            onBack={() => setSelectedBanner(null)}
          >
            <div className="p-2 text-right max-w-2xl mx-auto">
              {selectedBanner.image && (
                <img
                  src={selectedBanner.image}
                  alt={selectedBanner.title || ''}
                  className="w-full h-48 object-cover rounded-3xl mb-6 shadow-md"
                />
              )}
              <p className="text-slate-800 font-bold leading-loose text-base whitespace-pre-wrap">
                {selectedBanner.content}
              </p>
              {selectedBanner.url && normalizeExternalUrl(selectedBanner.url) && (
                <a
                  href={normalizeExternalUrl(selectedBanner.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-14 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 mt-8 font-black text-sm"
                >
                  <ExternalLink size={18} /> {selectedBanner.buttonText || 'زيارة الرابط'}
                </a>
              )}
            </div>
          </OverlayPage>
        )}
      </AnimatePresence>

      {/* Admin Panel Overlay */}
      <AnimatePresence>
        {sidebarPage === 'admin' && isAdmin && (
          <OverlayPage
            title="لوحة التحكم"
            onBack={() => {
              setSidebarPage(null);
              setIsUploadingImage(false);
            }}
          >
            <Suspense
              fallback={
                <div className="flex items-center justify-center p-20 text-slate-400 font-bold text-sm">
                  جاري تحميل لوحة التحكم...
                </div>
              }
            >
              <AdminPanel
                adminView={adminView}
                setAdminView={setAdminView}
                isAdding={isAdding}
                setIsAdding={setIsAdding}
                editingItem={editingItem}
                setEditingItem={setEditingItem}
                formData={formData}
                setFormData={setFormData}
                adminSearch={adminSearch}
                setAdminSearch={setAdminSearch}
                isUploadingImage={isUploadingImage}
                handleFileUpload={handleFileUpload}
                saveItem={saveItem}
                startAdd={startAdd}
                startEdit={startEdit}
                deleteItem={deleteItem}
                doctors={doctors}
                setDoctors={setDoctors}
                banners={banners}
                notifications={notifications}
                doctorSpecialtiesList={doctorSpecialtiesList}
                setDoctorSpecialtiesList={setDoctorSpecialtiesList}
                appSettings={appSettings}
                saveSettings={saveSettings}
                notify={notify}
              />
            </Suspense>
          </OverlayPage>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 z-[700] flex items-center justify-center p-6" dir="rtl">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setConfirmDelete(null)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-xs rounded-3xl p-7 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-lg font-display font-black text-slate-800 mb-2">
                تأكيد الحذف
              </h3>
              <p className="text-xs font-bold text-slate-400 mb-6 px-2 leading-relaxed">
                هل أنت متأكد من حذف هذا العنصر نهائياً؟ لا يمكن التراجع عن هذا الإجراء.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => deleteItem(confirmDelete.id, confirmDelete.type)}
                  className="h-11 bg-rose-500 text-white rounded-xl font-black text-xs shadow-lg shadow-rose-500/20 active:scale-95 transition-all cursor-pointer"
                >
                  نعم، حذف
                </button>
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="h-11 bg-slate-100 text-slate-600 rounded-xl font-black text-xs active:scale-95 transition-all cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Scroll To Top Button */}
      <AnimatePresence>
        {showScrollTop && !selectedDoctor && !showNotifications && !sidebarPage && !selectedBanner && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 20 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-6 right-5 z-[180] w-12 h-12 bg-slate-900/90 text-white rounded-full shadow-xl flex items-center justify-center border border-white/20 active:scale-90 transition-all cursor-pointer"
            title="العودة للأعلى"
          >
            <ChevronRight size={22} className="-rotate-90" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Static Info Pages */}
      <AnimatePresence>
        {sidebarPage === 'about' && (
          <OverlayPage title="من نحن" onBack={() => setSidebarPage(null)}>
            <div className="p-2 space-y-6 text-right font-sans max-w-2xl mx-auto" dir="rtl">
              <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-8 rounded-3xl text-white shadow-xl flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-white/15 rounded-full p-1 overflow-hidden border border-white/30 mb-4 shadow-lg">
                  <img
                    src="/logo.svg"
                    alt="دليل صلاح الدين"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <h3 className="text-2xl font-display font-black mb-3">تطبيق دليل صلاح الدين</h3>
                <p className="text-sm sm:text-base font-medium leading-relaxed opacity-95 max-w-md">
                  تطبيق <span className="font-black text-amber-300">دليل صلاح الدين</span> هو دليل
                  طبي خدمي شامل، تم إنشاؤه لتوفير خدمة مجانية تسهّل على المواطنين في محافظة صلاح
                  الدين البحث عن الأطباء والعيادات التخصصية بحسب المدينة والتخصص والوصول السريع
                  لأرقام الحجز المباشرة.
                </p>
              </div>
            </div>
          </OverlayPage>
        )}

        {sidebarPage === 'privacy' && (
          <OverlayPage title="سياسة الخصوصية" onBack={() => setSidebarPage(null)}>
            <div className="p-4 space-y-6 text-right max-w-2xl mx-auto" dir="rtl">
              <div className="flex flex-col items-center py-4 opacity-25">
                <Shield size={56} className="text-emerald-600" />
              </div>
              <div className="space-y-3">
                <h4 className="font-display font-black text-slate-800">
                  ما هي البيانات التي نجمعها؟
                </h4>
                <p className="text-sm font-bold text-slate-500 leading-loose">
                  لا نقوم بجمع أي بيانات شخصية حساسة عن زوار التطبيق. جميع المعلومات المعروضة
                  (أسماء الأطباء، التخصصات، المدن، أرقام الحجز، وعناوين العيادات) هي بيانات مهنية
                  عامة معتمدة لتسهيل تواصل المرضى والمراجعين.
                </p>
              </div>
            </div>
          </OverlayPage>
        )}

        {sidebarPage === 'terms' && (
          <OverlayPage title="شروط الاستخدام" onBack={() => setSidebarPage(null)}>
            <div className="p-4 space-y-5 text-right max-w-2xl mx-auto" dir="rtl">
              <h4 className="font-display font-black text-slate-800">
                ضوابط استخدام دليل صلاح الدين الطبي
              </h4>
              <ul className="space-y-3 text-sm font-bold text-slate-500 leading-relaxed list-disc pr-5">
                <li>التطبيق يهدف لتسهيل الوصول إلى معلومات الأطباء والعيادات التخصصية وأرقام الحجز فقط.</li>
                <li>لا يغني التطبيق عن الاستشارة الطبية المباشرة أو مراجعة أقسام الطوارئ في الحالات الحرجة.</li>
                <li>يحق لإدارة الدليل تحديث أو تعديل بيانات العيادات والمواعيد بما يضمن دقة المعلومات.</li>
              </ul>
            </div>
          </OverlayPage>
        )}

        {sidebarPage === 'contact' && (
          <OverlayPage title="اتصل بنا" onBack={() => setSidebarPage(null)}>
            <div className="p-2 text-right max-w-xl mx-auto" dir="rtl">
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                    <Mail size={32} />
                  </div>
                  <h4 className="font-display font-black text-xl text-slate-800">
                    الدعم الفني والتواصل
                  </h4>
                  <p className="text-xs font-bold text-slate-400">نحن هنا لمساعدتك في أي وقت</p>
                </div>
                <div className="space-y-3">
                  <a
                    href={`https://wa.me/${formatWhatsAppNumber(contactWhatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-14 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-between px-6 font-bold text-emerald-700 hover:bg-emerald-100 transition-all"
                  >
                    <MessageCircle size={20} />
                    <span>تواصل عبر واتساب</span>
                  </a>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between px-6 font-bold text-slate-700 hover:bg-slate-100 transition-all"
                  >
                    <Mail size={20} />
                    <span>{contactEmail}</span>
                  </a>
                </div>
              </div>
            </div>
          </OverlayPage>
        )}
      </AnimatePresence>

      {/* Admin Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-[600] flex items-center justify-center p-6" dir="rtl">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              onClick={() => setShowLoginModal(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center border border-slate-100"
            >
              <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto text-amber-500 mb-5">
                <Lock size={32} />
              </div>
              <h3 className="text-xl font-display font-black text-slate-800 mb-2">
                تسجيل دخول الإدارة
              </h3>
              <p className="text-[11px] font-bold text-slate-400 leading-relaxed mb-6">
                هذه اللوحة مخصصة لإدارة تطبيق دليل صلاح الدين الطبي فقط.
              </p>

              <button
                onClick={loginWithGoogle}
                className="w-full h-14 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2.5 text-xs cursor-pointer"
              >
                <span>تسجيل الدخول بواسطة Google</span>
              </button>

              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full h-10 mt-2 text-slate-400 hover:text-slate-600 rounded-2xl font-bold text-[11px] cursor-pointer"
              >
                إلغاء الأمر
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
