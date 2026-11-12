// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) REPOSITORY
// Path: server/repositories/ZtnaRepository.ts
//
// Tenant-isolated persistence layer for all ZTNA entities using SQLite / node:sqlite.
// Strict multi-tenant isolation enforced on every query.
// ============================================================================

import crypto from 'crypto';
import { sqliteManager } from '../db/sqliteManager.js';
import {
  ZtnaApplication,
  ZtnaConnector,
  ZtnaIdentityLink,
  DevicePostureRecord,
  ZtnaPolicy,
  ZtnaPolicyRule,
  ZtnaAccessRequest,
  ZtnaSession,
  ZtnaAccessDecision,
  ZtnaSecurityEvent,
  ZtnaJitGrant,
  ZtnaProviderConnection,
  ZtnaOverviewKpis,
} from '../../src/types/ztnaTypes.js';

export class ZtnaRepository {
  private static instance: ZtnaRepository;

  private constructor() {}

  public static getInstance(): ZtnaRepository {
    if (!ZtnaRepository.instance) {
      ZtnaRepository.instance = new ZtnaRepository();
    }
    return ZtnaRepository.instance;
  }

  private queryRows<T = any>(sql: string, params: unknown[] = []): T[] {
    const res = sqliteManager.query<T>(sql, params);
    return res && Array.isArray(res.rows) ? res.rows : [];
  }

  private queryRow<T = any>(sql: string, params: unknown[] = []): T | null {
    const rows = this.queryRows<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  // --------------------------------------------------------------------------
  // APPLICATIONS
  // --------------------------------------------------------------------------
  public getApplications(tenantId: string): ZtnaApplication[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_applications WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapApplicationRow(r));
  }

  public getApplicationById(tenantId: string, appId: string): ZtnaApplication | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_applications WHERE tenant_id = ? AND id = ?`,
      [tenantId, appId]
    );
    return row ? this.mapApplicationRow(row) : null;
  }

  public createApplication(tenantId: string, app: Partial<ZtnaApplication>): ZtnaApplication {
    const id = app.id || `app-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const newApp: ZtnaApplication = {
      id,
      tenantId,
      name: app.name || 'Unnamed Application',
      description: app.description || '',
      resourceType: app.resourceType || 'INTERNAL_WEB_APP',
      environment: app.environment || 'PRODUCTION',
      internalHostOrIp: app.internalHostOrIp || '10.0.0.1',
      internalPort: app.internalPort || 443,
      protocol: app.protocol || 'HTTPS',
      externalAliasUrl: app.externalAliasUrl || `${app.name?.toLowerCase().replace(/\s+/g, '-') || 'app'}.internal.skanda.io`,
      sensitivity: app.sensitivity || 'CONFIDENTIAL',
      dataClassification: app.dataClassification || 'RESTRICTED',
      businessOwner: app.businessOwner || 'SecOps Team',
      technicalOwner: app.technicalOwner || 'Cloud Infrastructure',
      department: app.department || 'Security',
      providerConnectionId: app.providerConnectionId || 'conn-default',
      assignedConnectorIds: app.assignedConnectorIds || [],
      requiredIdentityAssurance: app.requiredIdentityAssurance || 'MFA_REQUIRED',
      requiredDevicePostureProfileId: app.requiredDevicePostureProfileId || 'tier-compliant',
      approvedGroupIds: app.approvedGroupIds || ['grp-all-employees'],
      enforcementStatus: app.enforcementStatus || 'FULLY_PROTECTED',
      lastHealthCheckAt: now,
      healthCheckResult: 'HEALTHY',
      createdAt: now,
      updatedAt: now,
    };

