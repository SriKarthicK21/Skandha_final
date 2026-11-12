import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface AnimatedChartProps {
  children: React.ReactNode;
  delay?: number;
  height?: number | string;
  className?: string;
}

export const AnimatedChart: React.FC<AnimatedChartProps> = ({
  children,
  delay = 0.05,
  height,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.15 });
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.985 }}
      animate={
        isInView
          ? { opacity: 1, scale: 1 }
          : { opacity: 0, scale: shouldReduceMotion ? 1 : 0.985 }
      }
      transition={{
        duration: shouldReduceMotion ? 0.01 : MOTION_TOKENS.durations.emphasis,
        delay: shouldReduceMotion ? 0 : delay,
        ease: MOTION_TOKENS.easings.smooth,
      }}
      style={height ? { height } : undefined}
      className={`w-full max-w-full overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedChart;
