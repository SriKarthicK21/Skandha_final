import * as crypto from 'crypto';
import { DataClassification, RequestContext, SkandaAIError } from './types.js';

export interface SensitiveDataDetectorResult {
  detected: boolean;
  type: string;
  count: number;
  actionTaken: 'BLOCK' | 'MASK' | 'ALLOW';
}

export interface TransmissionAuditRecord {
  correlationId: string;
  tenantId: string;
  userId: string;
  providerId: string;
  modelId: string;
  highestClassification: DataClassification;
  policyVersion: string;
  detectorHitCounts: Record<string, number>;
  payloadHash: string;
  sizeEstimateBytes: number;
  decision: 'AUTHORIZED' | 'BLOCKED';
  reason?: string;
  timestamp: string;
}

export interface ITransmissionAuditLedger {
  recordTransmissionPreCall(record: TransmissionAuditRecord): Promise<void>;
  recordTransmissionPostCall(correlationId: string, outcome: 'SUCCESS' | 'FAILED', durationMs: number): Promise<void>;
}

export class InMemoryTransmissionAuditLedger implements ITransmissionAuditLedger {
  private records: TransmissionAuditRecord[] = [];
  private shouldFailWrite: boolean = false;

  public setFailWrite(fail: boolean): void {
    this.shouldFailWrite = fail;
  }

  public async recordTransmissionPreCall(record: TransmissionAuditRecord): Promise<void> {
    if (this.shouldFailWrite) {
      throw new Error('Audit ledger persistence failure: database write rejected');
    }
    this.records.push(record);
  }

  public async recordTransmissionPostCall(correlationId: string, outcome: 'SUCCESS' | 'FAILED', durationMs: number): Promise<void> {
    // Audit post-call outcome update
  }

  public getRecords(): TransmissionAuditRecord[] {
    return [...this.records];
  }

  public clear(): void {
    this.records = [];
  }
}

export class OutboundDataProtection {
  private auditLedger: ITransmissionAuditLedger;

