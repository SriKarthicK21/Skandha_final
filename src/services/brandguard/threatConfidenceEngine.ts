/**
 * Skanda Enterprise BrandGuard — Multi-Signal Threat Confidence Engine
 * 
 * Strict Cybersecurity Detection & Threat Intelligence Principles:
 * 1. Visual logo similarity ALONE does not prove phishing (e.g. authorized distributors, press kits).
 * 2. Unrelated photographs or low similarity must NEVER be awarded high threat confidence.
 * 3. Overall Phishing Threat Confidence is calculated strictly through multi-signal corroboration:
 *    - Visual Logo Similarity (0 - 100%) [Gate: If < 60%, weight is 0%]
 *    - Domain Mimicry / Homoglyphs (0 - 100%)
 *    - OCR Brand Name / Trademark Misuse (0 - 100%)
 *    - Credential Harvesting Evidence (0 or 100%)
 *    - Infrastructure & MX Spoofing Risk (0 - 100%)
 * 4. Transparent, explainable scoring breakdown with zero fabricated or hardcoded 96% defaults.
 */

export interface ThreatSignalsInput {
  visualLogoSimilarity: number;
  domainSimilarity: number;
  brandNameSimilarity: number;
  hasLoginForm: boolean;
  hasPasswordInput: boolean;
  hasActiveMxRelay: boolean;
  isBulletproofAsn: boolean;
  isNewlyRegisteredDomain: boolean;
  isSelfSignedCert: boolean;
}

export interface ThreatConfidenceResult {
  overallConfidence: number; // 0 - 100
  threatClassification: 'CRITICAL_CONFIRMED_PHISHING' | 'HIGH_SUSPECTED_IMPERSONATION' | 'MODERATE_SUSPICION' | 'LOW_OR_BENIGN';
  scoringMethod: string;
  calibratedAt: string;
  isVisualGated: boolean;
  factors: {
    name: string;
    weightPercent: number;
    pointsAwarded: number;
    rawScore: number;
    rationale: string;
  }[];
  explanation: string;
}

export class ThreatConfidenceEngine {
  public static readonly VERSION = 'Skanda-ThreatConfidence-v2.0';

