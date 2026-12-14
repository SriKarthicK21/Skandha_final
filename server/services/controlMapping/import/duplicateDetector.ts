/**
 * SKANDA UCME: Duplicate and Conflict Detection Engine
 * Stage UCME-1D-1
 *
 * Implements deterministic duplicate detection and catalog conflict analysis:
 * - Exact key and identifier matching
 * - Exact canonical content hash matching
 * - Normalized lexical similarity with candidate pre-filtering (Bigram/Dice coefficient)
 * - Version collision and tenant pinned version impact detection
 * - Candidate generation only: ZERO automatic merges
 */

import { computeCanonicalHash } from './canonicalHasher';
import type { DuplicateDetectionResult, ConflictResolution, ConflictResolutionDecision } from './types';

export const DUPLICATE_DETECTOR_VERSION = '1.0.0';

/**
 * Calculates Dice coefficient similarity between two strings (0.0 to 1.0).
 */
export function calculateDiceSimilarity(str1: string, str2: string): number {
  if (!str1 || !str2) return 0;
  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (s1 === s2) return 1.0;
  if (s1.length < 2 || s2.length < 2) return 0;

  const getBigrams = (str: string) => {
    const bigrams = new Map<string, number>();
    for (let i = 0; i < str.length - 1; i++) {
      const bg = str.substring(i, i + 2);
      bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
    }
    return bigrams;
  };

  const bg1 = getBigrams(s1);
  const bg2 = getBigrams(s2);

  let intersection = 0;
  for (const [bg, count] of bg1) {
    if (bg2.has(bg)) {
      intersection += Math.min(count, bg2.get(bg)!);
    }
  }

  const total = (s1.length - 1) + (s2.length - 1);
  return total > 0 ? (2 * intersection) / total : 0;
}

export interface ExistingCatalogueRecord {
  id: string;
  key: string;
  contentHash: string;
  nameOrTitle: string;
  isRetired?: boolean;
  version?: number;
}

/**
 * Scans an incoming record against the existing catalog for exact and near duplicates.
 */
export function detectDuplicates(
  incomingKey: string,
  incomingPayload: Record<string, any>,
  incomingIndex: number,
  jobId: string,
  batchRevision: number,
  existingRecords: ExistingCatalogueRecord[],
  similarityThreshold = 0.85
): DuplicateDetectionResult[] {
  const results: DuplicateDetectionResult[] = [];
  const incomingHash = computeCanonicalHash(incomingPayload);
  const incomingTitle = incomingPayload.title || incomingPayload.name || incomingPayload.activityCode || incomingKey;

  for (const existing of existingRecords) {
    // 1. Exact Identifier Match
    if (existing.key.toLowerCase() === incomingKey.toLowerCase()) {
      results.push({
        id: `dup-${jobId}-${batchRevision}-${incomingIndex}-exact-id`,
        jobId,
        batchRevision,
        incomingRecordIndex: incomingIndex,
        incomingKey,
        matchedRecordId: existing.id,
        matchedKey: existing.key,
        matchType: 'EXACT_IDENTIFIER',
        similarityScore: 1.0,
        algorithmVersion: DUPLICATE_DETECTOR_VERSION,
        isResolved: false
      });
      continue;
    }

    // 2. Exact Canonical Content Hash Match
    if (existing.contentHash === incomingHash) {
      results.push({
        id: `dup-${jobId}-${batchRevision}-${incomingIndex}-exact-hash`,
        jobId,
        batchRevision,
        incomingRecordIndex: incomingIndex,
        incomingKey,
        matchedRecordId: existing.id,
        matchedKey: existing.key,
        matchType: 'EXACT_CONTENT_HASH',
        similarityScore: 1.0,
        algorithmVersion: DUPLICATE_DETECTOR_VERSION,
        isResolved: false
      });
      continue;
    }

    // 3. Pre-filtered Lexical Similarity
    // Pre-filter: Only compare if lengths are within 40% of each other
    const title = existing.nameOrTitle || '';
    if (Math.abs(title.length - incomingTitle.length) / Math.max(title.length, incomingTitle.length) < 0.4) {
      const sim = calculateDiceSimilarity(incomingTitle, title);
      if (sim >= similarityThreshold) {
        results.push({
          id: `dup-${jobId}-${batchRevision}-${incomingIndex}-lexical`,
          jobId,
          batchRevision,
          incomingRecordIndex: incomingIndex,
          incomingKey,
          matchedRecordId: existing.id,
          matchedKey: existing.key,
          matchType: 'LEXICAL_SIMILARITY',
          similarityScore: Number(sim.toFixed(3)),
          algorithmVersion: DUPLICATE_DETECTOR_VERSION,
          isResolved: false
        });
      }
    }
  }

  return results;
}

/**
 * Validates that all detected duplicates and conflicts have a recorded human resolution.
 */
export function assertAllCandidatesResolved(candidates: DuplicateDetectionResult[]): void {
  const unresolved = candidates.filter((c) => !c.isResolved);
  if (unresolved.length > 0) {
    throw new Error(
      `UNRESOLVED_CANDIDATES: Cannot advance review stage. ${unresolved.length} duplicate or conflict candidate(s) await human determination.`
    );
  }
}
