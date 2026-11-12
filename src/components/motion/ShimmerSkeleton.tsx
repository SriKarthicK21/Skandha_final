import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface ShimmerSkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: 'sm' | 'md' | 'lg' | 'full' | 'none';
}

export const ShimmerSkeleton: React.FC<ShimmerSkeletonProps> = ({
  className = '',
  width = '100%',
  height = '1rem',
  rounded = 'md',
}) => {
  const shouldReduceMotion = useReducedMotion();

  const roundedClass = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  }[rounded];

  const style: React.CSSProperties = {
    width,
    height,
  };

  return (
    <div
      style={style}
      className={`relative overflow-hidden bg-slate-200/60 dark:bg-slate-800/60 border border-slate-300/30 dark:border-slate-700/40 ${roundedClass} ${className}`}
    >
      {!shouldReduceMotion && (
        <motion.div
          className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 dark:via-cyan-400/10 to-transparent"
          animate={{
            translateX: ['-100%', '200%'],
          }}
          transition={{
            repeat: Infinity,
            duration: 1.6,
            ease: 'easeInOut',
          }}
        />
      )}
    </div>
  );
};

export default ShimmerSkeleton;
