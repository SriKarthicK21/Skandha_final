import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export type NotificationVariant = 'success' | 'warning' | 'error' | 'info';

interface AnimatedNotificationProps {
  id: string;
  variant?: NotificationVariant;
  title: string;
  message?: string;
  duration?: number; // ms to auto dismiss
  onClose: (id: string) => void;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export const AnimatedNotification: React.FC<AnimatedNotificationProps> = ({
  id,
  variant = 'info',
  title,
  message,
  duration,
  onClose,
  action,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const variantStyles = {
    success: {
      border: 'border-emerald-500/30',
      bg: 'bg-emerald-950/40 dark:bg-emerald-950/60',
      text: 'text-emerald-400',
      progress: 'bg-emerald-500',
      Icon: CheckCircle2,
    },
    warning: {
      border: 'border-amber-500/30',
      bg: 'bg-amber-950/40 dark:bg-amber-950/60',
      text: 'text-amber-400',
      progress: 'bg-amber-500',
      Icon: AlertTriangle,
    },
    error: {
      border: 'border-rose-500/30',
      bg: 'bg-rose-950/40 dark:bg-rose-950/60',
      text: 'text-rose-400',
      progress: 'bg-rose-500',
      Icon: XCircle,
    },
    info: {
      border: 'border-cyan-500/30',
      bg: 'bg-cyan-950/40 dark:bg-slate-900/90',
      text: 'text-cyan-400',
      progress: 'bg-cyan-500',
      Icon: Info,
    },
  }[variant];

  const IconComponent = variantStyles.Icon;

  return (
    <motion.div
      layout
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 20, scale: 0.95 }}
      transition={MOTION_TOKENS.springs.gentle}
      className={`relative overflow-hidden w-full max-w-sm rounded-xl border backdrop-blur-md shadow-xl p-3.5 mb-2 ${variantStyles.border} ${variantStyles.bg}`}
    >
      <div className="flex items-start gap-3">
        <IconComponent className={`w-5 h-5 flex-shrink-0 mt-0.5 ${variantStyles.text}`} />
        <div className="flex-1 min-w-0 pr-4">
          <div className="text-xs font-semibold text-slate-100">{title}</div>
          {message && (
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">{message}</p>
          )}
          {action && (
            <button
              onClick={action.onClick}
              className={`text-xs font-medium mt-1.5 underline underline-offset-2 ${variantStyles.text} hover:opacity-80 transition-opacity`}
            >
              {action.label}
            </button>
          )}
        </div>
        <button
          onClick={() => onClose(id)}
          className="text-slate-400 hover:text-slate-200 transition-colors p-1 -mr-1 -mt-1 rounded-md"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {duration && !shouldReduceMotion && (
        <motion.div
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: duration / 1000, ease: 'linear' }}
          className={`absolute bottom-0 left-0 h-0.5 ${variantStyles.progress} opacity-60`}
        />
      )}
    </motion.div>
  );
};

export default AnimatedNotification;
