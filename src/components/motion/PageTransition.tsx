import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface PageTransitionProps {
  pageKey: string | number;
  children: React.ReactNode;
  className?: string;
  mode?: 'fade' | 'slide-up' | 'slide-right';
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  pageKey,
  children,
  className = '',
  mode = 'fade',
}) => {
  const shouldReduceMotion = useReducedMotion();

  const getVariants = () => {
    if (shouldReduceMotion) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
    }

    switch (mode) {
      case 'slide-up':
        return {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -6 },
        };
      case 'slide-right':
        return {
          initial: { opacity: 0, x: -8 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: 8 },
        };
      case 'fade':
      default:
        return {
          initial: { opacity: 0, y: 4 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -3 },
        };
    }
  };

  const variants = getVariants();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pageKey}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
        transition={{
          duration: shouldReduceMotion ? 0.01 : MOTION_TOKENS.durations.standard,
          ease: MOTION_TOKENS.easings.smooth,
        }}
        className={`w-full max-w-full min-w-0 ${className}`}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

export default PageTransition;