  /**
   * Calculates calibrated overall threat confidence based on multi-signal corroboration.
   */
  public static evaluateThreatConfidence(signals: ThreatSignalsInput): ThreatConfidenceResult {
    const timestamp = new Date().toISOString();
    const factors: ThreatConfidenceResult['factors'] = [];

    // Factor 1: Visual Logo Match (Weight: 25%)
    // Strict Gate: If visual similarity is < 65%, there is no visual clone -> 0 points awarded.
    let logoPoints = 0;
    let logoRationale = '';
    const isVisualGated = signals.visualLogoSimilarity < 65;

    if (signals.visualLogoSimilarity >= 85) {
      logoPoints = (signals.visualLogoSimilarity / 100) * 25;
      logoRationale = `High-confidence perceptual logo clone identified (${signals.visualLogoSimilarity.toFixed(1)}%).`;
    } else if (signals.visualLogoSimilarity >= 65) {
      logoPoints = (signals.visualLogoSimilarity / 100) * 15;
      logoRationale = `Moderate visual logo resemblance (${signals.visualLogoSimilarity.toFixed(1)}%).`;
    } else {
      logoPoints = 0;
      logoRationale = `Visual disparity confirmed (${signals.visualLogoSimilarity.toFixed(1)}%). No logo match detected.`;
    }

    factors.push({
      name: 'Perceptual Logo Mimicry',
      weightPercent: 25,
      pointsAwarded: Number(logoPoints.toFixed(1)),
      rawScore: signals.visualLogoSimilarity,
      rationale: logoRationale
    });

    // Factor 2: Credential Harvesting Forms (Weight: 30%)
    let credPoints = 0;
    let credRationale = '';
    if (signals.hasPasswordInput && signals.hasLoginForm) {
      credPoints = 30;
      credRationale = 'Active credential harvesting form with password input field detected in DOM.';
    } else if (signals.hasLoginForm) {
      credPoints = 18;
      credRationale = 'Interactive login or authorization form detected without dedicated password field.';
    } else {
      credPoints = 0;
      credRationale = 'No credential harvesting forms identified on discovered web page.';
    }

    factors.push({
      name: 'Credential Harvesting Intent',
      weightPercent: 30,
      pointsAwarded: credPoints,
      rawScore: credPoints > 0 ? 100 : 0,
      rationale: credRationale
    });

    // Factor 3: Domain Mimicry & Homoglyphs (Weight: 20%)
    const domainPoints = (Math.max(0, signals.domainSimilarity) / 100) * 20;
    factors.push({
      name: 'Domain Typosquatting / Combosquatting',
      weightPercent: 20,
      pointsAwarded: Number(domainPoints.toFixed(1)),
      rawScore: signals.domainSimilarity,
      rationale: signals.domainSimilarity >= 80
        ? `Deliberate typosquatting/combosquatting target (${signals.domainSimilarity}% domain similarity).`
        : `Moderate domain similarity (${signals.domainSimilarity}%).`
    });

    // Factor 4: Brand Trademark & OCR Replication (Weight: 15%)
    const ocrPoints = (Math.max(0, signals.brandNameSimilarity) / 100) * 15;
    factors.push({
      name: 'Trademark & OCR Replication',
      weightPercent: 15,
      pointsAwarded: Number(ocrPoints.toFixed(1)),
      rawScore: signals.brandNameSimilarity,
      rationale: signals.brandNameSimilarity >= 80
        ? `Exact corporate wordmark and legal trade name identified in page headers (${signals.brandNameSimilarity}%).`
        : `Partial brand keyword occurrence (${signals.brandNameSimilarity}%).`
    });

    // Factor 5: Infrastructure & MX Spoofing Risk (Weight: 10%)
    let infraPoints = 0;
    const infraDetails: string[] = [];
    if (signals.isBulletproofAsn) {
      infraPoints += 4;
      infraDetails.push('Bulletproof/offshore hosting ASN');
    }
    if (signals.isNewlyRegisteredDomain) {
      infraPoints += 3;
      infraDetails.push('Newly registered domain (<30 days)');
    }
    if (signals.hasActiveMxRelay) {
      infraPoints += 3;
      infraDetails.push('Active spoofed MX mail relay');
    }

    factors.push({
      name: 'Infrastructure & Abuse Risk',
      weightPercent: 10,
      pointsAwarded: Math.min(10, infraPoints),
      rawScore: Math.min(100, infraPoints * 10),
      rationale: infraDetails.length > 0 ? infraDetails.join(' • ') : 'Standard commercial cloud hosting.'
    });

    // Calculate total score
    const totalPoints = factors.reduce((sum, f) => sum + f.pointsAwarded, 0);
    const overallConfidence = Math.min(100, Math.max(0, Math.round(totalPoints)));

    let threatClassification: ThreatConfidenceResult['threatClassification'] = 'LOW_OR_BENIGN';
    if (overallConfidence >= 80) {
      threatClassification = 'CRITICAL_CONFIRMED_PHISHING';
    } else if (overallConfidence >= 60) {
      threatClassification = 'HIGH_SUSPECTED_IMPERSONATION';
    } else if (overallConfidence >= 40) {
      threatClassification = 'MODERATE_SUSPICION';
    }

    const explanation = `Multi-signal risk score calibrated at ${overallConfidence}/100. ${
      isVisualGated
        ? 'Visual logo similarity was below match threshold (0 points awarded to visual vector).'
        : `Visual mimicry contributed ${logoPoints.toFixed(1)} points.`
    } Credential harvesting contributed ${credPoints} pts, Domain squatted ${domainPoints.toFixed(1)} pts.`;

    return {
      overallConfidence,
      threatClassification,
      scoringMethod: this.VERSION,
      calibratedAt: timestamp,
      isVisualGated,
      factors,
      explanation
    };
  }
}
