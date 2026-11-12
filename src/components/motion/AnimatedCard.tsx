import React from 'react';
import { motion, HTMLMotionProps, useReducedMotion } from 'motion/react';
import { useGRC } from '../../context/GRCContext';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface AnimatedCardProps extends HTMLMotionProps<'div'> {
  elevation?: 1 | 2 | 3;
  status?: 'default' | 'success' | 'warning' | 'critical' | 'info';
  statusBorder?: boolean;
  isInteractive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  fullHeight?: boolean;
  selected?: boolean;
  glowOnHover?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const AnimatedCard: React.FC<AnimatedCardProps> = ({
  elevation = 1,
  status = 'default',
  statusBorder = false,
  isInteractive = false,
  padding = 'md',
  fullHeight = true,
  selected = false,
  glowOnHover = false,
  children,
  className = '',
  onClick,
  ...props
}) => {
  const { theme } = useGRC();
  const isLight = theme === 'light';
  const shouldReduceMotion = useReducedMotion();

  const paddingClass = {
    none: 'p-0',
    sm: 'p-3 sm:p-3.5',
    md: 'p-4 sm:p-5',
    lg: 'p-5 sm:p-6',
  }[padding];

  // Elevation base styling with subtle enterprise glassmorphism
  const elevationClasses =
    elevation === 2
      ? isLight
        ? 'bg-white/95 backdrop-blur-md border-slate-300/80 shadow-xs hover:shadow-md'
        : 'bg-[#111A2E]/95 backdrop-blur-md border-slate-700/80 shadow-sm hover:shadow-md'
      : elevation === 3
      ? isLight
        ? 'bg-white border-slate-300 shadow-md'
        : 'bg-[#162136] border-slate-700 shadow-xl'
      : isLight
      ? 'bg-white/90 backdrop-blur-sm border-slate-200/90 hover:border-slate-300/90 shadow-2xs'
      : 'bg-[#101A30]/90 backdrop-blur-sm border-slate-800 hover:border-slate-700/80 shadow-xs';

  // Semantic Status Styling
  let statusClasses = '';
  if (status === 'critical') {
    statusClasses = isLight
      ? 'border-rose-300 bg-rose-50/20'
      : 'border-rose-900/60 bg-rose-950/10';
  } else if (status === 'warning') {
    statusClasses = isLight
      ? 'border-amber-300 bg-amber-50/20'
      : 'border-amber-900/60 bg-amber-950/10';
  } else if (status === 'success') {
    statusClasses = isLight
      ? 'border-emerald-300 bg-emerald-50/20'
      : 'border-emerald-900/60 bg-emerald-950/10';
  } else if (status === 'info') {
    statusClasses = isLight
      ? 'border-blue-300 bg-blue-50/20'
      : 'border-blue-900/60 bg-blue-950/10';
  }

  const selectedClasses = selected
    ? 'ring-2 ring-blue-600 border-blue-600 dark:ring-blue-500 dark:border-blue-500 shadow-md shadow-blue-500/10'
    : '';

  const hoverGlowClass =
    glowOnHover && (isInteractive || onClick)
      ? isLight
        ? 'hover:shadow-[0_4px_20px_-4px_rgba(49,87,213,0.12)]'
        : 'hover:shadow-[0_4px_20px_-4px_rgba(79,125,255,0.16)]'
      : '';

  const heightClasses = fullHeight ? 'flex flex-col h-full min-h-0' : 'block';

  return (
    <motion.div
      whileHover={
        !shouldReduceMotion && (isInteractive || onClick)
          ? {
              y: -2,
              transition: {
                duration: MOTION_TOKENS.durations.fast,
                ease: MOTION_TOKENS.easings.smooth,
              },
            }
          : undefined
      }
      whileTap={
        !shouldReduceMotion && (isInteractive || onClick)
          ? { scale: 0.995, y: 0 }
          : undefined
      }
      onClick={onClick}
      className={`rounded-xl border ${elevationClasses} ${statusClasses} ${selectedClasses} ${hoverGlowClass} ${paddingClass} ${heightClasses} relative min-w-0 transition-colors duration-200 ${
        isInteractive || onClick ? 'cursor-pointer select-none' : ''
      } ${className}`}
      {...props}
    >
      {/* Optional Top Status Accent Bar */}
      {statusBorder && status !== 'default' && (
        <div
          className={`absolute top-0 left-0 right-0 h-1 rounded-t-xl ${
            status === 'critical'
              ? 'bg-rose-500'
              : status === 'warning'
              ? 'bg-amber-500'
              : status === 'success'
              ? 'bg-emerald-500'
              : 'bg-blue-500'
          }`}
        />
      )}
      {children}
    </motion.div>
  );
};

export default AnimatedCard;