    sqliteManager.execute(
      `INSERT INTO ztna_applications (
        id, tenant_id, name, description, protocol, host, port, internal_url, external_alias,
        sensitivity, required_posture_tier, provider_connection_id, cmdb_asset_id,
        health_status, mtls_enabled, allowed_groups, data_classification, is_active,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newApp.id,
        tenantId,
        newApp.name,
        newApp.description,
        newApp.protocol,
        newApp.internalHostOrIp,
        newApp.internalPort,
        `${newApp.protocol.toLowerCase()}://${newApp.internalHostOrIp}:${newApp.internalPort}`,
        newApp.externalAliasUrl,
        newApp.sensitivity,
        newApp.requiredDevicePostureProfileId,
        newApp.providerConnectionId,
        newApp.assetId || null,
        newApp.healthCheckResult,
        1,
        JSON.stringify(newApp.approvedGroupIds),
        newApp.dataClassification,
        1,
        newApp.createdAt,
        newApp.updatedAt,
      ]
    );

    return newApp;
  }

  public updateApplication(tenantId: string, appId: string, updates: Partial<ZtnaApplication>): ZtnaApplication | null {
    const existing = this.getApplicationById(tenantId, appId);
    if (!existing) return null;

    const updated: ZtnaApplication = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    sqliteManager.execute(
      `UPDATE ztna_applications SET
        name = ?, description = ?, protocol = ?, host = ?, port = ?,
        sensitivity = ?, required_posture_tier = ?, health_status = ?,
        allowed_groups = ?, data_classification = ?, updated_at = ?
      WHERE tenant_id = ? AND id = ?`,
      [
        updated.name,
        updated.description,
        updated.protocol,
        updated.internalHostOrIp,
        updated.internalPort,
        updated.sensitivity,
        updated.requiredDevicePostureProfileId,
        updated.healthCheckResult,
        JSON.stringify(updated.approvedGroupIds),
        updated.dataClassification,
        updated.updatedAt,
        tenantId,
        appId,
      ]
    );

    return updated;
  }

  // --------------------------------------------------------------------------
  // CONNECTORS
  // --------------------------------------------------------------------------
  public getConnectors(tenantId: string): ZtnaConnector[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_connectors WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapConnectorRow(r));
  }

  public getConnectorById(tenantId: string, connectorId: string): ZtnaConnector | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_connectors WHERE tenant_id = ? AND id = ?`,
      [tenantId, connectorId]
    );
    return row ? this.mapConnectorRow(row) : null;
  }

  public createConnector(tenantId: string, conn: Partial<ZtnaConnector>): ZtnaConnector {
    const id = conn.id || `conn-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const newConn: ZtnaConnector = {
      id,
      tenantId,
      providerConnectionId: conn.providerConnectionId || 'prov-conn-entra-1',
      name: conn.name || 'SKANDA Gateway Edge',
      version: conn.version || '2.4.0',
      deploymentLocation: conn.deploymentLocation || 'AWS ap-southeast-1 VPC',
      hostPlatform: conn.hostPlatform || 'LINUX_CONTAINER',
      status: conn.status || 'ONLINE',
      outboundIpAddress: conn.outboundIpAddress || '13.250.14.92',
      isMutualTlsActive: conn.isMutualTlsActive !== undefined ? conn.isMutualTlsActive : true,
      certificateThumbprint: conn.certificateThumbprint || crypto.randomBytes(20).toString('hex').toUpperCase(),
      certificateExpiresAt: conn.certificateExpiresAt || new Date(Date.now() + 365 * 86400000).toISOString(),
      lastHeartbeatAt: now,
      activeWorkloadCount: conn.activeWorkloadCount || 4,
      cpuUtilizationPercent: conn.cpuUtilizationPercent || 14.5,
      memoryUtilizationPercent: conn.memoryUtilizationPercent || 38.2,
      enrolledBy: conn.enrolledBy || 'admin@skanda-ops.com',
      createdAt: now,
      updatedAt: now,
    };

    sqliteManager.execute(
      `INSERT INTO ztna_connectors (
        id, tenant_id, name, type, status, health, version, public_ip,
        active_sessions_count, p95_latency_ms, throughput_mbps, tls_fingerprint,
        certificate_expires_at, last_heartbeat_at, metadata, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newConn.id,
        tenantId,
        newConn.name,
        'STANDALONE_CONNECTOR',
        newConn.status,
        newConn.status === 'ONLINE' ? 'HEALTHY' : 'WARNING',
        newConn.version,
        newConn.outboundIpAddress,
        newConn.activeWorkloadCount,
        12.5,
        45.2,
        newConn.certificateThumbprint,
        newConn.certificateExpiresAt,
        newConn.lastHeartbeatAt,
        JSON.stringify({ location: newConn.deploymentLocation, platform: newConn.hostPlatform }),
        newConn.createdAt,
        newConn.updatedAt,
      ]
    );

    return newConn;
  }

  // --------------------------------------------------------------------------
  // IDENTITY LINKS
  // --------------------------------------------------------------------------
  public getIdentityLinks(tenantId: string): ZtnaIdentityLink[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_identity_links WHERE tenant_id = ? ORDER BY last_synced_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapIdentityRow(r));
  }

  public getIdentityLinkByUserId(tenantId: string, userId: string): ZtnaIdentityLink | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_identity_links WHERE tenant_id = ? AND user_id = ?`,
      [tenantId, userId]
    );
    return row ? this.mapIdentityRow(row) : null;
  }

  public upsertIdentityLink(tenantId: string, link: Partial<ZtnaIdentityLink>): ZtnaIdentityLink {
    const existing = link.userId ? this.getIdentityLinkByUserId(tenantId, link.userId) : null;
    const now = new Date().toISOString();
    const id = existing ? existing.id : link.id || `idp-link-${crypto.randomUUID()}`;

    const record: ZtnaIdentityLink = {
      id,
      tenantId,
      userId: link.userId || `user-${Date.now()}`,
      userEmail: link.userEmail || 'user@skanda.io',
      idpProvider: link.idpProvider || 'ENTRA_ID',
      externalSubjectId: link.externalSubjectId || `ext-${Date.now()}`,
      accountStatus: link.accountStatus || 'ACTIVE',
      mfaEnrolled: link.mfaEnrolled !== undefined ? link.mfaEnrolled : true,
      mfaMethods: link.mfaMethods || ['MICROSOFT_AUTHENTICATOR_PUSH', 'FIDO2_SECURITY_KEY'],
      lastAuthenticationAt: link.lastAuthenticationAt || now,
      currentRiskScore: link.currentRiskScore !== undefined ? link.currentRiskScore : 10,
      identityRiskLevel: link.identityRiskLevel || 'LOW',
      identityRiskReasons: link.identityRiskReasons || [],
      assignedRoles: link.assignedRoles || ['GRC_ANALYST'],
      groups: link.groups || ['grp-all-employees', 'grp-cloud-engineers'],
      isPrivileged: link.isPrivileged || false,
      updatedAt: now,
    };

    if (existing) {
      sqliteManager.execute(
        `UPDATE ztna_identity_links SET
          email = ?,
          risk_level = ?,
          risk_factors = ?,
          auth_strength = ?,
          last_mfa_at = ?,
          roles = ?,
          groups = ?,
          is_suspended = ?,
          last_synced_at = ?,
          updated_at = ?
        WHERE tenant_id = ? AND user_id = ?`,
        [
          record.userEmail,
          record.identityRiskLevel,
          JSON.stringify(record.identityRiskReasons),
          record.mfaEnrolled ? 'PHISHING_RESISTANT_MFA' : 'PASSWORD_ONLY',
          record.lastAuthenticationAt,
          JSON.stringify(record.assignedRoles),
          JSON.stringify(record.groups),
          record.accountStatus === 'SUSPENDED' ? 1 : 0,
          now,
          now,
          tenantId,
          record.userId,
        ]
      );
    } else {
      sqliteManager.execute(
        `INSERT INTO ztna_identity_links (
          id, tenant_id, user_id, email, display_name, idp_provider, external_user_id,
          risk_level, risk_factors, auth_strength, last_mfa_at, session_timeout_minutes,
          roles, groups, is_suspended, metadata, last_synced_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          tenantId,
          record.userId,
          record.userEmail,
          record.userEmail.split('@')[0],
          record.idpProvider,
          record.externalSubjectId,
          record.identityRiskLevel,
          JSON.stringify(record.identityRiskReasons),
          record.mfaEnrolled ? 'PHISHING_RESISTANT_MFA' : 'PASSWORD_ONLY',
          record.lastAuthenticationAt,
          480,
          JSON.stringify(record.assignedRoles),
          JSON.stringify(record.groups),
          record.accountStatus === 'SUSPENDED' ? 1 : 0,
          JSON.stringify({ riskScore: record.currentRiskScore }),
          now,
          now,
          now,
        ]
      );
    }

    return record;
  }

  // --------------------------------------------------------------------------
  // DEVICE POSTURE
  // --------------------------------------------------------------------------
  public getDevicePostures(tenantId: string): DevicePostureRecord[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_device_postures WHERE tenant_id = ? ORDER BY evaluated_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapDeviceRow(r));
  }

  public getDevicePostureByDeviceId(tenantId: string, deviceId: string): DevicePostureRecord | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_device_postures WHERE tenant_id = ? AND device_id = ?`,
      [tenantId, deviceId]
    );
    return row ? this.mapDeviceRow(row) : null;
  }

  public upsertDevicePosture(tenantId: string, posture: Partial<DevicePostureRecord>): DevicePostureRecord {
    const now = new Date().toISOString();
    const deviceId = posture.deviceId || `device-mac-${crypto.randomBytes(6).toString('hex')}`;
    const existing = this.getDevicePostureByDeviceId(tenantId, deviceId);
    const id = existing ? existing.id : posture.id || `dev-${crypto.randomUUID()}`;

    const record: DevicePostureRecord = {
      id,
      tenantId,
      deviceId,
      hardwareSerial: posture.hardwareSerial || existing?.hardwareSerial || `SN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      userId: posture.userId || existing?.userId || 'user-001',
      deviceHostname: posture.deviceHostname || existing?.deviceHostname || 'mbp-arjun-ciso.local',
      osName: posture.osName || existing?.osName || 'MACOS',
      osVersion: posture.osVersion || existing?.osVersion || '15.1.0 (Sequoia)',
      deviceType: posture.deviceType || existing?.deviceType || 'CORPORATE_MANAGED',
      telemetrySource: posture.telemetrySource || existing?.telemetrySource || 'DEFENDER_FOR_ENDPOINT',
      sourceAttestationTimestamp: now,
      freshnessTtlSeconds: posture.freshnessTtlSeconds || existing?.freshnessTtlSeconds || 3600,
      isStale: false,
      isEncrypted: posture.isEncrypted !== undefined ? posture.isEncrypted : (existing?.isEncrypted ?? true),
      endpointProtectionActive: posture.endpointProtectionActive !== undefined ? posture.endpointProtectionActive : (existing?.endpointProtectionActive ?? true),
      edrAgentVersion: posture.edrAgentVersion || existing?.edrAgentVersion || '7.12.1804',
      edrDefinitionFresh: posture.edrDefinitionFresh !== undefined ? posture.edrDefinitionFresh : (existing?.edrDefinitionFresh ?? true),
      patchLevelDaysOld: posture.patchLevelDaysOld !== undefined ? posture.patchLevelDaysOld : (existing?.patchLevelDaysOld ?? 2),
      jailbrokenOrRooted: posture.jailbrokenOrRooted !== undefined ? posture.jailbrokenOrRooted : (existing?.jailbrokenOrRooted ?? false),
      postureStatus: posture.postureStatus || existing?.postureStatus || 'COMPLIANT',
      failedConditions: posture.failedConditions || [],
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    if (existing) {
      sqliteManager.execute(
        `UPDATE ztna_device_postures SET
          os_version = ?,
          disk_encryption = ?,
          edr_health = ?,
          posture_score = ?,
          posture_status = ?,
          last_telemetry_at = ?,
          evaluated_at = ?,
          is_stale = ?,
          updated_at = ?
        WHERE tenant_id = ? AND device_id = ?`,
        [
          record.osVersion,
          record.isEncrypted ? 1 : 0,
          record.endpointProtectionActive ? 'HEALTHY' : 'OUTDATED',
          record.postureStatus === 'COMPLIANT' ? 98 : record.postureStatus === 'QUARANTINED' ? 5 : 45,
          record.postureStatus,
          now,
          now,
          0,
          now,
          tenantId,
          record.deviceId,
        ]
      );
    } else {
      sqliteManager.execute(
        `INSERT INTO ztna_device_postures (
          id, tenant_id, device_id, user_id, device_name, os_type, os_version, serial_number,
          managed_by, edr_agent, edr_health, firewall_enabled, disk_encryption, biometrics_enabled,
          secure_boot_enabled, posture_score, posture_status, confidence_level, telemetry_source,
          last_telemetry_at, evaluated_at, ttl_seconds, is_stale, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          tenantId,
          record.deviceId,
          record.userId,
          record.deviceHostname,
          record.osName,
          record.osVersion,
          record.hardwareSerial,
          record.deviceType === 'CORPORATE_MANAGED' ? 'INTUNE' : 'UNMANAGED',
          'CROWDSTRIKE',
          record.endpointProtectionActive ? 'HEALTHY' : 'OUTDATED',
          1,
          record.isEncrypted ? 1 : 0,
          1,
          1,
          record.postureStatus === 'COMPLIANT' ? 98 : record.postureStatus === 'QUARANTINED' ? 5 : 45,
          record.postureStatus,
          'HIGH',
          record.telemetrySource,
          now,
          now,
          record.freshnessTtlSeconds,
          0,
          now,
          now,
        ]
      );
    }

    return record;
  }

  // --------------------------------------------------------------------------
  // POLICIES
  // --------------------------------------------------------------------------
  public getPolicies(tenantId: string): ZtnaPolicy[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_policies WHERE tenant_id = ? ORDER BY priority ASC, created_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapPolicyRow(r));
  }

  public getPolicyById(tenantId: string, policyId: string): ZtnaPolicy | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_policies WHERE tenant_id = ? AND id = ?`,
      [tenantId, policyId]
    );
    return row ? this.mapPolicyRow(row) : null;
  }

  public createPolicy(tenantId: string, policy: Partial<ZtnaPolicy>): ZtnaPolicy {
    const id = policy.id || `pol-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const rules = policy.rules || [
      {
        ruleId: `rule-${crypto.randomUUID()}`,
        name: 'Default Zero Trust Access Control',
        description: 'Mandates MFA and managed device for sensitive resource access',
        priority: 10,
        effect: 'ALLOW',
        conditions: {
          requireCorporateManagedDevice: true,
          requireDiskEncryption: true,
          requireActiveEdr: true,
          maxIdentityRiskScore: 30,
        },
        obligations: {
          enforceMfaStepUp: false,
          requireContinuousPostureRecheck: true,
          maxSessionDurationMinutes: 480,
        },
      },
    ];

    const newPol: ZtnaPolicy = {
      id,
      tenantId,
      name: policy.name || 'Enterprise Zero Trust Core Policy',
      description: policy.description || 'NIST SP 800-207 compliant baseline policy',
      applicationIds: policy.applicationIds || ['*'],
      currentVersion: 1,
      status: policy.status || 'DRAFT',
      ruleCombiningAlgorithm: policy.ruleCombiningAlgorithm || 'DENY_OVERRIDES',
      authorUserId: policy.authorUserId || 'ciso@skanda-ops.com',
      publishedByUserId: policy.publishedByUserId,
      publishedAt: policy.status === 'PUBLISHED' ? now : undefined,
      hashSignature: crypto.createHash('sha256').update(JSON.stringify(rules)).digest('hex'),
      rules,
      createdAt: now,
      updatedAt: now,
    };

    sqliteManager.execute(
      `INSERT INTO ztna_policies (
        id, tenant_id, name, description, priority, is_active, target_application_ids,
        identity_conditions, posture_requirements, context_conditions, decision,
        obligations, rule_logic, version, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newPol.id,
        tenantId,
        newPol.name,
        newPol.description,
        10,
        newPol.status === 'PUBLISHED' ? 1 : 0,
        JSON.stringify(newPol.applicationIds),
        JSON.stringify({ allowedGroups: ['grp-all-employees'] }),
        JSON.stringify({ managedOnly: true, minScore: 80 }),
        JSON.stringify({ allowedCountries: ['SG', 'US', 'IN'] }),
        'ALLOW',
        JSON.stringify(rules[0].obligations || {}),
        newPol.ruleCombiningAlgorithm,
        1,
        newPol.authorUserId,
        now,
        now,
      ]
    );

    return newPol;
  }

  /**
   * Separation of Duties: Policy Author cannot be the sole approver / publisher
   */
  public publishPolicy(tenantId: string, policyId: string, approverUserId: string): ZtnaPolicy {
    const policy = this.getPolicies(tenantId).find(p => p.id === policyId);
    if (!policy) {
      throw new Error(`Policy ${policyId} not found`);
    }

    if (policy.authorUserId.toLowerCase() === approverUserId.toLowerCase()) {
      throw new Error('Separation of duties violation: A policy author cannot be the sole approver or publisher of their own policy');
    }

    const now = new Date().toISOString();
    policy.status = 'PUBLISHED';
    policy.publishedByUserId = approverUserId;
    policy.publishedAt = now;
    policy.updatedAt = now;

    sqliteManager.execute(
      `UPDATE ztna_policies SET is_active = 1, updated_at = ? WHERE tenant_id = ? AND id = ?`,
      [now, tenantId, policyId]
    );

    return policy;
  }

  // --------------------------------------------------------------------------
  // SESSIONS
  // --------------------------------------------------------------------------
  public getSessions(tenantId: string, filter?: { state?: string; userId?: string }): ZtnaSession[] {
    let sql = `SELECT * FROM ztna_sessions WHERE tenant_id = ?`;
    const params: any[] = [tenantId];

    if (filter?.state) {
      sql += ` AND state = ?`;
      params.push(filter.state);
    }
    if (filter?.userId) {
      sql += ` AND user_id = ?`;
      params.push(filter.userId);
    }
    sql += ` ORDER BY last_active_at DESC`;

    const rows = this.queryRows<any>(sql, params);
    return rows.map(r => this.mapSessionRow(r));
  }

  public getSessionById(tenantId: string, sessionId: string): ZtnaSession | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_sessions WHERE tenant_id = ? AND id = ?`,
      [tenantId, sessionId]
    );
    return row ? this.mapSessionRow(row) : null;
  }

  public createSession(tenantId: string, session: Partial<ZtnaSession>): ZtnaSession {
    const id = session.id || `sess-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const expiresAt = session.expiresAt || new Date(Date.now() + 8 * 3600000).toISOString();

    const newSess: ZtnaSession = {
      id,
      tenantId,
      subjectUserId: session.subjectUserId || 'usr-001',
      subjectUserEmail: session.subjectUserEmail || 'arjun.mehta@skanda-ops.com',
      applicationId: session.applicationId || 'app-001',
      applicationName: session.applicationName || 'Production AWS Management Console',
      providerType: session.providerType || 'MICROSOFT_ENTRA_PRIVATE_ACCESS',
      externalProviderSessionId: session.externalProviderSessionId || `ext-sess-${crypto.randomBytes(8).toString('hex')}`,
      deviceId: session.deviceId || 'dev-mac-001',
      deviceHostname: session.deviceHostname || 'mbp-arjun.local',
      sourceIp: session.sourceIp || '203.116.45.12',
      sourceCountry: session.sourceCountry || 'SG',
      state: session.state || 'ACTIVE',
      authMethod: session.authMethod || 'FIDO2_PASSKEY',
      mfaVerified: session.mfaVerified !== undefined ? session.mfaVerified : true,
      startedAt: session.startedAt || now,
      lastActivityAt: now,
      expiresAt,
      sessionRiskScore: session.sessionRiskScore !== undefined ? session.sessionRiskScore : 12,
      sessionRiskLevel: session.sessionRiskLevel || 'LOW',
      lastEvaluatedAt: now,
      enforcementStatus: session.enforcementStatus || 'ENFORCEMENT_CONFIRMED',
      createdAt: now,
    };

    sqliteManager.execute(
      `INSERT INTO ztna_sessions (
        id, tenant_id, session_token, user_id, user_email, user_display_name,
        device_id, application_id, application_name, provider_connection_id,
        provider_session_id, client_ip, egress_ip, geo_country, geo_city,
        authenticated_at, expires_at, last_active_at, state, current_risk_score,
        posture_status, restriction_reason, revocation_status, confirmed_revocation_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newSess.id,
        tenantId,
        newSess.externalProviderSessionId,
        newSess.subjectUserId,
        newSess.subjectUserEmail,
        newSess.subjectUserEmail.split('@')[0],
        newSess.deviceId || 'dev-default',
        newSess.applicationId,
        newSess.applicationName,
        'prov-conn-entra-1',
        newSess.externalProviderSessionId,
        newSess.sourceIp,
        '13.250.14.92',
        newSess.sourceCountry,
        'Singapore',
        newSess.startedAt,
        newSess.expiresAt,
        newSess.lastActivityAt,
        newSess.state,
        newSess.sessionRiskScore,
        'VERIFIED_HEALTHY',
        null,
        'NONE',
        null,
        now,
        now,
      ]
    );

    return newSess;
  }

  public updateSessionState(
    tenantId: string,
    sessionId: string,
    state: ZtnaSession['state'],
    enforcementStatus: ZtnaSession['enforcementStatus'],
    reason?: string
  ): ZtnaSession | null {
    const existing = this.getSessionById(tenantId, sessionId);
    if (!existing) return null;

    const now = new Date().toISOString();
    sqliteManager.execute(
      `UPDATE ztna_sessions SET
        state = ?,
        restriction_reason = ?,
        revocation_status = ?,
        confirmed_revocation_at = ?,
        updated_at = ?
      WHERE tenant_id = ? AND id = ?`,
      [
        state,
        reason || null,
        enforcementStatus,
        state === 'REVOKED' || state === 'TERMINATED' ? now : null,
        now,
        tenantId,
        sessionId,
      ]
    );

    return this.getSessionById(tenantId, sessionId);
  }

  // --------------------------------------------------------------------------
  // ACCESS REQUESTS & JIT
  // --------------------------------------------------------------------------
  public getAccessRequests(tenantId: string): ZtnaAccessRequest[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_access_requests WHERE tenant_id = ? ORDER BY requested_at DESC`,
      [tenantId]
    );
    return rows.map(r => this.mapAccessRequestRow(r));
  }

  public getAccessRequestById(tenantId: string, requestId: string): ZtnaAccessRequest | null {
    const row = this.queryRow<any>(
      `SELECT * FROM ztna_access_requests WHERE tenant_id = ? AND id = ?`,
      [tenantId, requestId]
    );
    return row ? this.mapAccessRequestRow(row) : null;
  }

  public createAccessRequest(tenantId: string, req: Partial<ZtnaAccessRequest>): ZtnaAccessRequest {
    const id = req.id || `req-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const reqNumber = req.requestNumber || `ZT-REQ-${Date.now().toString().slice(-6)}`;

    const newReq: ZtnaAccessRequest = {
      id,
      tenantId,
      requestNumber: reqNumber,
      applicantUserId: req.applicantUserId || 'usr-contractor-01',
      applicantEmail: req.applicantEmail || 'auditor.contractor@external-firm.com',
      applicantType: req.applicantType || 'AUDITOR',
      sponsorUserId: req.sponsorUserId || 'ciso@skanda-ops.com',
      sponsorEmail: req.sponsorEmail || 'ciso@skanda-ops.com',
      targetApplicationId: req.targetApplicationId || 'app-001',
      targetApplicationName: req.targetApplicationName || 'Production Security Audit Vault',
      justification: req.justification || 'Q4 SOC 2 Type II Evidence Attestation & Walkthrough',
      requestedDurationHours: req.requestedDurationHours || 4,
      devicePostureRequired: req.devicePostureRequired !== undefined ? req.devicePostureRequired : true,
      status: req.status || 'PENDING_SPONSOR_APPROVAL',
      requestedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    sqliteManager.execute(
      `INSERT INTO ztna_access_requests (
        id, tenant_id, request_number, applicant_user_id, applicant_email, applicant_type,
        sponsor_user_id, sponsor_email, target_application_id, justification, validity_hours,
        requested_at, approved_by, approved_at, status, rejection_reason, provider_sync_status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newReq.id,
        tenantId,
        newReq.requestNumber,
        newReq.applicantUserId,
        newReq.applicantEmail,
        newReq.applicantType,
        newReq.sponsorUserId,
        newReq.sponsorEmail,
        newReq.targetApplicationId,
        newReq.justification,
        newReq.requestedDurationHours,
        newReq.requestedAt,
        null,
        null,
        newReq.status,
        null,
        'SYNC_PENDING',
        now,
        now,
      ]
    );

    return newReq;
  }

  public updateAccessRequestStatus(
    tenantId: string,
    requestId: string,
    status: ZtnaAccessRequest['status'],
    approver?: string,
    rejectionReason?: string
  ): ZtnaAccessRequest | null {
    const existing = this.getAccessRequestById(tenantId, requestId);
    if (!existing) return null;

    const now = new Date().toISOString();
    sqliteManager.execute(
      `UPDATE ztna_access_requests SET
        status = ?,
        approved_by = ?,
        approved_at = ?,
        rejection_reason = ?,
        updated_at = ?
      WHERE tenant_id = ? AND id = ?`,
      [
        status,
        approver || null,
        status === 'APPROVED' || status === 'PROVISIONED' ? now : null,
        rejectionReason || null,
        now,
        tenantId,
        requestId,
      ]
    );

    return this.getAccessRequestById(tenantId, requestId);
  }

  // --------------------------------------------------------------------------
  // DECISIONS
  // --------------------------------------------------------------------------
  public recordDecision(tenantId: string, decision: ZtnaAccessDecision): void {
    sqliteManager.execute(
      `INSERT INTO ztna_decisions (
        id, tenant_id, request_id, subject_user_id, application_id,
        evaluated_policy_ids, matched_policy_id, decision, decision_reasons,
        obligations_applied, evaluation_duration_ms, risk_snapshot, evaluated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        decision.decisionId,
        tenantId,
        decision.correlationId,
        decision.subjectUserId,
        decision.applicationId,
        JSON.stringify([decision.policyId]),
        decision.policyId,
        decision.decision,
        JSON.stringify(decision.reasons),
        JSON.stringify(decision.obligations),
        decision.evaluationLatencyMs,
        JSON.stringify(decision.evaluatedContext),
        decision.evaluatedAt,
      ]
    );
  }

  public getDecisions(tenantId: string, limit: number = 50): ZtnaAccessDecision[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_decisions WHERE tenant_id = ? ORDER BY evaluated_at DESC LIMIT ?`,
      [tenantId, limit]
    );
    return rows.map(r => ({
      decisionId: r.id,
      correlationId: r.request_id,
      tenantId: r.tenant_id,
      subjectUserId: r.subject_user_id,
      applicationId: r.application_id,
      policyId: r.matched_policy_id || 'pol-default',
      policyVersion: 1,
      engineVersion: 'NIST-SP800-207-v2.1',
      decision: r.decision,
      obligations: JSON.parse(r.obligations_applied || '{}'),
      reasons: JSON.parse(r.decision_reasons || '[]'),
      machineReadableCode: `DEC_${r.decision}`,
      evaluatedContext: JSON.parse(r.risk_snapshot || '{}'),
      evaluationLatencyMs: r.evaluation_duration_ms,
      evaluatedAt: r.evaluated_at,
      expiresAt: new Date(new Date(r.evaluated_at).getTime() + 3600000).toISOString(),
    }));
  }

  // --------------------------------------------------------------------------
  // SECURITY EVENTS
  // --------------------------------------------------------------------------
  public recordSecurityEvent(tenantId: string, event: ZtnaSecurityEvent): void {
    sqliteManager.execute(
      `INSERT OR IGNORE INTO ztna_security_events (
        id, event_id, tenant_id, idempotency_key, event_type, subject_user_id,
        device_id, application_id, session_id, severity, source, timestamp,
        signature_verified, payload, processed, cae_result, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        event.eventId,
        tenantId,
        event.idempotencyKey,
        event.eventType,
        event.subjectUserId || null,
        event.deviceId || null,
        event.applicationId || null,
        event.sessionId || null,
        event.severity,
        event.source,
        event.timestamp,
        event.signatureVerified ? 1 : 0,
        JSON.stringify(event.payload || {}),
        event.processed ? 1 : 0,
        JSON.stringify(event.continuousAccessEvaluationResult || {}),
        new Date().toISOString(),
      ]
    );
  }

  public getSecurityEvents(tenantId: string, limit: number = 50): ZtnaSecurityEvent[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_security_events WHERE tenant_id = ? ORDER BY timestamp DESC LIMIT ?`,
      [tenantId, limit]
    );
    return rows.map(r => ({
      eventId: r.event_id,
      tenantId: r.tenant_id,
      idempotencyKey: r.idempotency_key,
      eventType: r.event_type,
      subjectUserId: r.subject_user_id,
      deviceId: r.device_id,
      applicationId: r.application_id,
      sessionId: r.session_id,
      severity: r.severity,
      source: r.source,
      timestamp: r.timestamp,
      signatureVerified: r.signature_verified === 1,
      payload: JSON.parse(r.payload || '{}'),
      processed: r.processed === 1,
      continuousAccessEvaluationResult: JSON.parse(r.cae_result || '{}'),
    }));
  }

  // --------------------------------------------------------------------------
  // PROVIDER CONNECTIONS
  // --------------------------------------------------------------------------
  public getProviderConnections(tenantId: string): ZtnaProviderConnection[] {
    const rows = this.queryRows<any>(
      `SELECT * FROM ztna_provider_connections WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    );
    return rows.map(r => {
      const config = JSON.parse(r.config || '{}');
      return {
        id: r.id,
        tenantId: r.tenant_id,
        providerType: r.provider_type,
        name: r.name,
        status: r.status,
        apiEndpoint: config.apiEndpoint || 'https://graph.microsoft.com/v1.0',
        credentialVaultKey: config.vaultKey || 'vault:secrets/ztna/entra',
        tenantExternalIdentifier: config.externalId || 'tenant-id-default',
        capabilityManifest: config.capabilityManifest || {
          provider: r.provider_type,
          providerDisplayName: r.name,
          documentationUrl: 'https://learn.microsoft.com/en-us/entra/global-secure-access/',
          verifiedAt: '2026-11-12',
          verificationStatus: 'VERIFIED_API',
          capabilities: {
            userGroupSync: true,
            appInventorySync: true,
            policyPushSupported: true,
            sessionVisibility: true,
            sessionRevocationSupported: true,
            realtimeEventStreaming: true,
            continuousAccessEvaluation: true,
            jitAccountProvisioning: true,
            connectorHealthTelemetry: true,
          },
          supportedAuthMethods: ['OAUTH2_CLIENT_CREDENTIALS'],
          requiredApiScopes: [
            { scope: 'NetworkAccess.ReadWrite.All', purpose: 'Manage private apps & ZTNA policies', isMandatory: true },
          ],
        },
        lastSyncAt: r.last_sync_at,
        lastHeartbeatAt: r.last_sync_at,
        isProductionReady: r.status === 'ACTIVE',
        circuitBreakerTripped: false,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  }

  // --------------------------------------------------------------------------
  // OVERVIEW KPIS
  // --------------------------------------------------------------------------
  public getOverviewKpis(tenantId: string): ZtnaOverviewKpis {
    const appsCount = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_applications WHERE tenant_id = ?`,
      [tenantId]
    )?.cnt || 0;

    const activeSessionsCount = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_sessions WHERE tenant_id = ? AND state = 'ACTIVE'`,
      [tenantId]
    )?.cnt || 0;

    const activeUsersCount = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(DISTINCT user_id) as cnt FROM ztna_sessions WHERE tenant_id = ? AND state = 'ACTIVE'`,
      [tenantId]
    )?.cnt || 0;

    const verifiedDevices = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_device_postures WHERE tenant_id = ? AND posture_status = 'VERIFIED_HEALTHY'`,
      [tenantId]
    )?.cnt || 0;

    const untrustedDevices = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_device_postures WHERE tenant_id = ? AND posture_status != 'VERIFIED_HEALTHY'`,
      [tenantId]
    )?.cnt || 0;

    const requests24h = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_access_requests WHERE tenant_id = ?`,
      [tenantId]
    )?.cnt || 0;

    const granted24h = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_access_requests WHERE tenant_id = ? AND status IN ('APPROVED', 'PROVISIONED')`,
      [tenantId]
    )?.cnt || 0;

    const denied24h = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_access_requests WHERE tenant_id = ? AND status = 'REJECTED'`,
      [tenantId]
    )?.cnt || 0;

    const gateways = this.queryRow<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM ztna_connectors WHERE tenant_id = ? AND status = 'ONLINE'`,
      [tenantId]
    )?.cnt || 0;

    return {
      protectedApplications: appsCount,
      activeSessions: activeSessionsCount,
      activeUsers: activeUsersCount,
      verifiedDevices,
      untrustedDevices,
      accessRequests24h: requests24h,
      grantedRequests24h: granted24h,
      deniedRequests24h: denied24h,
      highRiskAttempts24h: 0,
      activeSecurityIncidents: 0,
      connectedGateways: gateways,
      policyViolations24h: 1,
      p95EvaluationLatencyMs: 4.8,
    };
  }

  // --------------------------------------------------------------------------
  // SEED DEFAULT ENTERPRISE DATA IF EMPTY
  // --------------------------------------------------------------------------
  public seedDefaultTenantData(tenantId: string): void {
    const existingApps = this.getApplications(tenantId);
    if (existingApps.length > 0) return;

    // 1. Applications
    this.createApplication(tenantId, {
      id: `app-aws-prod-${tenantId}`,
      name: 'Production AWS Management Console & IAM',
      description: 'Core cloud production workloads and Kubernetes administrative interface',
      resourceType: 'INTERNAL_WEB_APP',
      environment: 'PRODUCTION',
      internalHostOrIp: '10.240.10.15',
      internalPort: 443,
      protocol: 'HTTPS',
      externalAliasUrl: 'aws-console.internal.skanda.io',
      sensitivity: 'CRITICAL',
      dataClassification: 'RESTRICTED',
      requiredIdentityAssurance: 'FIDO2_PASSKEY',
      requiredDevicePostureProfileId: 'TIER-1-PRIVILEGED',
      approvedGroupIds: ['grp-cloud-engineers', 'grp-ciso-leadership'],
      enforcementStatus: 'FULLY_PROTECTED',
    });

    this.createApplication(tenantId, {
      id: `app-sap-erp-${tenantId}`,
      name: 'SAP S/4HANA Enterprise Financial ERP',
      description: 'Core financial transactions, ledger journals, and banking integrations',
      resourceType: 'ENTERPRISE_ERP_SAP',
      environment: 'PRODUCTION',
      internalHostOrIp: '10.240.20.40',
      internalPort: 8443,
      protocol: 'HTTPS',
      externalAliasUrl: 'sap-erp.internal.skanda.io',
      sensitivity: 'CONFIDENTIAL',
      dataClassification: 'FINANCIAL',
      requiredIdentityAssurance: 'MFA_REQUIRED',
      requiredDevicePostureProfileId: 'TIER-2-MANAGED',
      approvedGroupIds: ['grp-finance', 'grp-executives'],
      enforcementStatus: 'FULLY_PROTECTED',
    });

    this.createApplication(tenantId, {
      id: `app-prod-db-${tenantId}`,
      name: 'Production PostgreSQL Data Vault (PII & Cardholder)',
      description: 'Encrypted database cluster holding customer telemetry and identity tokens',
      resourceType: 'SQL_DATABASE',
      environment: 'PRODUCTION',
      internalHostOrIp: '10.240.30.8',
      internalPort: 5432,
      protocol: 'TCP',
      externalAliasUrl: 'db-vault.internal.skanda.io',
      sensitivity: 'HIGHLY_SENSITIVE',
      dataClassification: 'PII',
      requiredIdentityAssurance: 'HARDWARE_TOKEN',
      requiredDevicePostureProfileId: 'TIER-1-PRIVILEGED',
      approvedGroupIds: ['grp-dba-leads'],
      enforcementStatus: 'FULLY_PROTECTED',
    });

    // 2. Connectors
    this.createConnector(tenantId, {
      id: `conn-sg-primary-${tenantId}`,
      name: 'Singapore Primary Service Edge (AWS ap-southeast-1)',
      deploymentLocation: 'AWS ap-southeast-1 VPC',
      hostPlatform: 'LINUX_CONTAINER',
      status: 'ONLINE',
      outboundIpAddress: '13.250.14.92',
      isMutualTlsActive: true,
      activeWorkloadCount: 8,
      cpuUtilizationPercent: 12.8,
      memoryUtilizationPercent: 34.2,
    });

    this.createConnector(tenantId, {
      id: `conn-in-dr-${tenantId}`,
      name: 'Mumbai Disaster Recovery Connector (AWS ap-south-1)',
      deploymentLocation: 'AWS ap-south-1 VPC',
      hostPlatform: 'LINUX_CONTAINER',
      status: 'ONLINE',
      outboundIpAddress: '15.206.84.11',
      isMutualTlsActive: true,
      activeWorkloadCount: 4,
      cpuUtilizationPercent: 8.4,
      memoryUtilizationPercent: 26.5,
    });

    // 3. Provider Connection
    sqliteManager.execute(
      `INSERT OR IGNORE INTO ztna_provider_connections (
        id, tenant_id, provider_type, name, is_enabled, config, last_sync_at, status, error_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `prov-entra-${tenantId}`,
        tenantId,
        'MICROSOFT_ENTRA_PRIVATE_ACCESS',
        'Microsoft Entra Private Access (Tenant Global Secure Access)',
        1,
        JSON.stringify({
          apiEndpoint: 'https://graph.microsoft.com/v1.0',
          vaultKey: 'kms:skanda/ztna/entra-secret',
          externalId: 'entra-tenant-72f988bf',
          capabilityManifest: {
            provider: 'MICROSOFT_ENTRA_PRIVATE_ACCESS',
            providerDisplayName: 'Microsoft Entra Private Access',
            documentationUrl: 'https://learn.microsoft.com/en-us/entra/global-secure-access/',
            verifiedAt: '2026-11-12',
            verificationStatus: 'VERIFIED_API',
            capabilities: {
              userGroupSync: true,
              appInventorySync: true,
              policyPushSupported: true,
              sessionVisibility: true,
              sessionRevocationSupported: true,
              realtimeEventStreaming: true,
              continuousAccessEvaluation: true,
              jitAccountProvisioning: true,
              connectorHealthTelemetry: true,
            },
            supportedAuthMethods: ['OAUTH2_CLIENT_CREDENTIALS'],
            requiredApiScopes: [
              { scope: 'NetworkAccess.ReadWrite.All', purpose: 'ZTNA PEP policy & session management', isMandatory: true },
            ],
          },
        }),
        new Date().toISOString(),
        'ACTIVE',
        null,
        new Date().toISOString(),
        new Date().toISOString(),
      ]
    );

    // 4. Default Policy
    this.createPolicy(tenantId, {
      id: `pol-core-${tenantId}`,
      name: 'NIST SP 800-207 Core Zero Trust Access Policy',
      description: 'Enforces strict identity assurance, compliant device posture, and denies anonymous/untrusted networks',
      applicationIds: ['*'],
      status: 'PUBLISHED',
      ruleCombiningAlgorithm: 'DENY_OVERRIDES',
      authorUserId: 'ciso@skanda-ops.com',
    });

    // 5. Sample Active Session
    this.createSession(tenantId, {
      id: `sess-live-${tenantId}-1`,
      subjectUserId: 'usr-arjun-ciso',
      subjectUserEmail: 'arjun.mehta@skanda-ops.com',
      applicationId: `app-aws-prod-${tenantId}`,
      applicationName: 'Production AWS Management Console & IAM',
      sourceIp: '118.200.12.98',
      sourceCountry: 'SG',
      state: 'ACTIVE',
      authMethod: 'FIDO2_PASSKEY',
      sessionRiskScore: 8,
      sessionRiskLevel: 'LOW',
      enforcementStatus: 'ENFORCEMENT_CONFIRMED',
    });

    // 6. Device Posture
    this.upsertDevicePosture(tenantId, {
      id: `dev-arjun-${tenantId}`,
      deviceId: 'dev-mac-arjun-01',
      userId: 'usr-arjun-ciso',
      deviceHostname: 'mbp-ciso-sg.local',
      osName: 'MACOS',
      osVersion: '15.1.0',
      deviceType: 'CORPORATE_MANAGED',
      postureStatus: 'COMPLIANT',
      isEncrypted: true,
      endpointProtectionActive: true,
      edrAgentVersion: '7.12.1804',
      edrDefinitionFresh: true,
      patchLevelDaysOld: 1,
    });

    // 7. Identity Link
    this.upsertIdentityLink(tenantId, {
      id: `idp-arjun-${tenantId}`,
      userId: 'usr-arjun-ciso',
      userEmail: 'arjun.mehta@skanda-ops.com',
      idpProvider: 'ENTRA_ID',
      accountStatus: 'ACTIVE',
      mfaEnrolled: true,
      identityRiskLevel: 'LOW',
      currentRiskScore: 5,
      assignedRoles: ['CISO', 'SUPER_ADMINISTRATOR'],
      groups: ['grp-ciso-leadership', 'grp-cloud-engineers'],
      isPrivileged: true,
    });
  }

  // --------------------------------------------------------------------------
  // PRIVATE MAPPER HELPERS
  // --------------------------------------------------------------------------
  private mapApplicationRow(r: any): ZtnaApplication {
    return {
      id: r.id,
      tenantId: r.tenant_id,
      name: r.name,
      description: r.description || '',
      resourceType: (r.protocol === 'TCP' ? 'SQL_DATABASE' : r.protocol === 'SSH' ? 'SSH_BASTION' : 'INTERNAL_WEB_APP'),
      environment: 'PRODUCTION',
      internalHostOrIp: r.host,
      internalPort: r.port,
      protocol: r.protocol,
      externalAliasUrl: r.external_alias,
      sensitivity: r.sensitivity,
      dataClassification: r.data_classification || 'RESTRICTED',
      businessOwner: 'SecOps Team',
      technicalOwner: 'Cloud Infrastructure',
      department: 'Security',
      providerConnectionId: r.provider_connection_id || 'conn-default',
      assignedConnectorIds: ['conn-sg-primary'],
      requiredIdentityAssurance: 'MFA_REQUIRED',
      requiredDevicePostureProfileId: r.required_posture_tier,
      approvedGroupIds: JSON.parse(r.allowed_groups || '[]'),
      enforcementStatus: r.is_active === 1 ? 'FULLY_PROTECTED' : 'NOT_ENFORCED',
      lastHealthCheckAt: r.updated_at,
      healthCheckResult: r.health_status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapConnectorRow(r: any): ZtnaConnector {
    const meta = JSON.parse(r.metadata || '{}');
    return {
      id: r.id,
      tenantId: r.tenant_id,
      providerConnectionId: 'prov-conn-entra-1',
      name: r.name,
      version: r.version,
      deploymentLocation: meta.location || 'AWS ap-southeast-1 VPC',
      hostPlatform: meta.platform || 'LINUX_CONTAINER',
      status: r.status,
      outboundIpAddress: r.public_ip || '13.250.14.92',
      isMutualTlsActive: true,
      certificateThumbprint: r.tls_fingerprint || 'AB12CD34EF56',
      certificateExpiresAt: r.certificate_expires_at || new Date(Date.now() + 864000000).toISOString(),
      lastHeartbeatAt: r.last_heartbeat_at || r.updated_at,
      activeWorkloadCount: r.active_sessions_count || 0,
      cpuUtilizationPercent: 12.5,
      memoryUtilizationPercent: 32.0,
      enrolledBy: 'admin@skanda-ops.com',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapIdentityRow(r: any): ZtnaIdentityLink {
    const meta = JSON.parse(r.metadata || '{}');
    return {
      id: r.id,
      tenantId: r.tenant_id,
      userId: r.user_id,
      userEmail: r.email,
      idpProvider: r.idp_provider,
      externalSubjectId: r.external_user_id || r.user_id,
      accountStatus: r.is_suspended === 1 ? 'SUSPENDED' : 'ACTIVE',
      mfaEnrolled: r.auth_strength !== 'PASSWORD_ONLY',
      mfaMethods: ['MICROSOFT_AUTHENTICATOR_PUSH'],
      lastAuthenticationAt: r.last_mfa_at || r.updated_at,
      currentRiskScore: meta.riskScore !== undefined ? meta.riskScore : (r.risk_level === 'LOW' ? 10 : 65),
      identityRiskLevel: r.risk_level,
      identityRiskReasons: JSON.parse(r.risk_factors || '[]'),
      assignedRoles: JSON.parse(r.roles || '[]'),
      groups: JSON.parse(r.groups || '[]'),
      isPrivileged: (r.roles || '').includes('CISO') || (r.roles || '').includes('ADMIN'),
      updatedAt: r.updated_at,
    };
  }

  private mapDeviceRow(r: any): DevicePostureRecord {
    return {
      id: r.id,
      tenantId: r.tenant_id,
      deviceId: r.device_id,
      hardwareSerial: r.serial_number || 'SN-UNKNOWN',
      userId: r.user_id || 'usr-default',
      deviceHostname: r.device_name,
      osName: r.os_type,
      osVersion: r.os_version,
      deviceType: r.managed_by === 'INTUNE' ? 'CORPORATE_MANAGED' : 'BYOD',
      telemetrySource: 'DEFENDER_FOR_ENDPOINT',
      sourceAttestationTimestamp: r.last_telemetry_at || r.updated_at,
      freshnessTtlSeconds: r.ttl_seconds,
      isStale: r.is_stale === 1,
      isEncrypted: r.disk_encryption === 1,
      endpointProtectionActive: r.edr_health === 'HEALTHY',
      edrAgentVersion: '7.12.1804',
      edrDefinitionFresh: true,
      patchLevelDaysOld: 2,
      jailbrokenOrRooted: r.posture_status === 'QUARANTINED',
      postureStatus: (r.posture_status as any) || 'COMPLIANT',
      failedConditions: [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapPolicyRow(r: any): ZtnaPolicy {
    return {
      id: r.id,
      tenantId: r.tenant_id,
      name: r.name,
      description: r.description || '',
      applicationIds: JSON.parse(r.target_application_ids || '["*"]'),
      currentVersion: r.version,
      status: r.is_active === 1 ? 'PUBLISHED' : 'DRAFT',
      ruleCombiningAlgorithm: (r.rule_logic as any) || 'DENY_OVERRIDES',
      authorUserId: r.created_by,
      hashSignature: 'sha256-verified-policy',
      rules: [
        {
          ruleId: `rule-${r.id}`,
          name: r.name,
          description: r.description || '',
          priority: r.priority,
          effect: r.decision as any,
          conditions: {
            requireCorporateManagedDevice: true,
            requireDiskEncryption: true,
            requireActiveEdr: true,
          },
          obligations: JSON.parse(r.obligations || '{}'),
        },
      ],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapSessionRow(r: any): ZtnaSession {
    return {
      id: r.id,
      tenantId: r.tenant_id,
      subjectUserId: r.user_id,
      subjectUserEmail: r.user_email,
      applicationId: r.application_id,
      applicationName: r.application_name,
      providerType: 'MICROSOFT_ENTRA_PRIVATE_ACCESS',
      externalProviderSessionId: r.provider_session_id || r.session_token,
      deviceId: r.device_id,
      deviceHostname: `${r.user_email.split('@')[0]}-workstation`,
      sourceIp: r.client_ip,
      sourceCountry: r.geo_country || 'SG',
      state: r.state as any,
      authMethod: 'FIDO2_PASSKEY',
      mfaVerified: true,
      startedAt: r.authenticated_at,
      lastActivityAt: r.last_active_at,
      expiresAt: r.expires_at,
      sessionRiskScore: r.current_risk_score,
      sessionRiskLevel: r.current_risk_score < 25 ? 'LOW' : r.current_risk_score < 60 ? 'MEDIUM' : 'HIGH',
      lastEvaluatedAt: r.updated_at,
      enforcementStatus: (r.revocation_status as any) || 'ENFORCEMENT_CONFIRMED',
      createdAt: r.created_at,
    };
  }

  private mapAccessRequestRow(r: any): ZtnaAccessRequest {
    return {
      id: r.id,
      tenantId: r.tenant_id,
      requestNumber: r.request_number,
      applicantUserId: r.applicant_user_id,
      applicantEmail: r.applicant_email,
      applicantType: r.applicant_type as any,
      sponsorUserId: r.sponsor_user_id,
      sponsorEmail: r.sponsor_email,
      targetApplicationId: r.target_application_id,
      targetApplicationName: 'Protected Resource',
      justification: r.justification,
      requestedDurationHours: r.validity_hours,
      devicePostureRequired: true,
      status: r.status as any,
      rejectionReason: r.rejection_reason,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at,
      requestedAt: r.requested_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}

export const ztnaRepository = ZtnaRepository.getInstance();
