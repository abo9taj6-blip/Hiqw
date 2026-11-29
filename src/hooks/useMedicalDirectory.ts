import { useState, useEffect, useCallback } from 'react';
import {
  Doctor,
  DoctorSpecialty,
  BannerAd,
  Notification,
  AppSettings,
} from '../types';
import { DEFAULT_DOCTOR_SPECIALTIES } from '../data/specialties';
import { firebaseService } from '../services/firebaseService';
import { safeLocalStorageGet, safeLocalStorageSet } from '../utils/arabic';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes smart cache

export function useMedicalDirectory() {
  const [doctors, setDoctors] = useState<Doctor[]>(() =>
    safeLocalStorageGet<Doctor[]>('cached_doctors', [])
  );
  const [doctorSpecialties, setDoctorSpecialties] = useState<DoctorSpecialty[]>(() => {
    const cached = safeLocalStorageGet<DoctorSpecialty[]>('cached_doctor_specialties', []);
    return cached.length > 0 ? cached : DEFAULT_DOCTOR_SPECIALTIES;
  });
  const [banners, setBanners] = useState<BannerAd[]>(() =>
    safeLocalStorageGet<BannerAd[]>('cached_banners', [])
  );
  const [notifications, setNotifications] = useState<Notification[]>(() =>
    safeLocalStorageGet<Notification[]>('cached_notifications', [])
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    safeLocalStorageGet<AppSettings>('cached_settings', {})
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const cachedDocs = safeLocalStorageGet<Doctor[]>('cached_doctors', []);
    return cachedDocs.length === 0;
  });

  useEffect(() => {
    try {
      localStorage.removeItem('cached_medicalComplexes');
    } catch {}
  }, []);

  const fetchAll = useCallback(async () => {
    const lastFetch = Number(localStorage.getItem('lastFullFetch') || 0);
    if (Date.now() - lastFetch < CACHE_TTL_MS) {
      setIsLoading(false);
      return;
    }

    try {
      const [
        doctorsData,
        specialtiesData,
        bannersData,
        notificationsData,
        settingsData,
      ] = await Promise.all([
        firebaseService.fetchCollectionOnce<Doctor>('doctors', undefined, 'desc', 1000),
        firebaseService.fetchCollectionOnce<DoctorSpecialty>('doctor_specialties', 'order', 'asc', 200),
        firebaseService.fetchCollectionOnce<BannerAd>('banners', undefined, 'desc', 50),
        firebaseService.fetchCollectionOnce<Notification>('notifications', undefined, 'desc', 100),
        firebaseService.fetchCollectionOnce<any>('settings', undefined, 'desc', 5),
      ]);

      setDoctors(doctorsData);
      if (specialtiesData && specialtiesData.length > 0) {
        setDoctorSpecialties(specialtiesData);
        safeLocalStorageSet('cached_doctor_specialties', specialtiesData);
      }
      setBanners(bannersData);

      const sortedNotifications = [...notificationsData].sort(
        (a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0)
      );
      setNotifications(sortedNotifications);

      const generalConfig = settingsData.find((d) => d.id === 'general');
      if (generalConfig) {
        const nextSettings: AppSettings = {
          contactWhatsapp: generalConfig.contactWhatsapp,
          listingWhatsapp: generalConfig.listingWhatsapp,
          contactEmail: generalConfig.contactEmail,
        };
        setAppSettings(nextSettings);
        safeLocalStorageSet('cached_settings', nextSettings);
      }

      safeLocalStorageSet('cached_doctors', doctorsData);
      safeLocalStorageSet('cached_banners', bannersData);
      safeLocalStorageSet('cached_notifications', sortedNotifications);
      try {
        localStorage.setItem('lastFullFetch', String(Date.now()));
      } catch {}
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    doctors,
    setDoctors,
    doctorSpecialties,
    setDoctorSpecialties,
    banners,
    setBanners,
    notifications,
    setNotifications,
    appSettings,
    setAppSettings,
    isLoading,
  };
}
