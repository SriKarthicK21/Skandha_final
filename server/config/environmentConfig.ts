// ============================================================================
// SKANDA ENTERPRISE GRC: SAAS MULTI-TENANT CLOUD CONFIGURATION
// Path: server/config/environmentConfig.ts
//
// Multi-tenant SaaS configuration with tier-based isolation (Free, Pro, Enterprise).
// Supports single-tenant and multi-tenant deployments.
// Enforces zero secrets in source code and validated environment schemas.
// ============================================================================

export type EnvironmentTier = 'DEVELOPMENT' | 'TESTING' | 'STAGING' | 'PRODUCTION';
export type CloudProvider = 'AWS' | 'AZURE' | 'HYBRID_MULTI_CLOUD';
export type SaaSTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface DatabasePoolConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  sslMode: 'require' | 'verify-full' | 'disable';
  maxConnections: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
  enableReadReplicas: boolean;
  readReplicaHost?: string;
}

export interface StorageConfig {
  provider: 'AWS_S3' | 'AZURE_BLOB' | 'LOCAL_VAULT';
  bucketName: string;
  region: string;
  kmsKeyId?: string;
  enableWormImmutability: boolean;
  signedUrlExpirySeconds: number;
}

export interface BrokerConfig {
  type: 'RABBITMQ' | 'KAFKA' | 'AWS_EVENTBRIDGE_SQS' | 'AZURE_SERVICE_BUS';
  endpoint: string;
  deadLetterQueueName: string;
  maxRetryAttempts: number;
  visibilityTimeoutSeconds: number;
}

export interface ObservabilityConfig {
  serviceName: string;
  environment: EnvironmentTier;
  otelCollectorEndpoint: string;
  metricsPort: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  enableDetailedTracing: boolean;
}

export interface EnterpriseDeploymentConfig {
  isFreeTier: boolean;
  tier: EnvironmentTier;
  cloudProvider: CloudProvider;
  saasTier: SaaSTier;
  database: DatabasePoolConfig;
  storage: StorageConfig;
  broker: BrokerConfig;
  observability: ObservabilityConfig;
  secretsProvider: 'AWS_SECRETS_MANAGER' | 'AZURE_KEY_VAULT' | 'HASHICORP_VAULT' | 'ENV_FALLBACK';
  security: {
    jwtIssuer: string;
    jwtAudience: string;
    jwtExpirySeconds: number;
    mfaRequiredForAdmin: boolean;
    sessionTimeoutSeconds: number;
    corsAllowedOrigins: string[];
    rateLimitPerMinute: number;
    multiTenant: boolean;
    allowTrialPeriod: boolean;
  };
}

export class CloudConfigurationManager {
  private static instance: CloudConfigurationManager;
  private currentConfig: EnterpriseDeploymentConfig;

  private constructor() {
    this.currentConfig = this.loadConfiguration();
  }

  public static getInstance(): CloudConfigurationManager {
    if (!CloudConfigurationManager.instance) {
      CloudConfigurationManager.instance = new CloudConfigurationManager();
    }
    return CloudConfigurationManager.instance;
  }

