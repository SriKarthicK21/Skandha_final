import React, { useState, useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface AnimatedCounterProps {
  value: number | string;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  durationMs = 700,
  prefix: explicitPrefix,
  suffix: explicitSuffix,
  decimals: explicitDecimals,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const shouldReduceMotion = useReducedMotion();

  // Parse string values like "96.4%", "$1,200", "85/93"
  const parseValue = (raw: number | string) => {
    if (typeof raw === 'number') {
      return {
        numeric: raw,
        prefix: explicitPrefix ?? '',
        suffix: explicitSuffix ?? '',
        decimals: explicitDecimals ?? (Number.isInteger(raw) ? 0 : 1),
        isComplex: false,
      };
    }

    const str = String(raw).trim();
    // If it's a compound string like "85/93" or "Stage 1", treat as complex
    if (str.includes('/') || !/\d/.test(str)) {
      return {
        numeric: 0,
        prefix: '',
        suffix: '',
        decimals: 0,
        isComplex: true,
        original: str,
      };
    }

    const match = str.match(/^([^\d.-]*)([-+]?[0-9,]*\.?[0-9]+)(.*)$/);
    if (!match) {
      return {
        numeric: 0,
        prefix: '',
        suffix: '',
        decimals: 0,
        isComplex: true,
        original: str,
      };
    }

    const [, p, numStr, s] = match;
    const cleanNum = parseFloat(numStr.replace(/,/g, ''));
    const detectedDecimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;

    return {
      numeric: isNaN(cleanNum) ? 0 : cleanNum,
      prefix: explicitPrefix ?? p,
      suffix: explicitSuffix ?? s,
      decimals: explicitDecimals ?? detectedDecimals,
      isComplex: false,
    };
  };

  const parsed = parseValue(value);
  const [displayValue, setDisplayValue] = useState<string>(() => {
    if (parsed.isComplex || shouldReduceMotion) return String(value);
    return `${parsed.prefix}0${parsed.suffix}`;
  });

  useEffect(() => {
    if (parsed.isComplex || shouldReduceMotion || !isInView) {
      setDisplayValue(String(value));
      return;
    }

    const start = performance.now();
    let animationFrameId: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / durationMs, 1);

      // Ease out cubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = parsed.numeric * ease;

      const formatted =
        parsed.decimals > 0
          ? current.toFixed(parsed.decimals)
          : Math.round(current).toLocaleString();

      setDisplayValue(`${parsed.prefix}${formatted}${parsed.suffix}`);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(tick);
      } else {
        const finalFormatted =
          parsed.decimals > 0
            ? parsed.numeric.toFixed(parsed.decimals)
            : Math.round(parsed.numeric).toLocaleString();
        setDisplayValue(`${parsed.prefix}${finalFormatted}${parsed.suffix}`);
      }
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [value, isInView, shouldReduceMotion, durationMs, parsed.numeric, parsed.prefix, parsed.suffix, parsed.decimals, parsed.isComplex]);

  return (
    <span ref={ref} className={`font-mono tabular-nums ${className}`}>
      {displayValue}
    </span>
  );
};

export default AnimatedCounter;
