import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BannerAd } from '../types';

interface BannerCarouselProps {
  banners: BannerAd[];
  onBannerClick: (banner: BannerAd) => void;
}

export const BannerCarousel = ({ banners, onBannerClick }: BannerCarouselProps) => {
  const [bannerIdx, setBannerIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length]);

  if (!banners || banners.length === 0) return null;

  const currentBanner = banners[bannerIdx % banners.length];

  return (
    <div className="px-3">
      <div className="relative w-full aspect-[16/7] sm:aspect-[21/9] max-h-[280px] overflow-hidden rounded-2xl sm:rounded-3xl shadow-sm">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={currentBanner?.id}
            initial={{ x: '100%', opacity: 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
            onClick={() => currentBanner && onBannerClick(currentBanner)}
            className="absolute inset-0 w-full h-full cursor-pointer"
          >
            {currentBanner?.image ? (
              <img
                src={currentBanner.image}
                className="w-full h-full object-cover"
                alt={currentBanner.title || ''}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-600 to-teal-800" />
            )}

            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10 flex flex-col justify-between p-3.5 sm:p-4 text-right"
              dir="rtl"
            >
              <div className="flex items-center justify-start gap-2">
                <h3 className="text-xs sm:text-sm font-display font-black text-white line-clamp-1 drop-shadow-xs">
                  {currentBanner?.title}
                </h3>
              </div>

              {currentBanner?.content && (
                <div className="mt-auto">
                  <p className="text-[10px] sm:text-xs font-bold text-white/90 line-clamp-1 drop-shadow-xs">
                    {currentBanner.content}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {banners.length > 1 && (
          <div className="absolute bottom-2.5 left-3.5 flex gap-1 bg-black/30 backdrop-blur-md px-2 py-1 rounded-full z-10">
            {banners.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setBannerIdx(i)}
                className={`h-1 transition-all duration-300 rounded-full cursor-pointer ${
                  i === bannerIdx % banners.length ? 'w-4 bg-white' : 'w-1 bg-white/40'
                }`}
                aria-label={`بنر ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
