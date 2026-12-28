import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Award, Flame, Info, Sparkles, X } from 'lucide-react';
import { useSystemStore } from '../store/useSystemStore';
import type { NotificationVariant } from '../types';

const VARIANT_STYLES: Record<
  NotificationVariant,
  { border: string; header: string; icon: React.ReactNode; bg: string }
> = {
  info: {
    border: 'border-cyan-400/45 shadow-hud-cyan',
    header: 'text-cyan-300',
    icon: <Info className="h-4 w-4 text-cyan-300" />,
    bg: 'from-cyan-950/85 via-slate-950/92 to-slate-950/95',
  },
  quest: {
    border: 'border-emerald-400/45',
    header: 'text-emerald-300',
    icon: <Sparkles className="h-4 w-4 text-emerald-300" />,
    bg: 'from-emerald-950/80 via-slate-950/92 to-slate-950/95',
  },
  level_up: {
    border: 'border-amber-400/60 shadow-hud-gold',
    header: 'text-amber-300',
    icon: <Award className="h-4 w-4 text-amber-300" />,
    bg: 'from-amber-950/85 via-slate-950/92 to-slate-950/95',
  },
  limit_break: {
    border: 'border-amber-400/80 shadow-hud-gold',
    header: 'text-amber-200',
    icon: <Flame className="h-4 w-4 text-amber-300" />,
    bg: 'from-amber-900/80 via-rose-950/75 to-slate-950/95',
  },
  warning: {
    border: 'border-rose-400/55 shadow-hud-crimson',
    header: 'text-rose-300',
    icon: <AlertTriangle className="h-4 w-4 text-rose-300" />,
    bg: 'from-rose-950/85 via-slate-950/92 to-slate-950/95',
  },
};

export function SystemNotificationStack() {
  const notifications = useSystemStore((s) => s.notifications);
  const dismiss = useSystemStore((s) => s.dismissNotification);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[380px] max-w-[calc(100vw-2rem)] flex-col gap-3">
      <AnimatePresence>
        {notifications.map((n) => {
          const style = VARIANT_STYLES[n.variant];
          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 48, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className={`pointer-events-auto rounded-xl border bg-gradient-to-br p-4 backdrop-blur-xl ${style.border} ${style.bg}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className={`flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest ${style.header}`}>
                    {style.icon}
                    [ THÔNG BÁO TỪ HỆ THỐNG ]
                  </div>
                  <div className="font-display text-sm font-bold text-white">{n.title}</div>
                  <p className="text-xs leading-relaxed text-slate-300">{n.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(n.id)}
                  aria-label="Đóng thông báo"
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
