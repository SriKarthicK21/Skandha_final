import type { Finding, Severity } from './types';

const patterns: Array<{category:string;severity:Severity;label:string;regex:RegExp;confidence:number}> = [
  {category:'private_key',severity:'critical',label:'Private key material',regex:/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,confidence:0.99},
  {category:'api_key',severity:'critical',label:'API token / secret',regex:/\b(?:sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{20,})\b/g,confidence:0.96},
  {category:'credential',severity:'critical',label:'Password or credential assignment',regex:/\b(?:password|passwd|pwd|client_secret|refresh_token)\s*[:=]\s*["']?[^\s"']{6,}/gi,confidence:0.93},
  {category:'payment_card',severity:'critical',label:'Possible payment card number',regex:/\b(?:\d[ -]*?){13,19}\b/g,confidence:0.70},
  {category:'aadhaar',severity:'high',label:'Possible Aadhaar number',regex:/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g,confidence:0.70},
  {category:'pan',severity:'high',label:'Possible PAN identifier',regex:/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,confidence:0.80},
  {category:'email',severity:'low',label:'Email address',regex:/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,confidence:0.99},
  {category:'internal_confidential',severity:'high',label:'Confidentiality marking',regex:/\b(?:STRICTLY CONFIDENTIAL|COMPANY CONFIDENTIAL|INTERNAL ONLY|RESTRICTED INFORMATION)\b/gi,confidence:0.95},
  {category:'bank_account',severity:'high',label:'Possible bank account / UPI reference',regex:/\b(?:account(?: number)?|bank account|a\/c)\s*[:#-]?\s*\d{9,18}\b|\b[A-Za-z0-9._-]{2,}@(oksbi|okaxis|okhdfcbank|okicici|ybl|ibl|paytm|upi|apl|axl)\b/gi,confidence:0.90}
];

function luhn(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0; let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (doubleDigit) { n *= 2; if (n > 9) n -= 9; }
    sum += n; doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function scanText(text: string): Finding[] {
  const findings: Finding[] = [];
  for (const p of patterns) {
    const matches = [...text.matchAll(new RegExp(p.regex.source, p.regex.flags))];
    if (!matches.length) continue;
    let count = matches.length;
    if (p.category === 'payment_card') count = matches.filter(m => luhn(m[0])).length;
    if (p.category === 'payment_card' && count === 0) continue;
    findings.push({category:p.category,severity:p.severity,label:p.label,confidence:p.confidence,count});
  }
  return findings;
}

export function scoreFindings(findings: Finding[]): number {
  const weights: Record<Severity,number> = {low:8,medium:18,high:30,critical:45};
  return Math.min(100, findings.reduce((s,f)=>s+Math.round(weights[f.severity]*f.confidence*Math.min(f.count,3)),0));
}

export function redactText(text: string): string {
  let output = text;
  output = output.replace(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, '[PRIVATE_KEY_REDACTED]');
  output = output.replace(/\b(?:sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{20,})\b/g, '[API_KEY_REDACTED]');
  output = output.replace(/\b(?:password|passwd|pwd|client_secret|refresh_token)\s*[:=]\s*["']?[^\s"']{6,}/gi, '[CREDENTIAL_REDACTED]');
  output = output.replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, '[PAN_REDACTED]');
  output = output.replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, '[AADHAAR_REDACTED]');
  output = output.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL_REDACTED]');
  return output;
}
