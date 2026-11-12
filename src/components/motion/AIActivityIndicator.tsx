import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface AIActivityIndicatorProps {
  status?: 'idle' | 'thinking' | 'streaming' | 'success' | 'alert';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AIActivityIndicator: React.FC<AIActivityIndicatorProps> = ({
  status = 'idle',
  label,
  size = 'md',
  className = '',
}) => {
  const shouldReduceMotion = useReducedMotion();

  const sizeDimensions = {
    sm: { box: 'w-6 h-6', icon: 'w-3.5 h-3.5', text: 'text-[11px]' },
    md: { box: 'w-8 h-8', icon: 'w-4 h-4', text: 'text-xs' },
    lg: { box: 'w-10 h-10', icon: 'w-5 h-5', text: 'text-sm' },
  }[size];

  const statusConfig = {
    idle: {
      color: 'from-blue-500 to-indigo-600',
      border: 'border-blue-400/30',
      glow: 'shadow-blue-500/20',
      iconColor: 'text-blue-300',
    },
    thinking: {
      color: 'from-cyan-500 via-indigo-500 to-purple-600',
      border: 'border-cyan-400/50',
      glow: 'shadow-cyan-500/30',
      iconColor: 'text-cyan-200',
    },
    streaming: {
      color: 'from-emerald-500 to-cyan-500',
      border: 'border-emerald-400/50',
      glow: 'shadow-emerald-500/30',
      iconColor: 'text-emerald-200',
    },
    success: {
      color: 'from-emerald-400 to-teal-500',
      border: 'border-emerald-400/40',
      glow: 'shadow-emerald-500/20',
      iconColor: 'text-emerald-300',
    },
    alert: {
      color: 'from-amber-500 to-rose-500',
      border: 'border-amber-400/40',
      glow: 'shadow-amber-500/20',
      iconColor: 'text-amber-300',
    },
  }[status];

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div className={`relative ${sizeDimensions.box} flex items-center justify-center`}>
        {/* Radar Pulse Halo */}
        {!shouldReduceMotion && (status === 'thinking' || status === 'streaming') && (
          <motion.div
            className={`absolute inset-0 rounded-xl bg-gradient-to-r ${statusConfig.color} opacity-40 blur-[4px]`}
            animate={{
              scale: [1, 1.4, 1],
              opacity: [0.3, 0.7, 0.3],
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {/* Central Core */}
        <div
          className={`relative z-10 w-full h-full rounded-xl bg-gradient-to-br ${statusConfig.color} ${statusConfig.border} border p-0.5 shadow-md ${statusConfig.glow} flex items-center justify-center`}
        >
          <motion.div
            animate={
              !shouldReduceMotion && status === 'thinking'
                ? { rotate: 360 }
                : undefined
            }
            transition={
              !shouldReduceMotion && status === 'thinking'
                ? { duration: 4, repeat: Infinity, ease: 'linear' }
                : undefined
            }
          >
            <Sparkles className={`${sizeDimensions.icon} ${statusConfig.iconColor}`} />
          </motion.div>
        </div>
      </div>

      {label && (
        <span className={`font-medium text-slate-200 ${sizeDimensions.text}`}>
          {label}
        </span>
      )}
    </div>
  );
};

export default AIActivityIndicator;
