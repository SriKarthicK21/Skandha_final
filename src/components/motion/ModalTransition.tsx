import React, { useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { MOTION_TOKENS } from '../../styles/motionTokens';

export interface ModalTransitionProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const ModalTransition: React.FC<ModalTransitionProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  maxWidth = 'max-w-2xl',
  children,
  footer,
  className = '',
}) => {
  const { theme } = useGRC();
  const isLight = theme === 'light';
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop with subtle blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0.01 : MOTION_TOKENS.durations.fast,
            }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Centered Dialog */}
          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 4 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : MOTION_TOKENS.springs.modal
            }
            className={`w-full ${maxWidth} rounded-2xl border shadow-2xl relative z-10 flex flex-col max-h-[90vh] overflow-hidden ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#101A30] border-slate-700/80 text-slate-100'
            } ${className}`}
          >
            {/* Header */}
            {(title || subtitle) && (
              <div
                className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 shrink-0 ${
                  isLight ? 'border-slate-100' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  {Icon && (
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isLight
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-blue-950/80 text-blue-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    {typeof title === 'string' ? (
                      <h2 className="text-base font-bold tracking-tight truncate">
                        {title}
                      </h2>
                    ) : (
                      title
                    )}
                    {subtitle && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div
                className={`p-4 border-t shrink-0 flex items-center justify-end gap-2.5 ${
                  isLight
                    ? 'bg-slate-50 border-slate-100'
                    : 'bg-slate-900/60 border-slate-800'
                }`}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ModalTransition;
