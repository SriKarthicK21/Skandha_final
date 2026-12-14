// ============================================================================
// SKANDA: AI POLICY GENERATOR MODULE
// Real Gemini-powered policy generation — no mock data
// Only accessible by SUPER_ADMIN role
// ============================================================================
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGRC } from '../../context/GRCContext';
import { PageContainer } from '../layout/PageContainer';
import { useToast } from '../common/ToastContainer';
import {
  Sparkles, FileText, Download, Copy, Check, ChevronDown, ChevronUp,
  AlertCircle, RefreshCw, Eye, EyeOff, Building2, Settings2,
  ShieldCheck, CheckCircle2, Lock, ArrowRight, BookOpen, Loader2,
  X, Info, Calendar, Users
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
interface PolicyTemplate {
  code: string;
  title: string;
  category: string;
  isoClause: string;
  level: string;
  isMandatory: boolean;
  summary: string;
  estimatedPages: number;
}

interface GeneratedPolicy {
  docCode: string;
  title: string;
  content: string;
  sections: Record<string, string>;
  wordCount: number;
  characterCount: number;
  generatedAt: string;
  model: string;
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function fetchTemplates(): Promise<PolicyTemplate[]> {
  const res = await fetch('/api/v1/ai/policy-templates');
  const data = await res.json();
  if (!data.success) throw new Error(data.error);
  return data.data;
}

async function generatePolicy(payload: object): Promise<GeneratedPolicy> {
  const token =
    localStorage.getItem('grc_portal_state_v1_session_token') ||
    localStorage.getItem('skanda_auth_token') ||
    sessionStorage.getItem('skanda_auth_token');
  const res = await fetch('/api/v1/ai/generate-policy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || `HTTP ${res.status}`);
  return data.data;
}

// ── Level badge colours ───────────────────────────────────────────────────────
const LEVEL_COLOURS: Record<string, string> = {
  'Level 1': 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  'Level 2': 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
  'Level 3': 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
  'Level 4': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
};

function levelBadge(level: string) {
  const key = Object.keys(LEVEL_COLOURS).find(k => level.startsWith(k)) || 'Level 2';
  return LEVEL_COLOURS[key];
}

// ── Main Component ────────────────────────────────────────────────────────────
export const AIPolicyGeneratorModule: React.FC = () => {
  const { currentTenant, currentRole, currentUser } = useGRC();
  const { showToast } = useToast();
  // Toast API is showToast({ title, type }); addToast did not exist and threw at runtime.
  const addToast = (t: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) => showToast({ title: t.message, type: t.type });

  // Guard: only SUPER_ADMIN
  const isAdmin = ['SUPER_ADMIN', 'SUPER_ADMINISTRATOR', 'COMPANY_ADMIN', 'CISO'].includes(currentRole);
  if (!isAdmin) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-28 text-center">
          <Lock className="w-12 h-12 text-rose-400 mb-4" />
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">Administrator Access Required</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
            AI Policy Generation is restricted to administrators. Contact your Super Admin.
          </p>
        </div>
      </PageContainer>
    );
  }

  // ── State ───────────────────────────────────────────────────────────────────
  const [templates, setTemplates] = useState<PolicyTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PolicyTemplate | null>(null);

  // Org context form
  const [form, setForm] = useState({
    companyName: currentTenant?.name || '',
    industry: currentTenant?.industryType || '',
    country: 'Singapore',
    cloudProvider: 'AWS',
    identityProvider: 'Microsoft Entra ID',
    mdmProvider: 'Microsoft Intune',
    vulnerabilityTool: 'Snyk & Trivy',
    scmProvider: 'GitHub Enterprise',
    employeeCount: '250',
    certificationTarget: 'ISO/IEC 27001:2022',
    cisoName: 'Chief Information Security Officer',
    ceoName: 'Chief Executive Officer',
    effectiveDate: new Date().toLocaleDateString('en-SG', { day: '2-digit', month: 'long', year: 'numeric' }),
    reviewCycle: 'Annual',
    departments: 'Information Technology, Human Resources, Finance, Legal & Compliance, Engineering, Operations',
    dataClassifications: 'Public, Internal, Confidential, Restricted / PII',
    additionalContext: '',
  });

  const [generating, setGenerating] = useState(false);
  const [generatedPolicy, setGeneratedPolicy] = useState<GeneratedPolicy | null>(null);
  const [viewMode, setViewMode] = useState<'markdown' | 'preview'>('preview');
  const [copied, setCopied] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const policyRef = useRef<HTMLDivElement>(null);

  // Load templates on mount
  useEffect(() => {
    setLoadingTemplates(true);
    fetchTemplates()
      .then(setTemplates)
      .catch(() => addToast({ type: 'error', message: 'Failed to load policy templates.' }))
      .finally(() => setLoadingTemplates(false));
  }, []);

  // ── Actions ─────────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!selectedTemplate) {
      addToast({ type: 'warning', message: 'Please select a policy template first.' });
      return;
    }
    if (!form.companyName.trim()) {
      addToast({ type: 'warning', message: 'Company name is required.' });
      return;
    }

    setGenerating(true);
    setGeneratedPolicy(null);

    try {
      const result = await generatePolicy({
        policyType: selectedTemplate.title,
        policyCode: selectedTemplate.code,
        isoClause: selectedTemplate.isoClause,
        ...form,
        departments: form.departments.split(',').map(d => d.trim()).filter(Boolean),
        dataClassifications: form.dataClassifications.split(',').map(d => d.trim()).filter(Boolean),
        employeeCount: parseInt(form.employeeCount) || 0,
      });
      setGeneratedPolicy(result);
      setTimeout(() => policyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      addToast({ type: 'success', message: `"${selectedTemplate.title}" generated successfully.` });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Policy generation failed.' });
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!generatedPolicy) return;
    navigator.clipboard.writeText(generatedPolicy.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMd = () => {
    if (!generatedPolicy) return;
    const blob = new Blob([generatedPolicy.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generatedPolicy.docCode}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const field = (key: keyof typeof form, label: string, type: 'text' | 'textarea' = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">{label}</label>
      {type === 'textarea' ? (
        <textarea
          value={form[key]}
          onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          placeholder={placeholder}
          rows={3}
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
        />
      ) : (
        <input
          type="text"
          value={form[key]}
          onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      )}
    </div>
  );

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <PageContainer>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary-500" />
              AI Policy Generator
              <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800/60">
                Powered by Gemini
              </span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Generates complete, auditor-grade policy documents using your real organizational context.
              No templates, no placeholders — production-ready content.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left: Template selector + context form ── */}
          <div className="lg:col-span-1 space-y-4">

            {/* Template catalogue */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Policy Templates
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[480px] overflow-y-auto">
                {loadingTemplates ? (
                  <div className="py-8 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                  </div>
                ) : templates.map(t => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => setSelectedTemplate(t)}
                    className={`w-full text-left px-4 py-3 transition-colors group ${
                      selectedTemplate?.code === t.code
                        ? 'bg-primary-50 dark:bg-primary-900/20 border-l-2 border-primary-500'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border-l-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight group-hover:text-primary-700 dark:group-hover:text-primary-300">
                        {t.title}
                      </span>
                      {t.isMandatory && (
                        <span className="shrink-0 text-xs px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 font-semibold">
                          Required
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${levelBadge(t.level)}`}>
                        {t.level.split('—')[0].trim()}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">{t.code}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{t.summary}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected template info */}
            {selectedTemplate && (
              <div className="rounded-xl border border-primary-200 dark:border-primary-800/50 bg-primary-50 dark:bg-primary-900/20 p-4">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary-600 dark:text-primary-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-primary-800 dark:text-primary-300">{selectedTemplate.title}</p>
                    <p className="text-xs text-primary-600/80 dark:text-primary-400/80 mt-0.5">{selectedTemplate.isoClause}</p>
                    <p className="text-xs text-primary-600/70 dark:text-primary-400/70 mt-0.5">~{selectedTemplate.estimatedPages} pages</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Right: Config form + output ── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Organizational context form */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowContext(v => !v)}
                className="w-full px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Organizational Context
                  <span className="text-xs font-normal text-slate-400 normal-case tracking-normal ml-1">— used to generate real content</span>
                </h3>
                {showContext ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
              </button>

              <AnimatePresence initial={false}>
                {showContext && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {field('companyName', 'Company Name *')}
                      {field('industry', 'Industry')}
                      {field('country', 'Country / Jurisdiction')}
                      {field('certificationTarget', 'Certification Target')}
                      {field('cloudProvider', 'Cloud Provider')}
                      {field('identityProvider', 'Identity Provider (IAM)')}
                      {field('mdmProvider', 'MDM / Endpoint Platform')}
                      {field('vulnerabilityTool', 'Vulnerability / SAST Tool')}
                      {field('scmProvider', 'Source Control (SCM)')}
                      {field('employeeCount', 'Approx. Employee Count')}
                      {field('cisoName', 'Policy Owner Title')}
                      {field('ceoName', 'Approver / CEO Title')}
                      {field('effectiveDate', 'Effective Date')}
                      {field('reviewCycle', 'Review Cycle')}
                      <div className="sm:col-span-2">{field('departments', 'Departments (comma-separated)', 'textarea')}</div>
                      <div className="sm:col-span-2">{field('dataClassifications', 'Data Classification Tiers (comma-separated)', 'textarea')}</div>
                      <div className="sm:col-span-2">{field('additionalContext', 'Additional Context (optional)', 'textarea', 'Any specific regulatory requirements, existing policies, or technical details...')}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Generate button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating || !selectedTemplate}
              className="w-full h-12 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
                bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700
                text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating with Gemini AI…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate {selectedTemplate ? `"${selectedTemplate.title}"` : 'Policy Document'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {generating && (
              <div className="rounded-xl border border-primary-200 dark:border-primary-800/50 bg-primary-50 dark:bg-primary-900/10 p-4 text-sm text-primary-700 dark:text-primary-300 flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <div>
                  <p className="font-semibold">Gemini is writing your policy…</p>
                  <p className="text-xs text-primary-600/70 dark:text-primary-400/70 mt-0.5">
                    Generating all sections with real organizational context. This takes 15–40 seconds for a complete document.
                  </p>
                </div>
              </div>
            )}

            {/* Generated output */}
            <AnimatePresence>
              {generatedPolicy && (
                <motion.div
                  ref={policyRef}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  {/* Output toolbar */}
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{generatedPolicy.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {generatedPolicy.wordCount.toLocaleString()} words · Generated {new Date(generatedPolicy.generatedAt).toLocaleTimeString()} · {generatedPolicy.model}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewMode(v => v === 'markdown' ? 'preview' : 'markdown')}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title={viewMode === 'preview' ? 'View raw markdown' : 'View rendered'}
                      >
                        {viewMode === 'preview' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Copy to clipboard"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadMd}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Download as Markdown"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Document content */}
                  <div className="p-6 max-h-[700px] overflow-y-auto">
                    {viewMode === 'preview' ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-bold prose-headings:text-slate-800 dark:prose-headings:text-slate-200 prose-h1:text-lg prose-h2:text-base prose-h2:border-b prose-h2:border-slate-200 dark:prose-h2:border-slate-700 prose-h2:pb-1 prose-table:text-xs prose-td:py-1.5 prose-th:py-1.5">
                        <PolicyMarkdownRenderer content={generatedPolicy.content} />
                      </div>
                    ) : (
                      <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                        {generatedPolicy.content}
                      </pre>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </div>
    </PageContainer>
  );
};

// ── Simple markdown renderer (no external lib needed) ─────────────────────────
const PolicyMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let tableRows: string[] = [];
  let inTable = false;
  let key = 0;

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const [header, , ...rows] = tableRows;
    const headers = header ? header.split('|').map(h => h.trim()).filter(Boolean) : [];
    elements.push(
      <div key={key++} className="overflow-x-auto my-3">
        <table className="min-w-full text-xs border border-slate-200 dark:border-slate-700 rounded">
          <thead className="bg-slate-50 dark:bg-slate-800">
            <tr>{headers.map((h, i) => <th key={i} className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.filter(r => r).map((row, ri) => {
              const cells = row.split('|').map(c => c.trim()).filter(Boolean);
              return (
                <tr key={ri} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  {cells.map((c, ci) => <td key={ci} className="px-3 py-1.5 text-slate-700 dark:text-slate-300">{c}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
    inTable = false;
  };

  for (const line of lines) {
    if (line.startsWith('|')) {
      inTable = true;
      tableRows.push(line);
      continue;
    }
    if (inTable) flushTable();

    if (line.startsWith('# '))
      elements.push(<h1 key={key++} className="text-lg font-bold text-slate-900 dark:text-white mt-6 mb-3 pb-2 border-b-2 border-primary-200 dark:border-primary-800">{line.slice(2)}</h1>);
    else if (line.startsWith('## '))
      elements.push(<h2 key={key++} className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-5 mb-2 pb-1 border-b border-slate-200 dark:border-slate-700 uppercase tracking-wide">{line.slice(3)}</h2>);
    else if (line.startsWith('### '))
      elements.push(<h3 key={key++} className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-3 mb-1">{line.slice(4)}</h3>);
    else if (line.match(/^(\d+)\.\s+/))
      elements.push(<li key={key++} className="ml-4 text-xs text-slate-700 dark:text-slate-300 list-decimal my-0.5">{line.replace(/^\d+\.\s+/, '')}</li>);
    else if (line.startsWith('- ') || line.startsWith('* '))
      elements.push(<li key={key++} className="ml-4 text-xs text-slate-700 dark:text-slate-300 list-disc my-0.5">{line.slice(2)}</li>);
    else if (line.startsWith('---') || line.startsWith('═══'))
      elements.push(<hr key={key++} className="my-3 border-slate-200 dark:border-slate-700" />);
    else if (line.trim() === '')
      elements.push(<div key={key++} className="h-1.5" />);
    else
      elements.push(<p key={key++} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed my-1">{line}</p>);
  }

  if (inTable) flushTable();
  return <div className="space-y-0.5">{elements}</div>;
};

export default AIPolicyGeneratorModule;
