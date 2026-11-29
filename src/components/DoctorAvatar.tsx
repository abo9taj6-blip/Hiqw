import React from 'react';

interface DoctorAvatarProps {
  name: string;
  image?: string;
  sizeClass?: string;
  iconSize?: number;
}

export const DoctorAvatar = ({
  name,
  image,
  sizeClass = 'w-14 h-14 sm:w-16 sm:h-16 rounded-xl',
  iconSize = 28,
}: DoctorAvatarProps) => {
  if (image) {
    return (
      <div
        className={`${sizeClass} bg-slate-50 border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center`}
      >
        <img
          src={image}
          className="w-full h-full object-cover"
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100/80 text-emerald-700 border border-emerald-200/70 overflow-hidden shrink-0 flex items-center justify-center`}
      aria-label={name}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="7.5" r="3.5" />
        <path d="M5.5 20.5a6.5 6.5 0 0 1 13 0" />
        <path d="M9 14.5v2a3 3 0 0 0 6 0v-2" />
        <circle cx="15" cy="17.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
};
