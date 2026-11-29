import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin,
  Stethoscope,
  SlidersHorizontal,
  X,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import { SearchBar } from './SearchBar';

export interface FilterOption {
  name: string;
  count: number;
}

interface DoctorFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  cityOptions: FilterOption[];
  selectedSpecialty: string;
  onSpecialtyChange: (specialty: string) => void;
  specialtyOptions: FilterOption[];
  totalResults: number;
  onResetFilters: () => void;
}

export const DoctorFilters = ({
  search,
  onSearchChange,
  selectedCity,
  onCityChange,
  cityOptions,
  selectedSpecialty,
  onSpecialtyChange,
  specialtyOptions,
  totalResults,
  onResetFilters,
}: DoctorFiltersProps) => {
  const [showFilterModal, setShowFilterModal] = useState(false);

  const activeFiltersCount =
    (selectedCity !== 'الكل' ? 1 : 0) + (selectedSpecialty !== 'الكل' ? 1 : 0);

  return (
    <div className="space-y-2" dir="rtl">
      {/* Compact Single Row: Search Bar + Single Filter Button */}
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <SearchBar
            value={search}
            onChange={onSearchChange}
            placeholder="ابحث باسم الطبيب أو التخصص أو المدينة..."
            focusRingClass="focus:ring-emerald-500/20"
            className="mb-0"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowFilterModal(true)}
          className={`h-12 px-3.5 rounded-2xl border flex items-center justify-center gap-2 text-xs font-black transition-colors cursor-pointer shrink-0 active:scale-95 ${
            activeFiltersCount > 0
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200/80 hover:border-emerald-300 shadow-xs'
          }`}
          title="تصفية حسب المدينة والتخصص"
        >
          <SlidersHorizontal size={17} />
          <span>تصفية</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-white text-emerald-700 text-[10px] font-black flex items-center justify-center tabular-nums">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filter Summary (only shown when a filter is active; never shows total doctor count) */}
      {activeFiltersCount > 0 && (
        <div className="flex items-center justify-between gap-2 px-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 flex-wrap font-bold min-w-0">
            {selectedCity !== 'الكل' && (
              <span className="text-emerald-700 truncate">{selectedCity}</span>
            )}
            {selectedCity !== 'الكل' && selectedSpecialty !== 'الكل' && (
              <span aria-hidden="true">·</span>
            )}
            {selectedSpecialty !== 'الكل' && (
              <span className="text-slate-800 truncate">{selectedSpecialty}</span>
            )}
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap shrink-0 py-1 px-2 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <RotateCcw size={12} />
            <span>إعادة ضبط</span>
          </button>
        </div>
      )}

      {/* Unified City & Specialty Select Modal */}
      <AnimatePresence>
        {showFilterModal && (
          <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center" dir="rtl">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFilterModal(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
            >
              <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />

              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h3 className="font-display font-black text-base text-slate-900">
                    تصفية وتصنيف الأطباء
                  </h3>
                  <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                    اختر المدينة والتخصص من القوائم أدناه
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                  title="إغلاق"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Dropdown Selection Controls */}
              <div className="p-5 space-y-5">
                {/* City Select */}
                <div className="space-y-2">
                  <label
                    htmlFor="city-filter-select"
                    className="flex items-center gap-1.5 text-xs font-black text-slate-800"
                  >
                    <MapPin size={15} className="text-emerald-600 shrink-0" />
                    <span>المدينة / القضاء</span>
                  </label>
                  <div className="relative">
                    <select
                      id="city-filter-select"
                      value={selectedCity}
                      onChange={(e) => onCityChange(e.target.value)}
                      className="w-full h-12 pr-4 pl-10 rounded-2xl bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs sm:text-sm font-bold text-slate-800 appearance-none cursor-pointer text-right"
                    >
                      <option value="الكل">كل المدن</option>
                      {cityOptions.map((city) => (
                        <option key={city.name} value={city.name}>
                          {city.name} ({city.count})
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                  </div>
                </div>

                {/* Specialty Select */}
                <div className="space-y-2">
                  <label
                    htmlFor="specialty-filter-select"
                    className="flex items-center gap-1.5 text-xs font-black text-slate-800"
                  >
                    <Stethoscope size={15} className="text-emerald-600 shrink-0" />
                    <span>التخصص الطبي</span>
                  </label>
                  <div className="relative">
                    <select
                      id="specialty-filter-select"
                      value={selectedSpecialty}
                      onChange={(e) => onSpecialtyChange(e.target.value)}
                      className="w-full h-12 pr-4 pl-10 rounded-2xl bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs sm:text-sm font-bold text-slate-800 appearance-none cursor-pointer text-right"
                    >
                      <option value="الكل">كل التخصصات</option>
                      {specialtyOptions.map((spec) => (
                        <option key={spec.name} value={spec.name}>
                          {spec.name} ({spec.count})
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="p-4 border-t border-slate-100 bg-white rounded-b-3xl flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs sm:text-sm cursor-pointer transition-colors active:scale-[0.98]"
                >
                  تطبيق ({totalResults})
                </button>

                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onCityChange('الكل');
                      onSpecialtyChange('الكل');
                    }}
                    className="h-12 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-black text-xs cursor-pointer transition-colors"
                  >
                    مسح التصفية
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
