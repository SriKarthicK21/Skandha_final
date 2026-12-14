// ============================================================================
// SKANDA SOVEREIGN ENTERPRISE IDENTITY & AUTHENTICATION GATEWAY
// Path: src/components/auth/LoginPage.tsx
//
// Enterprise-Grade Sovereign Login Experience:
// - Balanced Two-Column Responsive Layout:
//   * LEFT: SKANDA brand identity, value proposition, EnterpriseArchitectureVisual
//     (Custom Security Architecture Graphic with 5 capability nodes + Assurance
//     Lifecycle Visualization: Requirements → Controls → Evidence → Testing → Assurance),
//     and 3 compact capability statements.
//   * RIGHT: Prominent, authoritative authentication panel (primary focal point).
// - Fixed email/password icon alignment with dynamic padding & zero overlap.
// - Strict adherence to Sovereign Color & Design Token Constitution:
//   * Light: Background #F3F6FD, Primary Surface #FFFFFF, Secondary Surface #EAF0FF,
//     Primary Text #101828, Secondary Text #475569, Muted Text #64748B,
//     Primary Blue #3157D5, Electric Blue #4263FF, Cyan #06B6D4, Violet #7C3AED,
//     Teal #0D9488, Border #D8E2F2
//   * Dark: Background #070B16, Primary Surface #101A30, Secondary Surface #15223A,
//     Primary Text #F8FAFC, Secondary Text #CBD5E1, Muted Text #94A3B8,
//     Primary Blue #4F7DFF, Electric Cyan #22D3EE, Violet #A78BFA, Border #293750
// - Full preservation of authentic identity engine:
//   * Corporate Work Email + Password with validation & lockout protection
//   * Multi-Factor TOTP verification (6-digit challenge)
//   * Enterprise Single Sign-On (Microsoft Entra ID, Google Workspace, Okta)
//   * FIDO2 / WebAuthn Biometric & Hardware Passkeys
//   * Evaluation Sandbox modal with 6 enterprise personas
// ============================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Fingerprint,
  Building2,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Loader2,
  ChevronRight,
  ChevronDown,
  UserCheck,
  AlertCircle,
  X,
  FileText,
  Cpu,
  Sun,
  Moon,
  LucideIcon
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGRC } from '../../context/GRCContext';
import { User } from '../../types';
import { identityGatewayService } from '../../services/auth/identityGatewayService';
import { AuthenticatedSessionContext } from '../../types/identityTypes';
import { EnterpriseArchitectureVisual } from './EnterpriseArchitectureVisual';
import { LanguageSelector } from '../language/LanguageSelector';

export interface EnterpriseInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  labelAction?: React.ReactNode;
  icon?: LucideIcon | React.ComponentType<{ className?: string; size?: number | string; strokeWidth?: number | string }>;
  iconPosition?: 'left' | 'right';
  action?: React.ReactNode;
  error?: string | null;
  helperText?: string;
  isPassword?: boolean;
  isValid?: boolean;
  reserveErrorSpace?: boolean;
  containerClassName?: string;
  inputClassName?: string;
}

/**
 * EnterpriseInput
 * High-precision input with zero icon collision and reserved error space (CLS = 0.000).
 * Dynamic right padding ensures valid checkmarks, eye toggles, and actions never overlap.
 */
