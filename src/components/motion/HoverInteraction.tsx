import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

interface HoverInteractionProps {
  children: React.ReactNode;
  className?: string;
  lift?: number; // Pixels to lift on hover, default 1.5
  scale?: number; // Scale on hover, default 1.01
  tapScale?: number; // Scale on click/tap, default 0.98
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
}

export const HoverInteraction: React.FC<HoverInteractionProps> = ({
  children,
  className = '',
  lift = 1.5,
  scale = 1.01,
  tapScale = 0.98,
  onClick,
  disabled = false,
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (disabled || shouldReduceMotion) {
    return (
      <div className={className} onClick={onClick}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      onClick={onClick}
      whileHover={{
        y: -lift,
        scale,
        transition: {
          duration: MOTION_TOKENS.durations.fast,
          ease: MOTION_TOKENS.easings.smooth,
        },
      }}
      whileTap={{
        scale: tapScale,
        y: 0,
        transition: MOTION_TOKENS.springs.tactile,
      }}
    >
      {children}
    </motion.div>
  );
};

export default HoverInteraction;