  private loadConfiguration(): EnterpriseDeploymentConfig {
    const rawTier = (process.env.SKANDA_ENV || process.env.NODE_ENV || 'DEVELOPMENT').toUpperCase();
    const tier: EnvironmentTier = (
      ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'].includes(rawTier)
        ? rawTier
        : 'DEVELOPMENT'
    ) as EnvironmentTier;

    const rawCloud = (process.env.CLOUD_PROVIDER || 'AWS').toUpperCase();
    const cloudProvider: CloudProvider = (
      ['AWS', 'AZURE', 'HYBRID_MULTI_CLOUD'].includes(rawCloud) ? rawCloud : 'AWS'
    ) as CloudProvider;

    // SaaS tier determination - default to PRO if not set
    const rawSaaSTier = (process.env.SKANDA_SAAS_TIER || 'PRO').toUpperCase();
    const saasTier: SaaSTier = (
      ['FREE', 'PRO', 'ENTERPRISE'].includes(rawSaaSTier) ? rawSaaSTier : 'PRO'
    ) as SaaSTier;

    const isProd = tier === 'PRODUCTION';
    const isFreeTier = saasTier === 'FREE';
    const isProTier = saasTier === 'PRO';
    const isEnterpriseTier = saasTier === 'ENTERPRISE';

    // Multi-tenant settings
    const multiTenantEnabled = process.env.SKANDA_MULTI_TENANT !== '0' && !isFreeTier;
    const trialPeriodDays = parseInt(process.env.SKANDA_TRIAL_PERIOD_DAYS || '30', 10);
    const trialEndsAt = process.env.SKANDA_TRIAL_ENDS_AT ? new Date(process.env.SKANDA_TRIAL_ENDS_AT) : undefined;

    return {
      tier,
      cloudProvider,
      saasTier,
      isFreeTier,
      database: {
        host: process.env.DB_HOST || (isEnterpriseTier ? 'skanda-multi-tenant-postgres.internal.vpc' : isProTier ? 'skanda-prod-postgres.internal.vpc' : isFreeTier ? 'skanda-free-db' : 'localhost'),
        port: parseInt(process.env.DB_PORT || (isEnterpriseTier ? '5432' : isProTier ? '5432' : '5432'), 10),
        database: process.env.DB_NAME || (isEnterpriseTier ? 'skanda_grc_multi_tenant' : isProTier ? 'skanda_grc_prod' : isFreeTier ? 'skanda_grc_free' : 'skanda_grc_dev'),
        user: process.env.DB_USER || (isEnterpriseTier ? 'skanda_multi_tenant_user' : isProTier ? 'skanda_pro_user' : isFreeTier ? 'skanda_free_user' : 'skanda_app_user'),
        sslMode: isEnterpriseTier ? 'verify-full' : isProTier ? 'verify-full' : isFreeTier ? 'disable' : 'require',
        maxConnections: isEnterpriseTier ? 200 : isProTier ? 100 : isFreeTier ? 20 : 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: isFreeTier ? 3000 : isProTier ? 5000 : 5000,
        enableReadReplicas: isEnterpriseTier || isProTier,
        readReplicaHost: process.env.DB_REPLICA_HOST || (isEnterpriseTier || isProTier ? 'skanda-rds-ro.internal.vpc' : undefined)
      },
      storage: {
        provider: cloudProvider === 'AZURE' ? 'AZURE_BLOB' : 'AWS_S3',
        bucketName: process.env.EVIDENCE_BUCKET_NAME || `skanda-evidence-vault-${tier.toLowerCase()}-${saasTier.toLowerCase()}`,
        region: process.env.CLOUD_REGION || (cloudProvider === 'AZURE' ? 'southeastasia' : 'ap-southeast-1'),
        kmsKeyId: process.env.KMS_KEY_ID || (isProd ? 'arn:aws:kms:ap-southeast-1:566728183327:key/skanda-evidence-cmk' : undefined),
        enableWormImmutability: isEnterpriseTier || isProTier,
        signedUrlExpirySeconds: 1800 // 30 minutes
      },
      broker: {
        type: cloudProvider === 'AZURE' ? 'AZURE_SERVICE_BUS' : 'AWS_EVENTBRIDGE_SQS',
        endpoint: process.env.MESSAGE_BROKER_ENDPOINT || (isEnterpriseTier ? 'https://sqs.ap-southeast-1.amazonaws.com/566728183327/skanda-outbox-events' : isProTier ? 'https://sqs.ap-southeast-1.amazonaws.com/566728183327/skanda-pro-outbox-events' : 'amqp://localhost:5672'),
        deadLetterQueueName: `skanda-outbox-dlq-${tier.toLowerCase()}-${saasTier.toLowerCase()}`,
        maxRetryAttempts: isEnterpriseTier ? 5 : isProTier ? 5 : 3,
        visibilityTimeoutSeconds: 60
      },
      observability: {
        serviceName: 'skanda-enterprise-grc-core',
        environment: tier,
        otelCollectorEndpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318',
        metricsPort: 9090,
        logLevel: isEnterpriseTier ? 'info' : isProTier ? 'warn' : isFreeTier ? 'debug' : 'debug',
        enableDetailedTracing: isEnterpriseTier || isProTier,
      },
      secretsProvider: isEnterpriseTier ? (cloudProvider === 'AZURE' ? 'AZURE_KEY_VAULT' : 'AWS_SECRETS_MANAGER') : isProTier ? 'AWS_SECRETS_MANAGER' : 'ENV_FALLBACK',
      security: {
        jwtIssuer: process.env.JWT_ISSUER || 'skanda-grc-auth',
        jwtAudience: process.env.JWT_AUDIENCE || 'skanda-grc-api',
        jwtExpirySeconds: isFreeTier ? 1800 : isProTier ? 3600 : 86400,
        mfaRequiredForAdmin: !isFreeTier,
        sessionTimeoutSeconds: isFreeTier ? 3600 : isProTier ? 7200 : 86400,
        corsAllowedOrigins: isEnterpriseTier
          ? ['https://grc.skanda.cloud', 'https://app.skanda.io']
          : isProTier
            ? ['http://localhost:3000', 'http://localhost:5173', 'https://grc-pro.skanda.io']
            : isFreeTier
              ? ['http://localhost:3000']
              : isEnterpriseTier
                ? ['https://grc.skanda.cloud', 'https://app.skanda.io']
                : ['http://localhost:3000', 'http://localhost:5173'],
        rateLimitPerMinute: isFreeTier ? 100 : isProTier ? 500 : 1200,
        multiTenant: multiTenantEnabled,
        allowTrialPeriod: !isProd && Boolean(trialEndsAt && trialEndsAt > new Date()),
      },
    };
  }

  public getConfig(): EnterpriseDeploymentConfig {
    return this.currentConfig;
  }

  public isProduction(): boolean {
    return this.currentConfig.tier === 'PRODUCTION';
  }

  public getSaaSTier(): SaaSTier {
    return this.currentConfig.saasTier;
  }

  public isFreeTier(): boolean {
    return this.currentConfig.saasTier === 'FREE';
  }

  public isProTier(): boolean {
    return this.currentConfig.saasTier === 'PRO';
  }

  public isEnterpriseTier(): boolean {
    return this.currentConfig.saasTier === 'ENTERPRISE';
  }
}

export const cloudConfigManager = CloudConfigurationManager.getInstance();
