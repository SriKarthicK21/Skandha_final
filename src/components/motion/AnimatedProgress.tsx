import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface AnimatedProgressProps {
  value: number; // 0 to 100
  max?: number;
  height?: number | string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'cyan' | 'gradient';
  showShimmer?: boolean;
  className?: string;
}

export const AnimatedProgress: React.FC<AnimatedProgressProps> = ({
  value,
  max = 100,
  height = 6,
  variant = 'primary',
  showShimmer = true,
  className = '',
}) => {
  const shouldReduceMotion = useReducedMotion();
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const variantStyles = {
    primary: 'bg-blue-600 dark:bg-blue-500',
    success: 'bg-emerald-500 dark:bg-emerald-400',
    warning: 'bg-amber-500 dark:bg-amber-400',
    danger: 'bg-rose-500 dark:bg-rose-400',
    cyan: 'bg-cyan-500 dark:bg-cyan-400',
    gradient: 'bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400',
  }[variant];

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{ height }}
      className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/80 relative border border-slate-200/50 dark:border-slate-700/50 ${className}`}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={
          shouldReduceMotion
            ? { duration: 0.01 }
            : {
                duration: MOTION_TOKENS.durations.dataViz,
                ease: MOTION_TOKENS.easings.smooth,
              }
        }
        className={`h-full rounded-full relative ${variantStyles}`}
      >
        {/* Subtle Shimmer Ray */}
        {showShimmer && percentage > 5 && !shouldReduceMotion && (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-pass pointer-events-none" />
        )}
      </motion.div>
    </div>
  );
};

export default AnimatedProgress;
