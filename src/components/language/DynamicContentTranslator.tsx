// ============================================================================
// SKANDA ENTERPRISE GRC: DYNAMIC CONTENT TRANSLATOR & APPROVAL WORKFLOW
// Path: src/components/language/DynamicContentTranslator.tsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Languages,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  History,
  Shield,
  FileCheck,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import {
  SupportedLocale,
  DynamicTranslationEntityType,
  DynamicTranslationRecord,
  DynamicTranslationStatus
} from '../../types/i18n';
import { SUPPORTED_LOCALES } from '../../i18n/localeRegistry';
import { DynamicContentTranslationService } from '../../i18n/dynamicTranslationService';
import { useToast } from '../common/ToastContainer';

interface DynamicContentTranslatorProps {
  entityId: string;
  entityType: DynamicTranslationEntityType;
  originalText: string;
  defaultSourceLocale?: SupportedLocale;
  onTranslationApproved?: (translatedText: string, locale: SupportedLocale) => void;
  onClose?: () => void;
}

export const DynamicContentTranslator: React.FC<DynamicContentTranslatorProps> = ({
  entityId,
  entityType,
  originalText,
  defaultSourceLocale = 'en-IN',
  onTranslationApproved,
  onClose
}) => {
  const { currentTenant, currentUser, theme } = useGRC();
  const { showToast } = useToast();

  const [sourceLocale, setSourceLocale] = useState<SupportedLocale>(defaultSourceLocale);
  const [targetLocale, setTargetLocale] = useState<SupportedLocale>('ta-IN');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [activeRecord, setActiveRecord] = useState<DynamicTranslationRecord | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [reviewComment, setReviewComment] = useState('');

  const tenantId = currentTenant?.id || 'tenant_default';
  const isLight = theme === 'light';

  // Load existing translation if available
  useEffect(() => {
    const existing = DynamicContentTranslationService.getTranslationByLanguage(
      tenantId,
      entityId,
      targetLocale
    );
    if (existing) {
      setActiveRecord(existing);
      setTranslatedText(existing.translatedContent);
    } else {
      setActiveRecord(null);
      setTranslatedText('');
    }
  }, [tenantId, entityId, targetLocale]);

  const handleRunAiTranslation = async () => {
    setIsTranslating(true);
    try {
      const result = await DynamicContentTranslationService.requestAiAssistedTranslation(
        originalText,
        sourceLocale,
        targetLocale,
        entityType
      );
      setTranslatedText(result);

      // Save as draft
      const record = DynamicContentTranslationService.saveTranslation(
        tenantId,
        {
          tenantId,
          entityId,
          entityType,
          sourceLanguage: sourceLocale,
          targetLanguage: targetLocale,
          originalContent: originalText,
          translatedContent: result,
          provider: 'local-ai-sentinel',
          status: 'IN_REVIEW'
        },
        {
          userId: currentUser?.id || 'usr_ciso',
          userName: currentUser?.name || 'CISO Admin',
          userRole: currentUser?.role || 'COMPANY_ADMIN'
        }
      );
      setActiveRecord(record);
      showToast({
        title: 'Draft Translation Generated',
        message: 'Domain-specific terms resolved. Human reviewer approval required.',
        type: 'info'
      });
    } catch (err) {
      showToast({
        title: 'Translation Failed',
        message: 'Could not complete translation request.',
        type: 'error'
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleReviewAction = (decision: 'APPROVED' | 'REJECTED') => {
    if (!activeRecord) return;

    const reviewed = DynamicContentTranslationService.reviewTranslation(
      tenantId,
      entityId,
      activeRecord.id,
      decision,
      {
        userId: currentUser?.id || 'usr_ciso',
        userName: currentUser?.name || 'CISO Lead Auditor',
        userRole: currentUser?.role || 'COMPANY_ADMIN',
        comments: reviewComment || `Marked as ${decision} by compliance officer`
      }
    );

    if (reviewed) {
      setActiveRecord({ ...reviewed });
      if (decision === 'APPROVED' && onTranslationApproved) {
        onTranslationApproved(reviewed.translatedContent, reviewed.targetLanguage);
      }
      showToast({
        title: `Translation ${decision}`,
        message: `Version ${reviewed.version} is now recorded in compliance ledger.`,
        type: decision === 'APPROVED' ? 'success' : 'warning'
      });
    }
  };

  return (
    <div className={`p-6 rounded-2xl border shadow-xl ${
      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-800'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
        <div className="flex items-center space-x-2">
          <Languages className="w-5 h-5 text-indigo-500" />
          <div>
            <h4 className="font-bold text-sm">Dynamic Artefact Translator</h4>
            <p className="text-[11px] text-slate-400">
              Isolated multi-tenant translation for {entityType.replace('_', ' ')}
            </p>
          </div>
        </div>

        {activeRecord && (
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
              activeRecord.status === 'APPROVED'
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : activeRecord.status === 'REJECTED'
                ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
            }`}>
              {activeRecord.status} (v{activeRecord.version})
            </span>
            <button
              type="button"
              onClick={() => setShowHistory(prev => !prev)}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-200"
              title="Audit & Version History"
            >
              <History className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Language Pickers */}
      <div className="flex items-center space-x-3 mb-4 text-xs">
        <div className="flex-1">
          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
            Source Language
          </label>
          <select
            value={sourceLocale}
            onChange={e => setSourceLocale(e.target.value as SupportedLocale)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            {Object.values(SUPPORTED_LOCALES).map(l => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.name}
              </option>
            ))}
          </select>
        </div>

        <ArrowRight className="w-4 h-4 text-slate-400 mt-4 shrink-0" />

        <div className="flex-1">
          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
            Target Language
          </label>
          <select
            value={targetLocale}
            onChange={e => setTargetLocale(e.target.value as SupportedLocale)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            {Object.values(SUPPORTED_LOCALES).map(l => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.nativeName} ({l.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dual Column View: Original vs Translated */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Source Text (Protected, Read-Only) */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
            <span>Canonical Original Text</span>
            <span className="text-[10px] font-mono text-emerald-500">● Immutable</span>
          </div>
          <div className={`p-3 rounded-xl border text-xs leading-relaxed max-h-48 overflow-y-auto ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-slate-700'
          }`}>
            {originalText}
          </div>
        </div>

        {/* Target Translation */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
            <span>Translated Version ({SUPPORTED_LOCALES[targetLocale]?.nativeName})</span>
            {activeRecord && (
              <span className="text-[10px] font-mono opacity-80">
                Provider: {activeRecord.provider}
              </span>
            )}
          </div>
          <textarea
            value={translatedText}
            onChange={e => setTranslatedText(e.target.value)}
            placeholder="Translation will appear here or can be manually drafted..."
            rows={6}
            className={`w-full p-3 rounded-xl border text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
            }`}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          disabled={isTranslating}
          onClick={handleRunAiTranslation}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isTranslating ? 'Translating...' : 'AI-Assisted Translate'}</span>
        </button>

        {translatedText && (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => handleReviewAction('REJECTED')}
              className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 text-xs font-bold cursor-pointer"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => handleReviewAction('APPROVED')}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-xs"
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Approve Translation</span>
            </button>
          </div>
        )}
      </div>

      {/* Approval Audit History Modal/Drawer */}
      {showHistory && activeRecord && (
        <div className={`mt-4 p-3 rounded-xl border text-xs ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/80 border-slate-700'
        }`}>
          <div className="font-bold text-xs mb-2">Audit & Approval History</div>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {activeRecord.approvalHistory.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{item.comment}</span>
                <span className="font-mono">{new Date(item.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
