// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION POLICY API CLIENT
// Path: extension/lib/policy/client.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-6, WS-7)
// Communicates with the backend Policy Distribution API using device DPoP tokens.
// ============================================================================

import { ExtensionEnrollmentClient } from '../enrollment/client.js';

export const POLICY_BASE_URL = 'http://localhost:3000/api/v1/ai-guardian/policy';

export interface PolicyStatusResponse {
  tenant_id: string;
  package_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  published_at: string;
  valid_until: string;
  signature_digest: string;
}

export class ExtensionPolicyClient {
  private static baseUrl = POLICY_BASE_URL;

  public static setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  private static getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    const ctx = ExtensionEnrollmentClient.getContext();
    const headers: Record<string, string> = {
      Accept: 'application/jose, application/json',
      ...extraHeaders
    };

    if (ctx.accessToken) {
      headers['Authorization'] = `Bearer ${ctx.accessToken}`;
    }
    return headers;
  }

  /**
   * Fetches lightweight policy status document.
   */
  public static async fetchStatus(): Promise<PolicyStatusResponse | null> {
    const res = await fetch(`${this.baseUrl}/status`, {
      method: 'GET',
      headers: this.getHeaders()
    });

    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    return data;
  }

  /**
   * Fetches the current active policy package.
   * If server returns 304 Not Modified, returns null (indicating cache valid).
   */
  public static async fetchCurrentPackage(ifNoneMatch?: string): Promise<{
    rawJws?: string;
    notModified?: boolean;
    etag?: string;
    version?: number;
    sequence?: number;
  }> {
    const extraHeaders: Record<string, string> = {};
    if (ifNoneMatch) {
      extraHeaders['If-None-Match'] = ifNoneMatch;
    }

    const res = await fetch(`${this.baseUrl}/current`, {
      method: 'GET',
      headers: this.getHeaders(extraHeaders)
    });

    if (res.status === 304) {
      return { notModified: true };
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch policy: HTTP ${res.status}`);
    }

    const etag = res.headers.get('ETag') || undefined;
    const version = Number(res.headers.get('X-Skanda-Policy-Version')) || undefined;
    const sequence = Number(res.headers.get('X-Skanda-Policy-Sequence')) || undefined;

    const contentType = res.headers.get('Content-Type') || '';
    if (contentType.includes('application/jose')) {
      const rawJws = await res.text();
      return { rawJws, etag, version, sequence };
    } else {
      const json = await res.json();
      return { rawJws: json.raw_jws, etag, version: json.version, sequence: json.sequence_number };
    }
  }

  /**
   * Acknowledges successful policy activation or failure.
   */
  public static async acknowledge(params: {
    packageId: string;
    version: number;
    sequenceNumber: number;
    manifestEpoch: number;
    status: 'ACTIVATED' | 'FAILED';
    errorCode?: string;
    errorMessage?: string;
  }): Promise<boolean> {
    const res = await fetch(`${this.baseUrl}/acknowledge`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        package_id: params.packageId,
        policy_version: params.version,
        sequence_number: params.sequenceNumber,
        manifest_epoch: params.manifestEpoch,
        status: params.status,
        error_code: params.errorCode ?? null,
        error_message: params.errorMessage ?? null
      })
    });

    return res.ok;
  }
}
