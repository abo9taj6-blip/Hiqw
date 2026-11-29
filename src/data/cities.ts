import { Doctor } from '../types';
import { normalizeArabic } from '../utils/arabic';

export const SALAHADDIN_CITIES: string[] = [
  'تكريت',
  'سامراء',
  'بيجي',
  'بلد',
  'الشرقاط',
  'الدجيل',
  'طوزخورماتو',
  'الدور',
  'الضلوعية',
  'العلم',
  'الإسحاقي',
  'يثرب',
  'آمرلي',
  'سليمان بيك',
];

export function getDoctorCity(doctor: Doctor): string {
  const explicitCity = doctor.city?.trim();
  if (explicitCity) return explicitCity;

  const locationNorm = normalizeArabic(doctor.location || '');
  if (!locationNorm) return '';

  for (const city of SALAHADDIN_CITIES) {
    if (locationNorm.includes(normalizeArabic(city))) {
      return city;
    }
  }
  return '';
}