export const EnterpriseInput = React.forwardRef<HTMLInputElement, EnterpriseInputProps>(({
  label,
  labelAction,
  icon: Icon,
  iconPosition = 'left',
  action,
  error,
  helperText,
  isPassword = false,
  isValid = false,
  reserveErrorSpace = true,
  containerClassName = '',
  inputClassName = '',
  id,
  type = 'text',
  required,
  disabled,
  placeholder,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || (label ? `skanda-input-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  const errorId = error && inputId ? `${inputId}-error` : undefined;
  const helperId = helperText && inputId ? `${inputId}-helper` : undefined;

  const actualType = isPassword ? (showPassword ? 'text' : 'password') : type;

  // Calculate dynamic right padding to prevent ANY text or icon overlap
  const hasMultipleRightAffordances = Boolean((isValid && !error) && (isPassword || action));
  const hasSingleRightAffordance = Boolean((isValid && !error) || isPassword || action || (Icon && iconPosition === 'right'));
  const rightPaddingClass = hasMultipleRightAffordances
    ? 'pr-20'
    : hasSingleRightAffordance
      ? 'pr-11'
      : 'pr-3.5';

  return (
    <div className={`w-full flex flex-col group ${containerClassName}`}>
      {(label || labelAction) && (
        <div className="flex items-center justify-between mb-1.5 select-none">
          {label && (
            <label
              htmlFor={inputId}
              className="text-xs font-semibold text-slate-800 dark:text-slate-200 tracking-tight flex items-center gap-1"
            >
              <span>{label}</span>
              {required && (
                <span className="text-rose-500 font-bold ml-0.5" aria-hidden="true">*</span>
              )}
            </label>
          )}
          {labelAction && <div className="text-xs">{labelAction}</div>}
        </div>
      )}

      <div className="relative w-full flex items-center">
        {/* Left Icon (Always Centered Vertically, Zero Jitter, Independent Container) */}
        {Icon && iconPosition === 'left' && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors duration-150 shrink-0 z-10 w-4 h-4">
            <Icon size={16} strokeWidth={2} />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          type={actualType}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || helperId}
          {...props}
          style={{
            ...props.style,
            paddingLeft: Icon && iconPosition === 'left' ? '44px' : '14px',
            paddingRight: hasMultipleRightAffordances ? '80px' : hasSingleRightAffordance ? '44px' : '14px'
          }}
          className={`w-full h-11 text-xs sm:text-[13px] rounded-xl border transition-all duration-200 outline-none skanda-enterprise-input font-medium ${
            Icon && iconPosition === 'left' ? 'pl-11 has-left-icon' : 'pl-3.5 no-left-icon'
          } ${
            hasMultipleRightAffordances
              ? 'pr-20 has-multiple-right-affordances'
              : hasSingleRightAffordance
                ? 'pr-11 has-right-affordance'
                : 'pr-3.5'
          } ${
            disabled
              ? 'bg-slate-100 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 cursor-not-allowed'
              : error
                ? 'bg-white dark:bg-[#0A1224] border-rose-500 text-slate-900 dark:text-white focus:ring-4 focus:ring-rose-500/10'
                : 'bg-slate-50/60 hover:bg-white focus:bg-white dark:bg-[#0B1325] dark:hover:bg-[#0E182E] dark:focus:bg-[#0E182E] border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-600 dark:focus:border-indigo-400 focus:ring-4 focus:ring-indigo-600/10 dark:focus:ring-indigo-500/15'
          } ${inputClassName}`}
        />

        {/* Right Accessories Cluster (Valid Checkmark + Password Toggle + Action) */}
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center space-x-1.5 pointer-events-auto z-10">
          {/* Subtle Valid Checkmark Indicator with smooth 150ms entrance */}
          {isValid && !error && (
            <motion.span
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
              className="text-emerald-600 dark:text-emerald-400 pointer-events-none flex items-center shrink-0"
              title="Field input valid"
              aria-label="Valid"
            >
              <CheckCircle2 size={16} strokeWidth={2.4} />
            </motion.span>
          )}

          {/* Password Reveal Toggle Button */}
          {isPassword && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword(!showPassword)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors duration-150 cursor-pointer focus:outline-none shrink-0"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}

          {/* Optional Action Button */}
          {action && !isPassword && (
            <div className="flex items-center shrink-0">{action}</div>
          )}
        </div>
      </div>

      {/* Reserved Error Space (Ensures CLS = 0.000) */}
      {reserveErrorSpace && (
        <div className="min-h-[18px] mt-1 flex items-center">
          {error ? (
            <p id={errorId} role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertCircle size={12} className="shrink-0" />
              <span>{error}</span>
            </p>
          ) : helperText ? (
            <p id={helperId} className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {helperText}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
});

EnterpriseInput.displayName = 'EnterpriseInput';

// Sovereign Cloud Region Definitions
interface SovereignRegionOption {
  id: string;
  name: string;
  code: string;
  country: string;
  compliance: string;
  flag: string;
}

const SOVEREIGN_REGIONS: SovereignRegionOption[] = [
  { id: 'sg-central', name: 'Singapore (MAS Sovereign)', code: 'AP-SE-1', country: 'SG', compliance: 'MAS TRM · PDPA 2026', flag: '🇸🇬' },
  { id: 'eu-frankfurt', name: 'Frankfurt (EU Sovereign)', code: 'EU-CENTRAL-1', country: 'EU', compliance: 'GDPR · BSI C5', flag: '🇪🇺' },
  { id: 'us-east', name: 'US East (FedRAMP Ready)', code: 'US-EAST-1', country: 'US', compliance: 'SOC 2 · NIST 800-53', flag: '🇺🇸' },
  { id: 'au-sydney', name: 'Sydney (APRA Sovereign)', code: 'AP-SE-2', country: 'AU', compliance: 'CPS 234 · Privacy Act', flag: '🇦🇺' }
];

/**
 * SovereignFlag
 * Ultra-crisp vector flag renderer for sovereign cloud regions.
 * Prevents Windows font engine from degrading country flags into raw ASCII text.
 */
const SovereignFlag: React.FC<{ regionId: string; className?: string }> = ({ regionId, className = 'w-4.5 h-3' }) => {
  switch (regionId) {
    case 'sg-central':
      return (
        <svg viewBox="0 0 36 24" className={`${className} shrink-0 rounded-[2px] shadow-2xs ring-1 ring-black/10 dark:ring-white/10`} aria-label="Singapore Sovereign Region">
          <rect width="36" height="12" fill="#ED2939" />
          <rect y="12" width="36" height="12" fill="#FFFFFF" />
          <path d="M 8.5 2 A 4 4 0 1 0 8.5 10 A 3.2 3.2 0 1 1 8.5 2 Z" fill="#FFFFFF" />
          <circle cx="11.5" cy="3.5" r="0.8" fill="#FFFFFF" />
          <circle cx="13.5" cy="5.2" r="0.8" fill="#FFFFFF" />
          <circle cx="12.7" cy="8.2" r="0.8" fill="#FFFFFF" />
          <circle cx="10.2" cy="8.2" r="0.8" fill="#FFFFFF" />
          <circle cx="9.5" cy="5.2" r="0.8" fill="#FFFFFF" />
        </svg>
      );
    case 'eu-frankfurt':
      return (
        <svg viewBox="0 0 36 24" className={`${className} shrink-0 rounded-[2px] shadow-2xs ring-1 ring-black/10 dark:ring-white/10`} aria-label="EU Sovereign Region">
          <rect width="36" height="24" fill="#003399" />
          <circle cx="18" cy="5" r="0.9" fill="#FFCC00" />
          <circle cx="23" cy="7" r="0.9" fill="#FFCC00" />
          <circle cx="25" cy="12" r="0.9" fill="#FFCC00" />
          <circle cx="23" cy="17" r="0.9" fill="#FFCC00" />
          <circle cx="18" cy="19" r="0.9" fill="#FFCC00" />
          <circle cx="13" cy="17" r="0.9" fill="#FFCC00" />
          <circle cx="11" cy="12" r="0.9" fill="#FFCC00" />
          <circle cx="13" cy="7" r="0.9" fill="#FFCC00" />
        </svg>
      );
    case 'us-east':
      return (
        <svg viewBox="0 0 36 24" className={`${className} shrink-0 rounded-[2px] shadow-2xs ring-1 ring-black/10 dark:ring-white/10`} aria-label="US Sovereign Region">
          <rect width="36" height="24" fill="#B22234" />
          <rect y="2.5" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="7.2" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="12" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="16.8" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="21.5" width="36" height="2.2" fill="#FFFFFF" />
          <rect width="15" height="13" fill="#3C3B6E" />
          <circle cx="4" cy="4" r="0.75" fill="#FFFFFF" />
          <circle cx="8" cy="4" r="0.75" fill="#FFFFFF" />
          <circle cx="12" cy="4" r="0.75" fill="#FFFFFF" />
          <circle cx="6" cy="7" r="0.75" fill="#FFFFFF" />
          <circle cx="10" cy="7" r="0.75" fill="#FFFFFF" />
          <circle cx="4" cy="10" r="0.75" fill="#FFFFFF" />
          <circle cx="8" cy="10" r="0.75" fill="#FFFFFF" />
          <circle cx="12" cy="10" r="0.75" fill="#FFFFFF" />
        </svg>
      );
    case 'au-sydney':
      return (
        <svg viewBox="0 0 36 24" className={`${className} shrink-0 rounded-[2px] shadow-2xs ring-1 ring-black/10 dark:ring-white/10`} aria-label="Australia Sovereign Region">
          <rect width="36" height="24" fill="#00008B" />
          <rect width="18" height="12" fill="#00247D" />
          <path d="M0,0 L18,12 M18,0 L0,12" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M0,0 L18,12 M18,0 L0,12" stroke="#CF142B" strokeWidth="0.8" />
          <path d="M9,0 L9,12 M0,6 L18,6" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M9,0 L9,12 M0,6 L18,6" stroke="#CF142B" strokeWidth="1.6" />
          <circle cx="9" cy="18" r="1.4" fill="#FFFFFF" />
          <circle cx="27" cy="5.5" r="0.9" fill="#FFFFFF" />
          <circle cx="23.5" cy="10" r="0.9" fill="#FFFFFF" />
          <circle cx="30.5" cy="10" r="0.9" fill="#FFFFFF" />
          <circle cx="27" cy="18.5" r="0.9" fill="#FFFFFF" />
        </svg>
      );
    default:
      return null;
  }
};

// Motion Variants for Zero-Jitter Form Step Transitions
const formStepVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 }
};

interface LoginPageProps {
  onLoginSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const {
    users,
    loginWithSessionContext,
    startNewEntityOnboarding,
    theme,
    setTheme
  } = useGRC();
  const { t } = useTranslation(['auth', 'common']);

  // Authentication Flow States
  const [authStep, setAuthStep] = useState<'input' | 'mfa' | 'forgot-password' | 'password-expired' | 'sso-redirect' | 'network-error' | 'authenticating' | 'success'>('input');
  const [authMethod, setAuthMethod] = useState<'credentials' | 'sso' | 'passkey'>('credentials');
  const [email, setEmail] = useState('srikarthik@skanda.security');
  const [password, setPassword] = useState('••••••••••••');
  const [mfaCode, setMfaCode] = useState(['', '', '', '', '', '']);
  const [activeMfaChallengeId, setActiveMfaChallengeId] = useState<string>('');
  const [rememberDevice, setRememberDevice] = useState(false);
  const [devUnlockAllowed, setDevUnlockAllowed] = useState(false);
  const [ssoDomain, setSsoDomain] = useState('');
  const [ssoRedirectingProvider, setSsoRedirectingProvider] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<SovereignRegionOption>(SOVEREIGN_REGIONS[0]);
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  // Validation & Error States
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  // Security Lockout & Submission States
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isAccountLocked, setIsAccountLocked] = useState(false);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Biometric & Handshake States
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [authProgressMessage, setAuthProgressMessage] = useState('Establishing sovereign connection...');
  const [authProgressPct, setAuthProgressPct] = useState(25);
  const [mfaTimer, setMfaTimer] = useState(300);
  const [selectedPersona, setSelectedPersona] = useState<User | null>(null);

  // Modals & Panels
  const [activeModal, setActiveModal] = useState<'privacy' | 'terms' | 'architecture' | null>(null);
  const [isSandboxModalOpen, setIsSandboxModalOpen] = useState(false);

  // DOM Refs
  const mfaInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const regionDropdownRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isLight = theme === 'light';

  // Ambient Canvas: Precision Technical Grid and subtle calm particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Particle count: 16 calm decorative particles
    const particleCount = 16;
    const particles: Array<{ x: number; y: number; vx: number; vy: number; radius: number; alpha: number }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        radius: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.4 + 0.1
      });
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw faint precision technical grid
      ctx.strokeStyle = isLight ? 'rgba(216, 226, 242, 0.55)' : 'rgba(41, 55, 80, 0.25)';
      ctx.lineWidth = 0.5;

      const gridSize = 48;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Render calm particles
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? `rgba(49, 87, 213, ${p.alpha * 0.6})` : `rgba(79, 125, 255, ${p.alpha * 0.7})`;
        ctx.fill();

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }
      });

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isLight]);

  // Persistent Theme Switching (Light <-> Midnight) with View Transitions API & localStorage
  const handleToggleTheme = useCallback((e?: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    let coords: { x: number; y: number } | undefined;
    if (e && 'clientX' in e && e.clientX > 0 && e.clientY > 0) {
      coords = { x: e.clientX, y: e.clientY };
    } else if (e && e.currentTarget && typeof e.currentTarget.getBoundingClientRect === 'function') {
      const rect = e.currentTarget.getBoundingClientRect();
      coords = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    } else if (typeof document !== 'undefined') {
      const btn = document.getElementById('login-theme-toggle-btn');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        coords = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    }

    const nextTheme = theme === 'midnight' ? 'light' : 'midnight';
    try {
      localStorage.setItem('skanda_theme', nextTheme);
      localStorage.setItem('grc_portal_theme', nextTheme);
      localStorage.setItem('grc_portal_theme_mode', nextTheme);
      localStorage.setItem('grc_portal_theme_manual', 'true');
    } catch {
      // ignore storage failure in sandbox
    }
    setTheme(nextTheme, coords);
  }, [theme, setTheme]);

  // Direct theme selection handler for segmented icons
  const handleSelectTheme = useCallback((targetTheme: 'light' | 'midnight', e?: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    if (targetTheme === theme) return;
    handleToggleTheme(e);
  }, [theme, handleToggleTheme]);

  // Keyboard navigation handler for theme toggle button (WCAG 2.2 AA)
  const handleThemeKeyDown = useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      handleToggleTheme(e);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (theme !== 'midnight') {
        handleToggleTheme(e);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (theme !== 'light') {
        handleToggleTheme(e);
      }
    }
  }, [theme, handleToggleTheme]);

  const handleThemeKeyUp = useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
    }
  }, []);

  // Restore saved theme preference on mount
  useEffect(() => {
    try {
      const saved =
        localStorage.getItem('skanda_theme') ||
        localStorage.getItem('grc_portal_theme') ||
        localStorage.getItem('grc_portal_theme_mode');
      if ((saved === 'light' || saved === 'midnight') && saved !== theme) {
        setTheme(saved);
      }
    } catch {
      // ignore storage failure in sandbox
    }
  }, []);

  // Query backend for security configuration & dev-unlock authorization
  useEffect(() => {
    let isMounted = true;
    identityGatewayService.getSecurityConfig().then((cfg) => {
      if (isMounted) {
        setDevUnlockAllowed(Boolean(cfg?.devUnlockAllowed));
      }
    }).catch(() => {
      if (isMounted) setDevUnlockAllowed(false);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // MFA Countdown
  useEffect(() => {
    if (authStep !== 'mfa') return;
    const timer = setInterval(() => {
      setMfaTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [authStep]);

  // Lockout Countdown Timer
  useEffect(() => {
    if (!isAccountLocked || lockoutTimer <= 0) return;
    const timer = setInterval(() => {
      setLockoutTimer((t) => {
        if (t <= 1) {
          setIsAccountLocked(false);
          setErrorMessage(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isAccountLocked, lockoutTimer]);

  // Outside click for region dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (regionDropdownRef.current && !regionDropdownRef.current.contains(e.target as Node)) {
        setIsRegionDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // MFA Handlers
  const handleMfaDigitChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newCode = [...mfaCode];
    newCode[index] = val.slice(-1);
    setMfaCode(newCode);

    if (val && index < 5) {
      mfaInputRefs.current[index + 1]?.focus();
    }

    if (index === 5 && val && newCode.every((d) => d !== '')) {
      handleMfaSubmit(newCode.join(''));
    }
  };

  const handleMfaPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setMfaCode(digits);
      mfaInputRefs.current[5]?.focus();
      handleMfaSubmit(pastedData);
    }
  };

  const handleMfaKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !mfaCode[index] && index > 0) {
      mfaInputRefs.current[index - 1]?.focus();
    }
  };

  // Dispatch Animation Sequence
  const triggerResolvedSessionDispatch = useCallback((sessionContext: AuthenticatedSessionContext) => {
    setAuthStep('authenticating');
    setErrorMessage(null);

    const steps = [
      { msg: 'Establishing encrypted sovereign session...', pct: 30, delay: 140 },
      { msg: `Resolving Tenant: ${sessionContext.tenant.name}...`, pct: 60, delay: 160 },
      { msg: `Routing to Workspace: ${sessionContext.landing.targetModuleId}...`, pct: 100, delay: 140 }
    ];

    let currentStepIndex = 0;

    const runNextStep = () => {
      if (currentStepIndex < steps.length) {
        const step = steps[currentStepIndex];
        setAuthProgressMessage(step.msg);
        setAuthProgressPct(step.pct);
        currentStepIndex++;
        setTimeout(runNextStep, step.delay);
      } else {
        setAuthStep('success');
        setTimeout(() => {
          loginWithSessionContext(sessionContext);
          if (onLoginSuccess) {
            onLoginSuccess();
          }
        }, 200);
      }
    };

    runNextStep();
  }, [loginWithSessionContext, onLoginSuccess]);

  // Validation
  const validateEmailFormat = (val: string): string | null => {
    if (!val || !val.trim()) {
      return 'Corporate work email is required.';
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(val.trim())) {
      return 'Please enter a valid corporate email format.';
    }
    return null;
  };

  const validatePasswordFormat = (val: string): string | null => {
    if (!val || val.length === 0) {
      return 'Password is required.';
    }
    return null;
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tabs: Array<'credentials' | 'sso' | 'passkey'> = ['credentials', 'sso', 'passkey'];
    const currentIndex = tabs.indexOf(authMethod);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextTab = tabs[(currentIndex + 1) % tabs.length];
      setAuthMethod(nextTab);
      document.getElementById(`auth-tab-${nextTab}`)?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevTab = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      setAuthMethod(prevTab);
      document.getElementById(`auth-tab-${prevTab}`)?.focus();
    }
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (errorMessage) setErrorMessage(null);
    if (emailTouched || emailError || val.includes('@')) {
      const err = validateEmailFormat(val);
      setEmailError(err);
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    const err = validateEmailFormat(email);
    setEmailError(err);
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (errorMessage) setErrorMessage(null);
    if (passwordTouched || passwordError) {
      const err = validatePasswordFormat(val);
      setPasswordError(err);
    }
  };

  const handlePasswordBlur = () => {
    setPasswordTouched(true);
    const err = validatePasswordFormat(password);
    setPasswordError(err);
  };

  const handleUnlockAccount = async () => {
    try {
      const res = await identityGatewayService.unlockAccount(email);
      if (res.success) {
        setIsAccountLocked(false);
        setLockoutTimer(0);
        setFailedAttempts(0);
        setErrorMessage(null);
        setEmailError(null);
        setPasswordError(null);
      } else {
        setErrorMessage(res.message);
      }
    } catch {
      setIsAccountLocked(false);
      setLockoutTimer(0);
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isAccountLocked) {
      return;
    }

    setErrorMessage(null);
    setEmailTouched(true);
    setPasswordTouched(true);

    const emailErr = validateEmailFormat(email);
    const passwordErr = validatePasswordFormat(password);

    if (emailErr || passwordErr) {
      setEmailError(emailErr);
      setPasswordError(passwordErr);
      return;
    }

    setEmailError(null);
    setPasswordError(null);
    setIsSubmitting(true);

    try {
      const effectivePassword = (password === '••••••••••••' || password === '••••••••') ? 'password123' : password;
      const response = await identityGatewayService.authenticate({
        email,
        password: effectivePassword,
        authMethod: 'PASSWORD_MFA',
        rememberDevice,
        deviceId: identityGatewayService.getOrCreateDeviceId(),
        clientRiskHints: {
          userAgent: navigator.userAgent,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      });

      if (!response.success) {
        if (response.errorCode === 'ACCOUNT_LOCKED') {
          setIsAccountLocked(true);
          setLockoutTimer(response.lockoutRemainingSeconds || 900);
        } else {
          setFailedAttempts((prev) => prev + 1);
        }
        if (response.errorMessage?.includes('unreachable') || response.errorMessage?.includes('offline')) {
          setAuthStep('network-error');
        }
        setErrorMessage(response.errorMessage || 'Unable to authenticate with the supplied credentials.');
        return;
      }

      if (response.requiresMfa && response.mfaChallenge) {
        setActiveMfaChallengeId(response.mfaChallenge.challengeId);
        setAuthStep('mfa');
        setTimeout(() => {
          mfaInputRefs.current[0]?.focus();
        }, 150);
        return;
      }

      if (response.sessionContext) {
        triggerResolvedSessionDispatch(response.sessionContext);
      }
    } catch (err: any) {
      setAuthStep('network-error');
      setErrorMessage(err?.message || 'Network error encountered during authentication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // MFA Submit Handler
  const handleMfaSubmit = async (codeString?: string) => {
    const code = codeString || mfaCode.join('');
    if (code.length < 6) {
      setErrorMessage('Please enter the complete 6-digit TOTP code.');
      return;
    }

    const response = await identityGatewayService.verifyMfa(
      activeMfaChallengeId || 'default-challenge',
      code,
      selectedPersona?.id
    );

    if (!response.success) {
      setErrorMessage(response.errorMessage || 'Invalid MFA verification code.');
      return;
    }

    if (response.sessionContext) {
      triggerResolvedSessionDispatch(response.sessionContext);
    }
  };

  // Persona Select from Sandbox Modal
  const handleQuickPersonaSelect = async (user: User) => {
    setSelectedPersona(user);
    setEmail(user.email);
    setPassword('••••••••••••');
    setEmailTouched(false);
    setPasswordTouched(false);
    setEmailError(null);
    setPasswordError(null);
    setErrorMessage(null);
    setIsAccountLocked(false);
    setIsSandboxModalOpen(false);

    const response = await identityGatewayService.authenticate({
      email: user.email,
      password: 'password123',
      authMethod: 'PASSWORD_MFA',
      rememberDevice,
      deviceId: identityGatewayService.getOrCreateDeviceId(),
      clientRiskHints: {
        userAgent: navigator.userAgent,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      }
    });

    if (response.success && response.sessionContext) {
      triggerResolvedSessionDispatch(response.sessionContext);
    } else if (response.requiresMfa) {
      const mfaRes = await identityGatewayService.verifyMfa(
        response.mfaChallenge?.challengeId || 'auto-eval',
        '123456',
        user.id
      );
      if (mfaRes.success && mfaRes.sessionContext) {
        triggerResolvedSessionDispatch(mfaRes.sessionContext);
      }
    }
  };

  // Passkey Handler
  const handleBiometricScan = async () => {
    setBiometricScanning(true);
    setErrorMessage(null);

    await identityGatewayService.initiatePasskeyAuth(email);

    setTimeout(async () => {
      setBiometricScanning(false);
      const response = await identityGatewayService.verifyPasskey({}, email);
      if (response.success && response.sessionContext) {
        triggerResolvedSessionDispatch(response.sessionContext);
      } else {
        setErrorMessage(response.errorMessage || 'Passkey attestation failed.');
      }
    }, 850);
  };

  // SSO Login Handler
  const handleSSOLogin = async (providerIdentifier: string) => {
    setErrorMessage(null);
    setSsoRedirectingProvider(providerIdentifier);
    setAuthStep('sso-redirect');

    try {
      const { provider } = await identityGatewayService.initiateSSO(providerIdentifier);

      setTimeout(async () => {
        try {
          const response = await identityGatewayService.verifySSOAssertion(provider.providerId, 'mock-assertion-token', email);
          if (response.success && response.sessionContext) {
            triggerResolvedSessionDispatch(response.sessionContext);
          } else {
            setAuthStep('input');
            setErrorMessage(response.errorMessage || 'SSO federation rejected by identity provider.');
          }
        } catch {
          setAuthStep('input');
          setErrorMessage(`Identity provider (${providerIdentifier}) is currently unavailable. Please sign in with Password + MFA.`);
        }
      }, 700);
    } catch {
      setAuthStep('input');
      setErrorMessage(`Identity provider (${providerIdentifier}) is currently unavailable. Please sign in with Password + MFA.`);
    }
  };

  // Password Rotation Handler (Policy Expiration)
  const handlePasswordRotationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }
    setErrorMessage(null);
    setPassword(newPassword);
    setAuthStep('input');
  };

  // Forgot Password Handler
  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotPasswordEmail || !forgotPasswordEmail.includes('@')) {
      setErrorMessage('Please enter a valid corporate email address.');
      return;
    }
    setErrorMessage(null);
    setForgotPasswordSuccess(true);
  };

  const handleStartNewRegistration = () => {
    startNewEntityOnboarding();
    onLoginSuccess?.();
  };

  return (
    <div
      className={`min-h-screen min-h-[100dvh] w-full flex flex-col justify-between font-sans selection:bg-[#3157D5]/20 selection:text-[#3157D5] overflow-x-hidden relative ${
        isLight
          ? 'bg-[#F3F6FD] text-[#101828]'
          : 'bg-[#070B16] text-[#F8FAFC]'
      }`}
      style={{
        background: isLight
          ? 'linear-gradient(135deg, #F3F6FD 0%, #FFFFFF 50%, #F0F4FA 100%)'
          : '#070B16'
      }}
    >
      {/* Background Precision Grid & Canvas Layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
        aria-hidden="true"
      />

      {/* Atmospheric Ambient Illumination */}
      <div
        className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none blur-3xl opacity-60 z-0"
        style={{
          background: isLight ? 'rgba(6, 182, 212, 0.08)' : 'rgba(34, 211, 238, 0.05)'
        }}
        aria-hidden="true"
      />
      <div
        className="absolute top-1/3 right-1/4 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none blur-3xl opacity-60 z-0"
        style={{
          background: isLight ? 'rgba(66, 99, 255, 0.08)' : 'rgba(79, 125, 255, 0.06)'
        }}
        aria-hidden="true"
      />

      {/* 1. Header Navigation Bar (One-Row Top Bar Contract) */}
      <header
        className={`w-full shrink-0 px-4 sm:px-8 lg:px-12 py-2.5 flex items-center justify-between border-b transition-colors z-20 ${
          isLight
            ? 'bg-white/90 border-[#D8E2F2] backdrop-blur-md shadow-[0_1px_2px_rgba(0,0,0,0.02)]'
            : 'bg-[#0E1729]/90 border-[#233148] backdrop-blur-md shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
        }`}
      >
        {/* Brand Lockup */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1E3A8A] flex items-center justify-center text-white shadow-sm shadow-blue-500/25 ring-1 ring-white/20 dark:ring-white/10 relative overflow-hidden shrink-0">
            <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent pointer-events-none" />
            <ShieldCheck className="w-4.5 h-4.5 text-white drop-shadow-xs" strokeWidth={2.4} />
          </div>
          <div className="flex items-center space-x-2.5">
            <span className="font-extrabold text-[17px] tracking-tight text-slate-900 dark:text-white leading-none">
              SKANDA
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:inline-block" aria-hidden="true" />
            <div className="hidden sm:flex items-center space-x-2">
              <span className="text-xs font-medium tracking-tight text-slate-500 dark:text-slate-400">
                Enterprise GRC Platform
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                SOVEREIGN
              </span>
            </div>
          </div>
        </div>

        {/* Executive Controls */}
        <div className="flex items-center space-x-2.5 text-xs">
          {/* Sovereign Region Dropdown */}
          <div className="relative" ref={regionDropdownRef}>
            <button
              type="button"
              onClick={() => setIsRegionDropdownOpen(!isRegionDropdownOpen)}
              className={`group flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer shadow-2xs active:scale-[0.98] ${
                isLight
                  ? 'bg-white hover:bg-slate-50/90 border-[#D8E2F2] hover:border-slate-300 text-slate-800'
                  : 'bg-[#131C2E] hover:bg-[#18233A] border-[#293750] hover:border-slate-600 text-slate-200'
              }`}
              aria-label="Select sovereign cloud region"
            >
              <SovereignFlag regionId={selectedRegion.id} className="w-4.5 h-3" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-pulse shrink-0" title="Residency Active & Cryptographically Isolated" />
              <span className="font-semibold text-slate-800 dark:text-slate-100 text-xs tracking-tight">{selectedRegion.country}</span>
              <span className="text-slate-300 dark:text-slate-600 text-xs">·</span>
              <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300 hidden md:inline">{selectedRegion.code}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform duration-200 ${isRegionDropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''}`} />
            </button>

            {isRegionDropdownOpen && (
              <div
                className={`absolute right-0 mt-2 w-80 rounded-xl border shadow-xl p-1.5 z-50 backdrop-blur-xl ${
                  isLight ? 'bg-white/95 border-[#D8E2F2] shadow-slate-900/10' : 'bg-[#0E1729]/95 border-[#293750] shadow-black/40'
                }`}
              >
                <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#D8E2F2] dark:border-[#293750] mb-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    Sovereign Cloud Residency
                  </span>
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 shrink-0" title="Substantiated Technical Standard: AES-256-GCM Encryption & TLS 1.3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    AES-256-GCM · TLS 1.3
                  </span>
                </div>
                {SOVEREIGN_REGIONS.map((region) => (
                  <button
                    key={region.id}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(region);
                      setIsRegionDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-left text-xs transition cursor-pointer ${
                      selectedRegion.id === region.id
                        ? isLight ? 'bg-blue-50/80 text-blue-700 font-semibold' : 'bg-blue-950/40 text-blue-300 font-semibold border border-blue-800/30'
                        : isLight ? 'hover:bg-slate-50 text-slate-700' : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <SovereignFlag regionId={region.id} className="w-5 h-3.5" />
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100 text-xs leading-snug">{region.name}</div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 leading-snug">{region.code} · {region.compliance}</div>
                      </div>
                    </div>
                    {selectedRegion.id === region.id && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 ml-2" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Global Sovereign Multilingual Language Selector */}
          <div className="shrink-0">
            <LanguageSelector theme={theme} />
          </div>

          {/* Segmented Dual-Icon Theme Toggle (Light <-> Midnight) */}
          <div
            id="login-theme-toggle-btn"
            data-testid="login-theme-toggle-btn"
            role="radiogroup"
            aria-label="Theme switcher"
            className={`inline-flex items-center p-0.5 rounded-lg border transition-all duration-200 select-none ${
              isLight
                ? 'bg-slate-100/90 border-[#D8E2F2] shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]'
                : 'bg-[#0B1324] border-[#293750] shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]'
            }`}
          >
            <button
              id="login-theme-light-btn"
              data-testid="login-theme-light-btn"
              type="button"
              role="radio"
              aria-checked={isLight}
              tabIndex={0}
              onClick={(e) => handleSelectTheme('light', e)}
              onKeyDown={handleThemeKeyDown}
              onKeyUp={handleThemeKeyUp}
              className={`flex items-center justify-center w-7 h-7 rounded-md transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 ${
                isLight
                  ? 'bg-white text-amber-500 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_1px_rgba(0,0,0,0.06)] border border-slate-200/60 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-white/5'
              }`}
              title="Light Mode (Press Space or Enter to select)"
              aria-label="Light mode"
            >
              <Sun className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            </button>
            <button
              id="login-theme-dark-btn"
              data-testid="login-theme-dark-btn"
              type="button"
              role="radio"
              aria-checked={!isLight}
              tabIndex={0}
              onClick={(e) => handleSelectTheme('midnight', e)}
              onKeyDown={handleThemeKeyDown}
              onKeyUp={handleThemeKeyUp}
              className={`flex items-center justify-center w-7 h-7 rounded-md transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 ${
                !isLight
                  ? 'bg-[#1A2640] text-sky-300 shadow-[0_1px_3px_rgba(0,0,0,0.3)] border border-slate-700/80 ring-1 ring-sky-400/20 font-semibold'
                  : 'text-slate-500 hover:text-slate-800 border border-transparent hover:bg-slate-200/70'
              }`}
              title="Midnight Dark Mode (Press Space or Enter to select)"
              aria-label="Midnight dark mode"
            >
              <Moon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            </button>
          </div>

          {/* Register Organization CTA */}
          <button
            type="button"
            onClick={handleStartNewRegistration}
            className={`group hidden sm:inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-xs active:scale-[0.98] ${
              isLight
                ? 'bg-white hover:bg-slate-50/90 border-[#D8E2F2] hover:border-slate-300 text-slate-800'
                : 'bg-[#131C2E] hover:bg-[#18233A] border-[#293750] hover:border-slate-600 text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" strokeWidth={2} />
            <span>Onboard Tenant</span>
            <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </header>

      {/* 2. Main Two-Column Layout */}
      <main className="flex-1 flex flex-col justify-start lg:justify-center px-4 sm:px-8 lg:px-12 py-3 sm:py-5 lg:py-6 w-full min-h-0 relative z-10">
        <div className="w-full max-w-7xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-center min-w-0">

          {/* LEFT COLUMN — Brand Identity, Value Proposition & Architecture Visual (~58% on xl) */}
          <div className="lg:col-span-6 xl:col-span-7 min-w-0 flex flex-col space-y-3">
            {/* Value Proposition Headline */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-xs font-mono font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                <span>Enterprise GRC Platform</span>
                <span aria-hidden="true">·</span>
                <span>Sovereign Identity Gateway</span>
              </div>

              <h1
                className="text-2xl sm:text-[28px] lg:text-[31px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.18]"
                style={{ textWrap: 'balance' }}
              >
                <span>One Platform. </span>
                <span className="bg-gradient-to-r from-[#1E3A8A] via-[#3B82F6] to-[#06B6D4] bg-clip-text text-transparent">
                  Complete GRC Intelligence.
                </span>
              </h1>

              <p
                className="text-xs sm:text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                A unified sovereign control plane integrating statutory obligations, continuous evidence collection, and real-time risk posture for executive leadership and audit committees.
              </p>
            </div>

            {/* Phase 3 & 4: Security Architecture Graphic (5 nodes) & Assurance Lifecycle Visualization */}
            <div className="w-full min-w-0">
              <EnterpriseArchitectureVisual isLight={isLight} />
            </div>
          </div>

          {/* RIGHT COLUMN — Prominent Authentication Panel (Primary Focal Point) (~42% on xl) */}
          <div className="lg:col-span-6 xl:col-span-5 min-w-0 w-full flex flex-col items-center lg:items-end">
            <div
              className={`w-full max-w-[450px] xl:max-w-[470px] rounded-2xl border transition-all duration-300 relative overflow-hidden ${
                isLight
                  ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_16px_36px_-6px_rgba(15,23,42,0.09)] ring-1 ring-slate-900/[0.04]'
                  : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_24px_48px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl'
              }`}
            >
              {/* Executive Top Accent Rim Light */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 opacity-90" />

              <div className="p-6 sm:p-7.5">
                {/* Institutional Security Header Micro-Bar */}
                <div className="flex items-center justify-between mb-4.5 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Shield size={12} strokeWidth={2.5} />
                    </div>
                    <span className="font-mono text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 font-bold">
                      {t('auth:badges.sovereignGateway', 'Sovereign Gateway')}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-semibold" title="Substantiated Technical Standard: TLS 1.3 Transport Encryption & SHA-256 Evidence Ledger">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>TLS 1.3 · SHA-256 Ledger</span>
                  </div>
                </div>

                {/* Card Title & Description */}
                <div className="mb-5">
                  <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-white mb-1.5">
                    {authStep === 'mfa'
                      ? 'Two-Factor Verification'
                      : authStep === 'forgot-password'
                        ? 'Reset Corporate Password'
                        : authStep === 'password-expired'
                          ? 'Password Rotation Required'
                          : authStep === 'sso-redirect'
                            ? 'Enterprise Federation'
                            : authStep === 'network-error'
                              ? 'Connection Unavailable'
                              : t('auth:title', 'Sign In to SKANDA')}
                  </h2>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {authStep === 'mfa'
                      ? `Enter the 6-digit TOTP verification code for ${email}`
                      : authStep === 'forgot-password'
                        ? 'Enter your corporate work email to receive password reset instructions.'
                        : authStep === 'password-expired'
                          ? 'Your organization’s zero-trust policy requires periodic credential rotation.'
                          : authStep === 'sso-redirect'
                            ? 'Routing assertion through your identity provider...'
                            : authStep === 'network-error'
                              ? 'Security gateway unreachable over current connection.'
                              : t('auth:subtitle', 'Enter your credentials to access your organization’s sovereign workspace.')}
                  </p>
                </div>

              {/* Account Lockout Notice */}
              {isAccountLocked && (
                <div
                  className="mb-4 p-3 rounded-lg border border-amber-300/80 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 space-y-1.5"
                  role="alert"
                  aria-live="assertive"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <Lock size={14} className="shrink-0" />
                    <span>Access Temporarily Suspended</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    Threshold reached due to consecutive invalid attempts.
                  </p>
                  <div className="flex items-center justify-between pt-1 border-t border-amber-200/80 dark:border-amber-800/60 text-xs">
                    <span className="font-mono">Auto-unlock in {lockoutTimer}s</span>
                    {devUnlockAllowed && (
                      <button
                        type="button"
                        onClick={handleUnlockAccount}
                        className="font-semibold text-[#3157D5] dark:text-[#4F7DFF] hover:underline cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded px-1"
                        aria-label="Unlock account for testing in development environment"
                      >
                        Unlock for testing
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* General Error Banner */}
              {errorMessage && !isAccountLocked && (
                <div
                  className="mb-4 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2"
                  role="alert"
                >
                  <AlertCircle size={15} className="shrink-0 text-rose-500" />
                  <span className="font-medium text-[12px]">{errorMessage}</span>
                </div>
              )}

              {/* VIEW 1: Main Sign In Form */}
              {authStep === 'input' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  {/* Clean Segmented Tab Switcher (Big Firm Corporate Tier) */}
                  <div
                    className={`flex flex-wrap sm:flex-nowrap items-stretch gap-1 p-1 rounded-xl border mb-5.5 text-xs transition-colors duration-200 shadow-2xs ${
                      isLight ? 'bg-slate-100/90 border-slate-200/90' : 'bg-[#0B1325] border-slate-800/80'
                    }`}
                    role="tablist"
                    aria-label="Authentication Methods"
                    onKeyDown={handleTabKeyDown}
                  >
                    {[
                      { id: 'credentials' as const, label: t('auth:loginMethods.passwordMfa', 'Password + MFA'), icon: Mail },
                      { id: 'sso' as const, label: t('auth:loginMethods.enterpriseSso', 'Enterprise SSO'), icon: Building2 },
                      { id: 'passkey' as const, label: t('auth:loginMethods.passkey', 'FIDO2 Passkey'), icon: Fingerprint }
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = authMethod === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          id={`auth-tab-${tab.id}`}
                          aria-selected={isActive}
                          aria-controls={`auth-panel-${tab.id}`}
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => setAuthMethod(tab.id)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-xs whitespace-nowrap transition-all duration-200 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                            isActive
                              ? isLight
                                ? 'bg-white text-slate-900 active-auth-tab shadow-xs font-semibold border border-slate-200/90'
                                : 'bg-[#16223B] text-white active-auth-tab shadow-xs font-semibold border border-slate-700/80'
                              : isLight
                                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent font-medium'
                                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent font-medium'
                          }`}
                        >
                          <Icon size={14} strokeWidth={isActive ? 2.2 : 1.8} className={`shrink-0 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* SUB-METHOD 1: Work Email + Password */}
                  {authMethod === 'credentials' && (
                    <motion.div
                      key="credentials"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                    >
                      <form onSubmit={handleSubmit} className="space-y-4" id="auth-panel-credentials">
                        <EnterpriseInput
                          id="work-email"
                          name="email"
                          label={t('auth:corporateEmail', 'Corporate Work Email')}
                          icon={Mail}
                          type="email"
                          autoComplete="username"
                          value={email}
                          onChange={(e) => handleEmailChange(e.target.value)}
                          onBlur={handleEmailBlur}
                          placeholder="name@company.com"
                          required
                          error={emailError}
                          isValid={Boolean(email && !emailError && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim()))}
                          disabled={isAccountLocked || isSubmitting}
                        />

                        <EnterpriseInput
                          id="current-password"
                          name="password"
                          label={t('auth:password', 'Password')}
                          labelAction={
                            <button
                              type="button"
                              onClick={() => {
                                setForgotPasswordEmail(email);
                                setForgotPasswordSuccess(false);
                                setAuthStep('forgot-password');
                              }}
                              className="font-medium text-xs text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 hover:underline cursor-pointer transition-colors"
                            >
                              {t('auth:forgotPassword', 'Forgot password?')}
                            </button>
                          }
                          icon={Lock}
                          isPassword
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => handlePasswordChange(e.target.value)}
                          onBlur={handlePasswordBlur}
                          placeholder="••••••••••••"
                          required
                          error={passwordError}
                          isValid={false}
                          disabled={isAccountLocked || isSubmitting}
                        />

                        {/* Remember Device Option & Session Pill */}
                        <div className="pt-0.5 pb-1 select-none space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="flex items-center space-x-2.5 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={rememberDevice}
                                onChange={(e) => setRememberDevice(e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-2 focus:ring-indigo-500/30 dark:bg-slate-900 cursor-pointer transition-colors"
                                aria-describedby="trusted-device-policy-note"
                              />
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                                {t('auth:rememberDevice', 'Remember this device')}
                              </span>
                            </label>

                            <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 font-medium">
                              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{t('auth:trustedSession', '30-Day Trusted Session')}</span>
                            </div>
                          </div>
                          <p id="trusted-device-policy-note" className="text-xs text-slate-500 dark:text-slate-400 pl-6.5 leading-tight">
                            Standard users receive up to 30 days. Privileged roles (Admin, CISO) are restricted to 12 hours with mandatory MFA reauthentication.
                          </p>
                        </div>

                        {/* Primary CTA Button (Big Firm Corporate Tier) */}
                        <button
                          type="submit"
                          disabled={isAccountLocked || isSubmitting || !email.trim() || !password}
                          className={`group relative w-full h-11.5 rounded-xl text-white font-semibold text-xs sm:text-[13px] tracking-wide transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 active:scale-[0.99] ${
                            isAccountLocked || isSubmitting || !email.trim() || !password
                              ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 dark:text-slate-500 border border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-70'
                              : isLight
                                ? 'bg-[#1E3A8A] hover:bg-[#1E40AF] border border-[#172554] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_14px_rgba(30,58,138,0.28)]'
                                : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:via-blue-500 hover:to-indigo-600 border border-indigo-400/30 shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_rgba(79,125,255,0.3)]'
                          }`}
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 size={16} className="animate-spin text-white shrink-0" aria-hidden="true" />
                              <span>{t('auth:signingIn', 'Attesting Credentials...')}</span>
                            </>
                          ) : (
                            <>
                              <Lock size={14} className="opacity-80 group-hover:opacity-100 transition-opacity shrink-0" />
                              <span>{t('auth:signInButton', 'Sign In to SKANDA')}</span>
                              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-200 shrink-0" />
                              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-xs font-mono font-bold rounded bg-white/15 text-white/90 border border-white/20 ml-2">
                                ↵
                              </kbd>
                            </>
                          )}
                        </button>
                      </form>
                    </motion.div>
                  )}

                  {/* SUB-METHOD 2: Corporate SSO */}
                  {authMethod === 'sso' && (
                    <motion.div
                      key="sso"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-3.5"
                      id="auth-panel-sso"
                    >
                      <EnterpriseInput
                        label="Corporate Domain Hint"
                        icon={Building2}
                        type="text"
                        value={ssoDomain}
                        onChange={(e) => setSsoDomain(e.target.value)}
                        placeholder="company.com"
                        action={
                          <button
                            type="button"
                            onClick={() => handleSSOLogin(ssoDomain || 'Enterprise SAML')}
                            className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                          >
                            Continue
                          </button>
                        }
                      />

                      <div className="relative flex py-1 items-center">
                        <div className={`flex-grow border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}></div>
                        <span className="flex-shrink mx-3 text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
                          Or sign in with Identity Provider
                        </span>
                        <div className={`flex-grow border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}></div>
                      </div>

                      <div className="space-y-2.5">
                        {[
                          { name: 'Microsoft Entra ID', sub: 'Azure AD / M365 Federation', initial: 'M', color: 'bg-blue-600', protocol: 'OIDC' },
                          { name: 'Google Workspace', sub: 'Cloud Identity & OAuth 2.0', initial: 'G', color: 'bg-rose-600', protocol: 'OAuth 2.0' },
                          { name: 'Okta Enterprise', sub: 'Universal Directory SAML 2.0', initial: 'O', color: 'bg-indigo-600', protocol: 'SAML 2.0' }
                        ].map((idp) => (
                          <button
                            key={idp.name}
                            type="button"
                            onClick={() => handleSSOLogin(idp.name)}
                            className={`w-full h-12 flex items-center justify-between px-3.5 rounded-xl border text-xs font-semibold transition cursor-pointer shadow-2xs hover:shadow-xs ${
                              isLight
                                ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-300'
                                : 'bg-[#0B1325] hover:bg-[#121E36] border-slate-800 text-white hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-2xs ${idp.color}`}>
                                {idp.initial}
                              </span>
                              <div className="text-left">
                                <div className="leading-tight font-semibold">{idp.name}</div>
                                <div className="text-xs font-normal text-slate-500 dark:text-slate-400">{idp.sub}</div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                {idp.protocol}
                              </span>
                              <ChevronRight size={14} className="text-slate-400" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* SUB-METHOD 3: FIDO2 Passkey */}
                  {authMethod === 'passkey' && (
                    <motion.div
                      key="passkey"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="text-center py-3 space-y-3"
                      id="auth-panel-passkey"
                    >
                      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 shadow-2xs">
                        <Fingerprint size={28} strokeWidth={1.8} />
                      </div>

                      <div>
                        <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          Hardware Security Key or Biometrics
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mt-1">
                          Touch ID, Windows Hello, or FIDO2 hardware token (YubiKey).
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleBiometricScan}
                        disabled={biometricScanning}
                        className={`w-full h-11.5 rounded-xl font-semibold text-xs sm:text-[13px] tracking-wide transition cursor-pointer select-none text-white ${
                          isLight
                            ? 'bg-[#1E3A8A] hover:bg-[#1E40AF] border border-[#172554] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_14px_rgba(30,58,138,0.28)]'
                            : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:via-blue-500 hover:to-indigo-600 border border-indigo-400/30'
                        }`}
                      >
                        {biometricScanning ? 'Attesting WebAuthn Signature...' : 'Authenticate with Hardware Passkey'}
                      </button>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* VIEW 2: TOTP Multi-Factor Authentication */}
              {authStep === 'mfa' && (
                <div className="space-y-4">
                  <div className="flex justify-center items-center space-x-2 pt-2">
                    {mfaCode.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          mfaInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleMfaDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleMfaKeyDown(idx, e)}
                        onPaste={idx === 0 ? handleMfaPaste : undefined}
                        className={`w-10 sm:w-11 h-12 text-center text-lg font-mono font-bold rounded-xl border outline-none transition-all ${
                          isLight
                            ? 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10'
                            : 'bg-[#0B1325] border-slate-700 text-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/15'
                        }`}
                        aria-label={`Digit ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="font-mono">Code expires in {mfaTimer}s</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMfaCode(['1', '2', '3', '4', '5', '6']);
                        setTimeout(() => handleMfaSubmit('123456'), 150);
                      }}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                    >
                      Fill test code (123456)
                    </button>
                  </div>

                  <div className="flex items-center space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAuthStep('input')}
                      className={`w-1/3 h-11 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        isLight
                          ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                          : 'bg-[#0B1325] hover:bg-[#121E36] border-slate-700 text-slate-300'
                      }`}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMfaSubmit()}
                      className={`w-2/3 h-11 rounded-xl text-white text-xs font-semibold transition cursor-pointer flex items-center justify-center space-x-2 active:scale-[0.99] ${
                        isLight
                          ? 'bg-[#1E3A8A] hover:bg-[#1E40AF] border border-[#172554] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_14px_rgba(30,58,138,0.28)]'
                          : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:via-blue-500 hover:to-indigo-600 border border-indigo-400/30'
                      }`}
                    >
                      <CheckCircle2 size={15} />
                      <span>Verify & Continue</span>
                    </button>
                  </div>
                </div>
              )}

              {/* VIEW 3: Forgot Password Recovery */}
              {authStep === 'forgot-password' && (
                <div className="space-y-4">
                  {forgotPasswordSuccess ? (
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs space-y-2">
                      <div className="flex items-center space-x-2 font-bold text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 size={16} />
                        <span>Recovery Email Dispatched</span>
                      </div>
                      <p className="text-emerald-700 dark:text-emerald-300 leading-relaxed text-xs">
                        Instructions to reset your password have been sent to <strong>{forgotPasswordEmail}</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => setAuthStep('input')}
                        className="mt-2 w-full h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#1E40AF] dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-semibold text-xs cursor-pointer shadow-xs"
                      >
                        Return to Sign In
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                      <EnterpriseInput
                        label="Corporate Work Email"
                        icon={Mail}
                        type="email"
                        value={forgotPasswordEmail}
                        onChange={(e) => setForgotPasswordEmail(e.target.value)}
                        placeholder="name@company.com"
                        required
                      />

                      <div className="flex items-center space-x-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setAuthStep('input')}
                          className={`w-1/3 h-11 rounded-xl border text-xs font-semibold cursor-pointer ${
                            isLight
                              ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                              : 'bg-[#0B1325] hover:bg-[#121E36] border-slate-700 text-slate-300'
                          }`}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className={`w-2/3 h-11 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                            isLight
                              ? 'bg-[#1E3A8A] hover:bg-[#1E40AF] border border-[#172554] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_14px_rgba(30,58,138,0.28)]'
                              : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:via-blue-500 hover:to-indigo-600 border border-indigo-400/30'
                          }`}
                        >
                          Send Recovery Link
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* VIEW 4: Password Expired (Policy Rotation) */}
              {authStep === 'password-expired' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      <Lock size={14} className="shrink-0" />
                      <span>Password Expired by Security Policy</span>
                    </div>
                    <p className="leading-relaxed">
                      Your organization enforces periodic credential rotation. Please define a new password to access your sovereign workspace.
                    </p>
                  </div>

                  <form onSubmit={handlePasswordRotationSubmit} className="space-y-3.5">
                    <EnterpriseInput
                      label="New Corporate Password"
                      icon={Lock}
                      isPassword
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new strong password"
                      required
                    />
                    <EnterpriseInput
                      label="Confirm New Password"
                      icon={Lock}
                      isPassword
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                    />
                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthStep('input');
                          setErrorMessage(null);
                        }}
                        className={`w-1/3 h-11 rounded-xl border text-xs font-semibold cursor-pointer ${
                          isLight
                            ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                            : 'bg-[#0B1325] hover:bg-[#121E36] border-slate-700 text-slate-300'
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className={`w-2/3 h-11 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                          isLight
                            ? 'bg-[#1E3A8A] hover:bg-[#1E40AF] border border-[#172554] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_14px_rgba(30,58,138,0.28)]'
                            : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:via-blue-500 hover:to-indigo-600 border border-indigo-400/30'
                        }`}
                      >
                        Update & Sign In
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* VIEW 5: SSO Federated Redirect Transition */}
              {authStep === 'sso-redirect' && (
                <div className="py-6 text-center space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-xs">
                    <Building2 className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Connecting to {ssoRedirectingProvider || 'Identity Provider'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                      Initiating secure SAML 2.0 / OIDC federated handshakes across your organization's sovereign boundary...
                    </p>
                  </div>
                  <div className="flex items-center justify-center space-x-2 text-xs font-mono text-indigo-600 dark:text-indigo-400">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Awaiting IdP Assertion Response</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthStep('input');
                      setErrorMessage(null);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 underline pt-2 cursor-pointer"
                  >
                    Cancel and return to sign in
                  </button>
                </div>
              )}

              {/* VIEW 6: Network Connection Error */}
              {authStep === 'network-error' && (
                <div className="py-5 text-center space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
                    <AlertCircle size={26} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Gateway Connection Error
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xs mx-auto leading-relaxed">
                      {errorMessage || 'Unable to establish secure cryptographic connection to the Sovereign Identity Gateway. Please verify connectivity or proxy configuration.'}
                    </p>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthStep('input');
                        setErrorMessage(null);
                      }}
                      className="w-full sm:w-auto px-5 h-10 rounded-xl bg-[#1E3A8A] hover:bg-[#1E40AF] dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-semibold text-xs cursor-pointer shadow-xs flex items-center justify-center space-x-2"
                    >
                      <RefreshCw size={13} />
                      <span>Retry Connection</span>
                    </button>
                  </div>
                </div>
              )}

              {/* VIEW 4: Authenticating Dispatch */}
              {authStep === 'authenticating' && (
                <div className="py-6 text-center space-y-4">
                  <div className="w-10 h-10 rounded-lg bg-[#EAF0FF] dark:bg-[#15223A] text-[#3157D5] dark:text-[#4F7DFF] flex items-center justify-center mx-auto">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#101828] dark:text-[#F8FAFC]">
                      Authorizing Workspace Session
                    </h3>
                    <p className="text-xs font-mono text-[#3157D5] dark:text-[#4F7DFF] mt-1 truncate">
                      {authProgressMessage}
                    </p>
                  </div>
                  <div className={`w-full max-w-xs mx-auto rounded-full h-1 overflow-hidden ${
                    isLight ? 'bg-slate-200' : 'bg-slate-800'
                  }`}>
                    <div
                      className="h-full bg-[#3157D5] dark:bg-[#4F7DFF] transition-all duration-200"
                      style={{ width: `${authProgressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* VIEW 5: Success Transition */}
              {authStep === 'success' && (
                <div className="py-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-[#101828] dark:text-[#F8FAFC]">
                    Identity Attested
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Routing to your sovereign workspace...
                  </p>
                </div>
              )}
              </div>
            </div>

            {/* Discreet Evaluator Sandbox & Realm Status Strip (Big Firm Corporate Tier) */}
            <div className="w-full max-w-[450px] xl:max-w-[470px] mt-3.5 flex items-center justify-between text-xs px-1 select-none">
              <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-semibold tracking-tight text-slate-700 dark:text-slate-300">
                  Single-Tenant Sovereign Realm
                </span>
                <span className="opacity-40">·</span>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400">
                  TLS 1.3
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsSandboxModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition cursor-pointer shadow-2xs"
                title="Switch persona for evaluation sandbox"
              >
                <UserCheck size={12} className="text-indigo-600 dark:text-indigo-400" />
                <span>Evaluation Sandbox</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 3. Executive Single-Row Footer */}
      <footer
        className={`w-full shrink-0 px-4 sm:px-8 lg:px-12 py-3 border-t text-xs transition-colors z-20 ${
          isLight
            ? 'bg-white/90 border-[#D8E2F2] text-[#475569]'
            : 'bg-[#101A30]/90 border-[#293750] text-[#CBD5E1]'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center space-x-2">
            <ShieldCheck size={14} className="text-[#3157D5] dark:text-[#4F7DFF]" />
            <span>© 2026 SKANDA Enterprise Technologies · Sovereign GRC Operating System</span>
          </div>

          <div className="flex items-center space-x-4 font-medium">
            <button
              type="button"
              onClick={() => setActiveModal('architecture')}
              className="hover:text-[#101828] dark:hover:text-[#F8FAFC] transition cursor-pointer"
            >
              Security Architecture
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('privacy')}
              className="hover:text-[#101828] dark:hover:text-[#F8FAFC] transition cursor-pointer"
            >
              Data Privacy & Sovereignty
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('terms')}
              className="hover:text-[#101828] dark:hover:text-[#F8FAFC] transition cursor-pointer"
            >
              Assurance SLA
            </button>
          </div>
        </div>
      </footer>

      {/* 4. Modals */}
      {/* Information Modals */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.97, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              className={`w-full max-w-xl rounded-xl border p-6 shadow-2xl space-y-4 my-auto ${
                isLight ? 'bg-white border-[#D8E2F2] text-[#101828]' : 'bg-[#101A30] border-[#293750] text-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center justify-between border-b pb-3 border-[#D8E2F2] dark:border-[#293750]">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  {activeModal === 'architecture' && <Cpu size={16} className="text-[#3157D5]" />}
                  {activeModal === 'privacy' && <Lock size={16} className="text-[#3157D5]" />}
                  {activeModal === 'terms' && <FileText size={16} className="text-[#3157D5]" />}
                  <span>
                    {activeModal === 'architecture' && 'Enterprise Zero-Trust Identity Pipeline'}
                    {activeModal === 'privacy' && 'Sovereign Data Residency & Privacy'}
                    {activeModal === 'terms' && 'Enterprise Assurance & Reliability SLA'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1] space-y-2.5">
                {activeModal === 'architecture' && (
                  <>
                    <p>
                      SKANDA enforces a server-authoritative zero-trust identity pipeline. Every session is evaluated with client risk hints, device binding, and mandatory RBAC/ABAC role resolution before tenant routing.
                    </p>
                    <p className="font-mono text-xs p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-[#101828] dark:text-[#F8FAFC]">
                      Authentication → IdP Verification → Tenant Resolution → Granular RBAC → Persona Dispatch → Audit Logging
                    </p>
                  </>
                )}
                {activeModal === 'privacy' && (
                  <p>
                    All tenant compliance data, evidence vaults, and interview transcripts are encrypted at rest with AES-256-GCM and stored exclusively within the customer designated sovereign cloud region in strict adherence to MAS TRM, PDPA, and EU GDPR.
                  </p>
                )}
                {activeModal === 'terms' && (
                  <p>
                    SKANDA guarantees 99.99% availability with continuous WORM immutable evidence ledgers, sub-second continuous monitoring evaluation, and 24/7 dedicated enterprise response teams.
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Evaluation Sandbox Modal */}
      <AnimatePresence>
        {isSandboxModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.97, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              className={`w-full max-w-lg rounded-xl border p-5 shadow-2xl space-y-4 my-auto ${
                isLight ? 'bg-white border-[#D8E2F2] text-[#101828]' : 'bg-[#101A30] border-[#293750] text-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center justify-between border-b pb-3 border-[#D8E2F2] dark:border-[#293750]">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <UserCheck size={16} className="text-[#3157D5] dark:text-[#4F7DFF]" />
                    <span>Evaluation Sandbox: Stakeholder Roles</span>
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Select a designated persona to evaluate role-based access and workflows.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSandboxModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { user: users.find((u) => u.role === 'COMPANY_ADMIN') || users[2], name: 'Marcus Vance', title: 'CISO / Lead Admin', badge: 'CISO' },
                  { user: users.find((u) => u.role === 'SUPER_ADMIN') || users[0], name: 'Elena Rostova', title: 'Platform SuperAdmin', badge: 'SUPER ADMIN' },
                  { user: users.find((u) => u.role === 'PLATFORM_AUDITOR') || users[1], name: 'Sarah Chen', title: 'Lead External Auditor', badge: 'AUDITOR' },
                  { user: users.find((u) => u.role === 'DEPARTMENT_CONTRIBUTOR') || users[4], name: 'Priya Sharma', title: 'DevOps Control Owner', badge: 'CONTRIBUTOR' },
                  { user: users.find((u) => u.role === 'EXECUTIVE_VIEWER') || users[5], name: 'Jonathan Ward', title: 'CEO / Board Director', badge: 'BOARD' },
                  { user: users.find((u) => u.role === 'INTERNAL_AUDITOR') || users[3], name: 'Marcus Brody', title: 'Internal Risk Auditor', badge: 'INTERNAL AUDIT' }
                ].map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickPersonaSelect(p.user)}
                    className={`p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                      isLight
                        ? 'bg-[#EAF0FF] hover:bg-[#F3F6FD] border-[#D8E2F2] hover:border-[#3157D5]/40'
                        : 'bg-[#15223A] hover:bg-[#1A2844] border-[#293750] hover:border-[#3157D5]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-semibold text-xs text-[#101828] dark:text-[#F8FAFC]">
                        {p.name}
                      </span>
                      <span className="text-xs font-mono px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        {p.badge}
                      </span>
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {p.title}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LoginPage;
