import React from 'react';
import { motion } from 'motion/react';
import { Bell, ChevronRight } from 'lucide-react';
import { Notification } from '../types';

interface NotificationsViewProps {
  notifications: Notification[];
  readNotificationIds: string[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
  onBackHome: () => void;
}

export const NotificationsView = ({
  notifications,
  readNotificationIds,
  unreadCount,
  onMarkAllRead,
  onMarkOneRead,
  onBackHome,
}: NotificationsViewProps) => (
  <motion.div
    initial={{ x: '100%' }}
    animate={{ x: 0 }}
    exit={{ x: '100%' }}
    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    className="fixed inset-0 z-[220] bg-slate-50 flex flex-col font-sans text-right"
    dir="rtl"
  >
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 h-14 flex items-center justify-between shrink-0">
      <button
        type="button"
        onClick={onBackHome}
        className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors cursor-pointer active:scale-95 shrink-0"
        title="رجوع"
      >
        <ChevronRight size={22} />
      </button>

      <h1 className="flex-1 text-center font-display font-black text-sm text-slate-900 truncate px-3">
        الإشعارات والتنبيهات
      </h1>

      <div className="w-11 h-11 shrink-0" />
    </header>

    <main className="flex-1 overflow-y-auto custom-scrollbar">
      <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-4 pb-10">
        {unreadCount > 0 && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-3xl flex items-center gap-3">
            <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center animate-pulse shrink-0">
              <Bell size={20} />
            </div>
            <div>
              <p className="text-xs font-black text-rose-800">إشعارات جديدة غير مقروءة</p>
              <p className="text-[10px] text-rose-500/80 font-bold">
                لديك {unreadCount} إشعارات لم تقرأها بعد.
              </p>
            </div>
          </div>
        )}

        {notifications.length > 0 && (
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-black text-slate-400">
              إجمالي التنبيهات: {notifications.length}
            </span>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 active:scale-95 cursor-pointer bg-emerald-50 px-3 py-1.5 rounded-xl transition-all"
            >
              تحديد الكل كمقروء
            </button>
          </div>
        )}

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-3xl border border-slate-100 shadow-2xs">
              <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mb-4">
                <Bell size={28} className="opacity-40" />
              </div>
              <p className="text-sm font-black text-slate-700">صندوق الإشعارات فارغ</p>
              <p className="text-xs text-slate-400 font-bold mt-1.5 leading-relaxed max-w-xs">
                لا توجد أي إشعارات أو تنبيهات طبية مرسلة في الوقت الحالي.
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isUnread = !readNotificationIds.includes(notif.id);
              return (
                <div
                  key={notif.id}
                  className={`p-5 rounded-3xl border transition-all duration-300 relative overflow-hidden shadow-2xs flex flex-col gap-2.5 ${
                    isUnread ? 'bg-white border-rose-100' : 'bg-white/80 border-slate-100'
                  }`}
                >
                  {isUnread && <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-rose-500" />}

                  <div className="flex justify-between items-center gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Bell size={14} className="text-rose-500 shrink-0" />
                      <span className="text-xs font-black text-rose-600 truncate">
                        {notif.title || 'تنبيه طبي'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0 bg-slate-50 px-2 py-0.5 rounded-md">
                      {new Date(notif.timestamp || Date.now()).toLocaleDateString('ar-IQ', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed pr-1 whitespace-pre-line">
                    {notif.message}
                  </p>

                  {isUnread && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => onMarkOneRead(notif.id)}
                        className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg cursor-pointer"
                      >
                        تحديد كمقروء
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  </motion.div>
);