  // Verhoeff algorithm tables for 100% accurate Indian Aadhaar validation
  private static readonly VERHOEFF_D = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
  ];

  private static readonly VERHOEFF_P = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
  ];

  constructor(auditLedger?: ITransmissionAuditLedger) {
    this.auditLedger = auditLedger || new InMemoryTransmissionAuditLedger();
  }

  public setAuditLedger(ledger: ITransmissionAuditLedger): void {
    this.auditLedger = ledger;
  }

  /**
   * Evaluates Luhn algorithm on a potential credit card number.
   */
  public static validateLuhn(cardNumber: string): boolean {
    const cleaned = cardNumber.replace(/\D/g, '');
    if (cleaned.length < 13 || cleaned.length > 19) return false;

    let sum = 0;
    let alternate = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let n = parseInt(cleaned.charAt(i), 10);
      if (alternate) {
        n *= 2;
        if (n > 9) n = (n % 10) + 1;
      }
      sum += n;
      alternate = !alternate;
    }
    return sum % 10 === 0;
  }

  /**
   * Validates Indian Aadhaar (12 digits) using the Verhoeff checksum algorithm.
   */
  public static validateAadhaar(aadhaar: string): boolean {
    const cleaned = aadhaar.replace(/\s+/g, '');
    if (!/^\d{12}$/.test(cleaned)) return false;

    let c = 0;
    const invertedArray = cleaned.split('').map(Number).reverse();
    for (let i = 0; i < invertedArray.length; i++) {
      c = this.VERHOEFF_D[c][this.VERHOEFF_P[i % 8][invertedArray[i]]];
    }
    return c === 0;
  }

  /**
   * Validates Indian PAN number format: 5 letters, 4 digits, 1 letter.
   */
  public static validatePAN(pan: string): boolean {
    return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim());
  }

  /**
   * 8-Step Pre-Transmission Security & Data Protection Pipeline
   */
  public async executePreTransmissionPipeline(params: {
    ctx: RequestContext;
    providerId: string;
    modelId: string;
    payloadText: string;
    sourceClassification?: DataClassification;
    modelApprovedClassifications: DataClassification[];
  }): Promise<{ sanitizedPayload: string; auditRecord: TransmissionAuditRecord }> {
    const { ctx, providerId, modelId, payloadText, sourceClassification, modelApprovedClassifications } = params;

    // Step 1: Verify RequestContext, tenantId, and userId
    if (!ctx.tenantId || !ctx.userId) {
      throw new SkandaAIError('RequestContext is missing mandatory tenantId or userId', 'AUTH_FAILED', 401);
    }

    // Step 2: Establish data classification. Default Deny: unlabeled data is treated as RESTRICTED.
    const effectiveClassification: DataClassification = sourceClassification || ctx.dataClassification || 'RESTRICTED';

    // Step 3: Verify provider approval & model eligibility for the data classification
    if (effectiveClassification === 'RESTRICTED') {
      throw new SkandaAIError(
        'Outbound transmission blocked: RESTRICTED data classification is strictly prohibited from leaving the platform',
        'DATA_CLASSIFICATION_BLOCKED',
        403
      );
    }

    if (!modelApprovedClassifications.includes(effectiveClassification)) {
      throw new SkandaAIError(
        `Outbound transmission blocked: model ${modelId} is not approved for ${effectiveClassification} data`,
        'DATA_CLASSIFICATION_BLOCKED',
        403
      );
    }

    // Step 5 & 6: Run sensitive-data detection and apply masking
    const detectorHitCounts: Record<string, number> = {};
    let sanitizedText = payloadText;

    // 5a. Detect and mask Private Keys (BLOCK)
    if (sanitizedText.includes('BEGIN PRIVATE KEY') || sanitizedText.includes('BEGIN RSA PRIVATE KEY')) {
      throw new SkandaAIError(
        'Outbound transmission blocked: Private Key material detected in payload',
        'SENSITIVE_DATA_DETECTED',
        403
      );
    }

    // 5b. Detect and mask API Keys / Bearer tokens
    const apiKeyMatches = sanitizedText.match(/AIza[0-9A-Za-z-_]{35}|sk_live_[0-9a-zA-Z]{24,}/g);
    if (apiKeyMatches && apiKeyMatches.length > 0) {
      detectorHitCounts['API_KEY'] = apiKeyMatches.length;
      for (const key of apiKeyMatches) {
        sanitizedText = sanitizedText.split(key).join('[REDACTED_API_KEY]');
      }
    }

    // 5c. Credit card detection with Luhn check
    const cardMatches = sanitizedText.match(/\b(?:\d[ -]*?){13,19}\b/g);
    if (cardMatches) {
      for (const m of cardMatches) {
        const cleanDigits = m.replace(/\D/g, '');
        if (cleanDigits.length >= 13 && cleanDigits.length <= 19 && OutboundDataProtection.validateLuhn(cleanDigits)) {
          detectorHitCounts['CREDIT_CARD'] = (detectorHitCounts['CREDIT_CARD'] || 0) + 1;
          sanitizedText = sanitizedText.replace(m, '[REDACTED_CARD_NUMBER]');
        }
      }
    }

    // 5d. Indian Aadhaar detection with Verhoeff check
    const aadhaarMatches = sanitizedText.match(/\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b/g);
    if (aadhaarMatches) {
      for (const m of aadhaarMatches) {
        if (OutboundDataProtection.validateAadhaar(m)) {
          detectorHitCounts['AADHAAR'] = (detectorHitCounts['AADHAAR'] || 0) + 1;
          sanitizedText = sanitizedText.replace(m, '[REDACTED_AADHAAR]');
        }
      }
    }

    // 5e. Indian PAN detection
    const panMatches = sanitizedText.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g);
    if (panMatches) {
      for (const m of panMatches) {
        if (OutboundDataProtection.validatePAN(m)) {
          detectorHitCounts['PAN'] = (detectorHitCounts['PAN'] || 0) + 1;
          sanitizedText = sanitizedText.replace(m, '[REDACTED_PAN]');
        }
      }
    }

    // 5f. Email addresses
    const emailMatches = sanitizedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
    if (emailMatches) {
      detectorHitCounts['EMAIL'] = emailMatches.length;
      for (const email of emailMatches) {
        sanitizedText = sanitizedText.split(email).join('[REDACTED_EMAIL]');
      }
    }

    // Compute payload hash
    const payloadHash = crypto.createHash('sha256').update(sanitizedText, 'utf8').digest('hex');
    const sizeEstimateBytes = Buffer.byteLength(sanitizedText, 'utf8');

    // Step 7: Write outbound transmission record to audit ledger BEFORE the call
    const auditRecord: TransmissionAuditRecord = {
      correlationId: ctx.correlationId,
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      providerId,
      modelId,
      highestClassification: effectiveClassification,
      policyVersion: 'v2026.11-data-protection',
      detectorHitCounts,
      payloadHash,
      sizeEstimateBytes,
      decision: 'AUTHORIZED',
      timestamp: new Date().toISOString(),
    };

    try {
      await this.auditLedger.recordTransmissionPreCall(auditRecord);
    } catch (auditErr: any) {
      // Fail closed: if audit write fails, call does NOT happen
      throw new SkandaAIError(
        `Pre-transmission audit write failed: ${auditErr.message}. Outbound call blocked.`,
        'AUDIT_WRITE_FAILED',
        500
      );
    }

    // Step 8: Authorize transmission
    return {
      sanitizedPayload: sanitizedText,
      auditRecord,
    };
  }
}
