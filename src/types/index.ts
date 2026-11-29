export interface BannerAd {
  id: string;
  image?: string;
  type: 'internal' | 'external' | 'text';
  targetId?: string;
  targetType?: 'doctor';
  title?: string;
  content?: string;
  buttonText?: string;
  url?: string;
  clicks?: number;
}

export interface DoctorSpecialty {
  id: string;
  name: string;
  order?: number;
  createdAt?: number;
}

export interface Doctor {
  id: string;
  name: string;
  subtitle: string; // Medical specialty
  city?: string; // City or district in Salahaddin
  category?: 'doctor';
  description: string;
  location: string;
  phone1: string;
  phone2?: string;
  image?: string;
  isVerified?: boolean;
  showInHome?: boolean;
  reservationPhone?: string;
  createdAt?: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  isRead?: boolean;
}

export interface AppSettings {
  contactWhatsapp?: string;
  listingWhatsapp?: string;
  contactEmail?: string;
}