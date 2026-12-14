// ============================================================================
// SKANDA AI GUARDIAN — DOCUMENT & ATTACHMENT METADATA INSPECTOR
// Path: extension/lib/documents.ts
//
// In accordance with WS-7 and WS-8:
// Heavy document parsers (pdfjs-dist, mammoth, xlsx) have been removed from
// content scripts to guarantee runtime isolation, prevent DOM memory leaks,
// and eliminate vulnerable third-party dependencies.
//
// Safe plain-text formats are inspected locally up to MAX_TEXT_FILE_BYTES.
// Complex binary attachments are reported as UNAVAILABLE for deep content
// inspection, while metadata (name, size, extension) is evaluated.
// ============================================================================

import { scanText } from './detectors';
import type { Finding } from './types';

export const MAX_TEXT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB text inspection limit
const TEXT_EXTENSIONS = new Set([
  'txt', 'csv', 'json', 'xml', 'log', 'md', 'yaml', 'yml',
  'js', 'ts', 'py', 'java', 'go', 'sql', 'env', 'ini', 'conf', 'html', 'css'
]);

function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() ?? '';
}

export interface FileInspectionResult {
  readonly findings: readonly Finding[];
  readonly inspectable: boolean;
  readonly reason?: string;
  readonly metadata: {
    readonly name: string;
    readonly sizeBytes: number;
    readonly extension: string;
    readonly mimeType: string;
  };
}

export async function inspectFile(file: File): Promise<FileInspectionResult> {
  const ext = getFileExtension(file.name);
  const metadata = {
    name: file.name,
    sizeBytes: file.size,
    extension: ext,
    mimeType: file.type || 'application/octet-stream'
  };

  // Enforce size boundaries
  if (file.size > MAX_TEXT_FILE_BYTES) {
    return {
      findings: [],
      inspectable: false,
      reason: `File size (${(file.size / 1024 / 1024).toFixed(2)} MB) exceeds local inspection boundary of 2 MB`,
      metadata
    };
  }

  // Safe plain-text file inspection
  if (TEXT_EXTENSIONS.has(ext)) {
    try {
      const text = await file.text();
      const findings = scanText(text);
      return {
        findings,
        inspectable: true,
        metadata
      };
    } catch {
      return {
        findings: [],
        inspectable: false,
        reason: 'Text file could not be read (encoding error or locked handle)',
        metadata
      };
    }
  }

  // Binary document formats: content parsing stripped per WS-7
  return {
    findings: [],
    inspectable: false,
    reason: `Document content inspection for .${ext || 'unknown'} is unavailable in extension runtime (parser stripped per enterprise security hardening)`,
    metadata
  };
}
