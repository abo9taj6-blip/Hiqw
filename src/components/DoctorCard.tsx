import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { Doctor } from '../types';
import { getDoctorCity } from '../data/cities';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorCardProps {
  doctor: Doctor;
  onSelect: (doctor: Doctor) => void;
}

export const DoctorCard = React.memo(({ doctor, onSelect }: DoctorCardProps) => {
  const city = getDoctorCity(doctor);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onSelect(doctor)}
      whileTap={{ scale: 0.985 }}
      className="group w-full bg-white rounded-2xl p-3.5 flex items-center gap-3.5 border border-slate-200/75 hover:border-emerald-300 shadow-2xs hover:shadow-sm transition-all duration-200 cursor-pointer text-right"
      dir="rtl"
    >
      <DoctorAvatar
        name={doctor.name}
        image={doctor.image}
        sizeClass="w-14 h-14 rounded-2xl"
        iconSize={26}
      />

      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
        <h3 className="font-display font-black text-[13px] sm:text-sm text-slate-900 leading-snug truncate group-hover:text-emerald-800 transition-colors">
          {doctor.name}
        </h3>

        {(doctor.subtitle || city) && (
          <p className="text-[11.5px] font-bold truncate">
            {doctor.subtitle && <span className="text-emerald-600">{doctor.subtitle}</span>}
            {doctor.subtitle && city && (
              <span className="text-slate-300 mx-1.5" aria-hidden="true">
                ·
              </span>
            )}
            {city && <span className="text-slate-400 font-semibold">{city}</span>}
          </p>
        )}
      </div>

      <div className="w-8 h-8 rounded-xl bg-slate-50 group-hover:bg-emerald-50 text-slate-400 group-hover:text-emerald-600 flex items-center justify-center shrink-0 transition-colors">
        <ChevronLeft size={16} />
      </div>
    </motion.div>
  );
});
