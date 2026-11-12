// Extended Master Data for ISO/IEC 42001:2023 Artificial Intelligence Management System (AIMS)
// Includes complete 38 Annex A Controls (A.2 to A.10) with ISO 27001:2022 Crosswalks,
// Pre-seeded AI-SIA Impact Assessments, and Third-Party AI Supplier Due Diligence Register.

export interface ISO42001SoAControl {
  controlCode: string; // e.g. "A.2.1"
  domainCode: 'A.2' | 'A.3' | 'A.4' | 'A.5' | 'A.6' | 'A.7' | 'A.8' | 'A.9' | 'A.10';
  domainTitle: string;
  title: string;
  description: string;
  standardGuidance: string;
  applicable: boolean;
  inclusionJustification: string;
  exclusionJustification?: string;
  implementationStatus: 'Implemented' | 'In Progress' | 'Planned' | 'Audited & Verified' | 'Not Applicable';
  maturityLevel: 1 | 2 | 3 | 4 | 5;
  responsibleDepartment: string;
  iso27001Crosswalk: {
    controlCode: string; // e.g. "A.5.1"
    controlTitle: string;
    relationshipType: 'EXACT_EQUIVALENT' | 'SUPERSET' | 'SUBSET' | 'RELATED_OVERLAP';
    confidenceScore: number;
    auditGuidance: string;
  };
  euAiActCrosswalk?: string;
  masFeatCrosswalk?: string;
  evidenceRequirements: string[];
}

export interface AISIAAssessmentRecord {
  id: string;
  systemId: string;
  systemName: string;
  assessorName: string;
  assessorTitle: string;
  assessmentDate: string;
  reviewCadence: 'Quarterly' | 'Bi-Annual' | 'Annual';
  version: string;
  intendedDomain: string;
  deploymentContext: string;
  autonomyLevel: 'HUMAN_IN_THE_LOOP' | 'HUMAN_ON_THE_LOOP' | 'FULLY_AUTONOMOUS';
  targetStakeholders: string[];
  
  // Dimensions 1-5 rating
  individualRights: {
    adverseOutcomeSeverity: number; // 1-5
    discriminationBiasPotential: number; // 1-5
    privacyIntrusionLevel: number; // 1-5
    explainabilityBarrier: number; // 1-5
    notes: string;
  };
  societalImpact: {
    criticalInfrastructureReliance: number; // 1-5
    disinformationHallucinationRisk: number; // 1-5
    environmentalCarbonFootprint: number; // 1-5
    vulnerablePopulationExposure: number; // 1-5
    notes: string;
  };
  organizationalRisk: {
    regulatoryNonComplianceExposure: number; // 1-5
    intellectualPropertyInfringement: number; // 1-5
    reputationalDamagePotential: number; // 1-5
    modelDriftOperationalInstability: number; // 1-5
    notes: string;
  };

  // Mitigation controls
  appliedMitigations: string[];
  mitigationEffectiveness: number; // percentage reduction (e.g. 40%)

  // Derived scores
  inherentImpactScore: number; // 0-100
  residualImpactScore: number; // 0-100
  derivedRiskTier: 'CRITICAL_UNACCEPTABLE' | 'HIGH_RISK' | 'MEDIUM_RISK' | 'LOW_EXEMPT';
  mandatoryControls: string[];
  
  // Approval
  approvalStatus: 'APPROVED' | 'CONDITIONALLY_APPROVED' | 'UNDER_REVIEW' | 'REJECTED';
  approverComments: string;
  approvedBy?: string;
  approvalDate?: string;
  cryptographicDigest?: string;
}

export interface AISupplierCheckItem {
  id: string;
  name: string;
  description: string;
  status: 'PASS' | 'FLAGGED' | 'FAIL' | 'NOT_APPLICABLE';
  evidenceCitation: string;
  verifiedAt: string;
  notes: string;
}

export interface AISupplierDueDiligenceRecord {
  id: string;
  supplierName: string;
  serviceName: string;
  category: 'Foundation Model API' | 'Cloud AI Platform' | 'Vector DB / Embedding' | 'Open Source Model Vendor';
  modelFamiliesUsed: string[];
  businessOwner: string;
  contactEmail: string;
  contractRenewalDate: string;
  riskRating: 'APPROVED_FOR_PRODUCTION' | 'RESTRICTED_PILOT_ONLY' | 'HIGH_RISK_SUSPENDED';
  
  // Specific critical checks
  zeroDataRetention: boolean;
  trainingExemptionGuaranteed: boolean;
  outputOwnershipConfirmed: boolean;
  ipIndemnificationProvided: boolean;
  dataResidencyOption: string; // e.g. "EU Data Boundary", "Singapore Local Region"
  availabilitySla: string; // e.g. "99.95%"
  p95LatencyGuarantee: string; // e.g. "< 350ms"
  soc2Type2Verified: boolean;
  iso27001Certified: boolean;
  iso42001Compliant: boolean;
  
  checkItems: AISupplierCheckItem[];
  dpaSignedDate: string;
  dpaDocumentRef: string;
  overallScore: number; // 0-100
  lastAuditDate: string;
  nextAuditDueDate: string;
}

// Full 38 Annex A Controls for ISO/IEC 42001:2023
export const FULL_ISO42001_SOA_CONTROLS: ISO42001SoAControl[] = [
  {
    controlCode: 'A.2.2',
    domainCode: 'A.2',
    domainTitle: 'AI Policies',
    title: 'AI policy',
    description: 'The organization shall define and maintain an AI policy that is appropriate to the purpose of the organization, provides a framework for setting AI objectives, and aligns with its ethical principles and risk appetite.',
    standardGuidance: 'Develop an enterprise Responsible AI Policy covering transparency, fairness, safety, accountability, human oversight, and data privacy. Ensure C-level endorsement and annual review.',
    applicable: true,
    inclusionJustification: 'Mandatory foundational policy establishing organizational AI governance, ethical boundaries, and risk appetite.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    iso27001Crosswalk: {
      controlCode: 'A.5.1',
      controlTitle: 'Policies for information security',
      relationshipType: 'SUPERSET',
      confidenceScore: 95,
      auditGuidance: 'ISO 42001 AI policy supplements ISO 27001 A.5.1 with specific ethical constraints, algorithmic fairness principles, and model lifecycle oversight.'
    },
    euAiActCrosswalk: 'Art. 9 (Risk management system) & Art. 14 (Human oversight)',
    evidenceRequirements: ["Approved Responsible AI Policy v1.0","Executive Board / CISO Approval Minutes","Workforce AI Policy Acknowledgement Log"]
  },
  {
    controlCode: 'A.2.3',
    domainCode: 'A.2',
    domainTitle: 'AI Policies',
    title: 'Alignment with other organizational policies',
    description: 'The organization shall ensure that the AI policy is aligned and integrated with existing organizational policies, including information security (ISO 27001), privacy, data governance, and risk management.',
    standardGuidance: 'Cross-reference the AI Policy with ISMS (A.5.1), Data Classification (A.5.12), and Privacy Policies to ensure consistent classification of training data and AI outputs.',
    applicable: true,
    inclusionJustification: 'Prevents governance silos between AI engineering, cybersecurity, and regulatory compliance.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.36',
      controlTitle: 'Compliance with policies and standards for information security',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 92,
      auditGuidance: 'Auditors verify that AI policies are referenced inside the overarching ISMS policy architecture without contradictory mandates.'
    },
    euAiActCrosswalk: 'Art. 9 (Risk management) & Art. 10 (Data governance alignment)',
    evidenceRequirements: ["Policy Interoperability Matrix","Joint ISMS & AIMS Steering Committee Charter","Annual Policy Harmonization Review"]
  },
  {
    controlCode: 'A.2.4',
    domainCode: 'A.2',
    domainTitle: 'AI Policies',
    title: 'Review of the AI policy',
    description: 'The organization shall review the AI policy at planned intervals or if significant changes occur to ensure its continuing suitability, adequacy, and effectiveness.',
    standardGuidance: 'Establish a scheduled annual review cycle and ad-hoc triggers (e.g. major foundation model updates, statutory EU AI Act enforcement, algorithmic safety incidents).',
    applicable: true,
    inclusionJustification: 'Mandates continuous lifecycle governance of the overarching AI policy framework.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    iso27001Crosswalk: {
      controlCode: 'A.5.1',
      controlTitle: 'Policies for information security',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Annual review cadence aligned with ISMS policy governance review protocols.'
    },
    euAiActCrosswalk: 'Art. 9.7 (Continuous post-market monitoring and policy review)',
    evidenceRequirements: ["Annual AI Policy Review Minutes","Policy Version Change Log","Executive Sign-Off on Policy Revisions"]
  },
  {
    controlCode: 'A.3.2',
    domainCode: 'A.3',
    domainTitle: 'Internal Organization',
    title: 'AI roles and responsibilities',
    description: 'Roles and responsibilities for the AI management system and AI system life cycle shall be defined, documented, and allocated according to the organization needs.',
    standardGuidance: 'Establish clear roles including AI System Owner, Lead ML Engineer, Data Steward, AI Ethics Officer, and AI Risk Assessor in job descriptions and RACI charts.',
    applicable: true,
    inclusionJustification: 'Ensures operational accountability across the entire machine learning lifecycle.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    iso27001Crosswalk: {
      controlCode: 'A.5.2',
      controlTitle: 'Information security roles and responsibilities',
      relationshipType: 'SUPERSET',
      confidenceScore: 95,
      auditGuidance: 'Assign distinct roles for AI ethics, algorithmic auditing, and model ownership within enterprise RACI.'
    },
    euAiActCrosswalk: 'Art. 14 (Human oversight governance roles)',
    evidenceRequirements: ["AIMS RACI Matrix","Job Descriptions with AI Governance Duties","AI Ethics Board Terms of Reference"]
  },
  {
    controlCode: 'A.3.3',
    domainCode: 'A.3',
    domainTitle: 'Internal Organization',
    title: 'Reporting of concerns',
    description: 'A process shall be established for internal personnel and external parties to report concerns, unintended behaviors, biases, or safety incidents related to AI systems.',
    standardGuidance: 'Implement a dedicated AI Whistleblowing / Safety reporting channel and integrate with the corporate incident management ticketing system.',
    applicable: true,
    inclusionJustification: 'Ensures prompt detection and escalation of model hallucination, bias, or safety anomalies.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    iso27001Crosswalk: {
      controlCode: 'A.6.8',
      controlTitle: 'Information security event reporting',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 90,
      auditGuidance: 'Dedicated intake mechanism for AI ethical anomalies, hallucination reports, and systemic drift.'
    },
    euAiActCrosswalk: 'Art. 73 (Reporting of serious incidents and malfunctioning)',
    evidenceRequirements: ["AI Incident Reporting Channel SOP","Anonymous AI Safety Incident Portal URL","Quarterly AI Concern Triage Log"]
  },
  {
    controlCode: 'A.4.2',
    domainCode: 'A.4',
    domainTitle: 'Resources for AI Systems',
    title: 'Resource documentation',
    description: 'The organization shall identify, document, and account for the resources necessary for each phase of the AI system life cycle.',
    standardGuidance: 'Maintain a centralized resource ledger detailing data stores, compute clusters, software dependencies, and personnel allocated to each registered AI system.',
    applicable: true,
    inclusionJustification: 'Establishes clear traceability between organizational resources and AI system execution boundaries.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.5.9',
      controlTitle: 'Inventory of information and other associated assets',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Catalog models, weight checkpoints, training datasets, and inference endpoints in asset CMDB.'
    },
    euAiActCrosswalk: 'Art. 11 (Technical documentation resource accounting)',
    evidenceRequirements: ["AI Resource Allocation Register","System Life Cycle Resource Traceability Matrix","Quarterly Resource Capacity Audit"]
  },
  {
    controlCode: 'A.4.3',
    domainCode: 'A.4',
    domainTitle: 'Resources for AI Systems',
    title: 'Data resources',
    description: 'The organization shall identify, provision, and maintain adequate data resources, including storage, feature stores, and vector databases necessary for AI systems throughout their lifecycle.',
    standardGuidance: 'Maintain data catalogs, vector databases (pgvector, Pinecone), data lakes, and training data storage with strict encryption, retention, and access policies.',
    applicable: true,
    inclusionJustification: 'Data is the core substrate of machine learning; lack of data resource governance leads to training corruption and compliance breach.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.5.33',
      controlTitle: 'Protection of records',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 91,
      auditGuidance: 'Governance over embedding stores, vector indexes, and training corpus storage repositories.'
    },
    euAiActCrosswalk: 'Art. 10 (Data and data governance resources)',
    evidenceRequirements: ["Enterprise Feature Store Inventory","Vector Database Access Control Policy","Data Storage Encryption Attestation"]
  },
  {
    controlCode: 'A.4.4',
    domainCode: 'A.4',
    domainTitle: 'Resources for AI Systems',
    title: 'Tooling resources',
    description: 'The organization shall determine, provide, and manage appropriate tooling, development environments, and platforms for developing, testing, deploying, and monitoring AI systems.',
    standardGuidance: 'Enforce hardened MLOps platforms (MLflow, Kubeflow, SageMaker), containerized notebook servers, automated CI/CD security scanning, and dependency vulnerability controls.',
    applicable: true,
    inclusionJustification: 'Prevents development notebook compromise, poisoned open-source model weights, and pipeline tampering.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.8.25',
      controlTitle: 'Secure development life cycle',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Tooling controls for ML pipelines, container registries, model registries, and testing frameworks.'
    },
    euAiActCrosswalk: 'Art. 11 & Art. 15 (Cybersecurity and tooling integrity)',
    evidenceRequirements: ["MLOps Tooling Architecture Matrix","Container Hardening Baseline","CI/CD Pipeline Security Gate Config"]
  },
  {
    controlCode: 'A.4.5',
    domainCode: 'A.4',
    domainTitle: 'Resources for AI Systems',
    title: 'System and computing resources',
    description: 'The organization shall determine, provide, and monitor computing resources, hardware accelerators (GPUs/TPUs), network capacity, and cloud infrastructure needed for AI workloads.',
    standardGuidance: 'Maintain inventory of GPU clusters, cloud AI services (AWS Bedrock, Azure OpenAI, GCP Vertex AI), model registries, and data pipelines with capacity monitoring.',
    applicable: true,
    inclusionJustification: 'Ensures computational stability, cost predictability, and availability of AI training and inference pipelines.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.8.6',
      controlTitle: 'Capacity management',
      relationshipType: 'SUPERSET',
      confidenceScore: 92,
      auditGuidance: 'Dedicated compute and accelerator allocation monitoring for LLM training and high-throughput inference.'
    },
    euAiActCrosswalk: 'Art. 15 (Infrastructure resilience & availability)',
    evidenceRequirements: ["AI Infrastructure & GPU Inventory","Cloud Compute Architecture Diagram","Compute Capacity & Auto-Scaling Benchmark"]
  },
  {
    controlCode: 'A.4.6',
    domainCode: 'A.4',
    domainTitle: 'Resources for AI Systems',
    title: 'Human resources',
    description: 'The organization shall ensure that personnel responsible for the development, deployment, evaluation, and oversight of AI systems have the necessary competence and awareness.',
    standardGuidance: 'Track technical competencies in data science, prompt engineering, adversarial safety, algorithmic bias testing, and ethical governance.',
    applicable: true,
    inclusionJustification: 'Human competence is critical to mitigating operational and ethical AI risks.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    iso27001Crosswalk: {
      controlCode: 'A.6.3',
      controlTitle: 'Information security awareness, education and training',
      relationshipType: 'SUPERSET',
      confidenceScore: 95,
      auditGuidance: 'Mandatory workforce training in AI ethics, prompt injection defense, and responsible AI governance.'
    },
    euAiActCrosswalk: 'Art. 4 (AI literacy of personnel) & Art. 14 (Oversight competence)',
    evidenceRequirements: ["AI Workforce Training Curriculum","Competency Certification Log","Annual AI Ethics Refresher Records"]
  },
  {
    controlCode: 'A.5.2',
    domainCode: 'A.5',
    domainTitle: 'Assessing Impacts of AI Systems',
    title: 'AI system impact assessment process',
    description: 'The organization shall establish, implement, and maintain a documented process for assessing the potential impacts of AI systems on individuals, groups of individuals, and society.',
    standardGuidance: 'Establish an AI System Impact Assessment (AI-SIA) procedure specifying assessment triggers, assessment team composition, evaluation criteria, and review frequencies.',
    applicable: true,
    inclusionJustification: 'Mandatory standard requirement ensuring systemic assessment of societal and individual harms.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.8',
      controlTitle: 'Information security in project management',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 90,
      auditGuidance: 'Formal impact assessment gate required before project promotion to production.'
    },
    euAiActCrosswalk: 'Art. 27 (Fundamental rights impact assessment for high-risk AI)',
    evidenceRequirements: ["Documented AI-SIA Procedure v1.0","Impact Assessment Trigger Matrix","Impact Review Committee Roster"]
  },
  {
    controlCode: 'A.5.3',
    domainCode: 'A.5',
    domainTitle: 'Assessing Impacts of AI Systems',
    title: 'Documentation of AI system impact assessments',
    description: 'The organization shall retain documented information of AI system impact assessments, including the assessment scope, identified potential impacts, and proposed mitigation actions.',
    standardGuidance: 'Archive completed AI-SIA reports with unique identifiers, version numbers, stakeholder sign-offs, and mitigation tracking.',
    applicable: true,
    inclusionJustification: 'Provides evidentiary proof of impact assessment to regulatory authorities and certification auditors.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    iso27001Crosswalk: {
      controlCode: 'A.5.33',
      controlTitle: 'Protection of records',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 96,
      auditGuidance: 'Archive AI-SIA reports with cryptographic immutability and statutory retention schedules.'
    },
    euAiActCrosswalk: 'Art. 27.3 (Retention of impact assessment records)',
    evidenceRequirements: ["Signed AI-SIA Assessment Reports","Impact Mitigation Tracking Log","AI-SIA Version Control History"]
  },
  {
    controlCode: 'A.5.4',
    domainCode: 'A.5',
    domainTitle: 'Assessing Impacts of AI Systems',
    title: 'Assessing AI system impact on individuals or groups of individuals',
    description: 'The organization shall assess the potential adverse impacts of AI systems on individuals and groups of individuals, including discrimination, bias, privacy intrusion, and denial of economic opportunities.',
    standardGuidance: 'Evaluate model outputs against protected demographic characteristics, disparate impact ratios, fairness metrics, and recourse mechanisms.',
    applicable: true,
    inclusionJustification: 'Guarantees fundamental rights, algorithmic equity, and non-discrimination compliance.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.5.34',
      controlTitle: 'Privacy and protection of PII',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 93,
      auditGuidance: 'Assesses individual harm, privacy infringement, and discriminatory demographic profiling.'
    },
    euAiActCrosswalk: 'Art. 10 (Bias mitigation) & Art. 27 (Impact on fundamental rights)',
    evidenceRequirements: ["Demographic Parity & Disparate Impact Evaluation","Adverse Outcome Remediation Plan","User Recourse Workflow Design"]
  },
  {
    controlCode: 'A.5.5',
    domainCode: 'A.5',
    domainTitle: 'Assessing Impacts of AI Systems',
    title: 'Assessing societal impacts of AI systems',
    description: 'The organization shall evaluate potential broader societal impacts of AI systems, including effects on democratic processes, labor markets, critical infrastructure, environment, and public safety.',
    standardGuidance: 'Conduct macro-impact analyses for high-autonomy systems regarding carbon/compute expenditure, displacement of essential human roles, and systemic risk.',
    applicable: true,
    inclusionJustification: 'Addresses systemic AI risks, environmental footprint, and societal trust required by ISO 42001 and the EU AI Act.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.5',
      controlTitle: 'Contact with special interest groups',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 88,
      auditGuidance: 'Consult civil society, academic benchmarks, and statutory safety boards for macro-societal risks.'
    },
    euAiActCrosswalk: 'Art. 27 & Art. 95 (Societal and systemic risk assessments)',
    evidenceRequirements: ["Societal Impact Evaluation Report","AI Compute Carbon Footprint Assessment","Macro-Societal Risk Analysis"]
  },
  {
    controlCode: 'A.6.1.2',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system life cycle operational guidance',
    description: 'The organization shall define and provide operational guidance for the management of the AI system life cycle across all relevant phases.',
    standardGuidance: 'Develop and publish standardized engineering handbooks and operational checklists for development teams building or integrating AI systems.',
    applicable: true,
    inclusionJustification: 'Ensures consistent application of life cycle controls across distributed engineering squads.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.25',
      controlTitle: 'Secure development life cycle',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Operational handbooks detailing AI lifecycle gates from inception through retirement.'
    },
    euAiActCrosswalk: 'Art. 9 (Life cycle risk management procedure)',
    evidenceRequirements: ["AI Life Cycle Operational Guide","Engineering Stage-Gate Handbooks","Developer AI Safety Playbook"]
  },
  {
    controlCode: 'A.6.1.3',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system life cycle processes',
    description: 'The organization shall define, document, and apply processes for managing each phase of the AI system life cycle, including requirements, design, verification, deployment, operation, and retirement.',
    standardGuidance: 'Implement structured MLOps governance with explicit entry and exit criteria for each life cycle phase.',
    applicable: true,
    inclusionJustification: 'Ensures structured governance across the full lifecycle, avoiding undocumented model releases.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.26',
      controlTitle: 'Application security requirements',
      relationshipType: 'SUPERSET',
      confidenceScore: 92,
      auditGuidance: 'Formal phase gates for model conception, data prep, training, verification, deployment, and sunset.'
    },
    euAiActCrosswalk: 'Art. 11 (Technical documentation across lifecycle)',
    evidenceRequirements: ["MLOps Life Cycle Architecture SOP","Phase Transition Gate Checklists","Model Decommissioning Protocol"]
  },
  {
    controlCode: 'A.6.2.2',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system requirements and specification',
    description: 'Requirements for AI systems, including intended purpose, performance, safety, explainability, security, and human oversight, shall be documented and considered during design.',
    standardGuidance: 'Author comprehensive Model Cards and System Requirements Specifications detailing intended purpose, out-of-scope uses, and fallback behaviors.',
    applicable: true,
    inclusionJustification: 'Prevents scope creep, unintended misuse, and aligns engineering with ethical requirements.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.8.26',
      controlTitle: 'Application security requirements',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Specification sheets capturing accuracy SLAs, latency ceilings, drift limits, and safety guardrails.'
    },
    euAiActCrosswalk: 'Art. 11 & Art. 13 (Transparency and deployer instructions)',
    evidenceRequirements: ["Model Specifications & Intended Purpose Sheets","Explainability Architecture Design Doc","Safety Guardrail Functional Specs"]
  },
  {
    controlCode: 'A.6.2.3',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'Documentation of AI system design and development',
    description: 'The organization shall document the design and development activities of AI systems, including model architecture, algorithms, hyperparameter selection, and design rationale.',
    standardGuidance: 'Archive model design documents, architecture schematics, algorithmic choices, and trade-off analyses in versioned engineering repositories.',
    applicable: true,
    inclusionJustification: 'Ensures technical transparency and repeatability of model training processes.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.27',
      controlTitle: 'Secure system architecture and engineering principles',
      relationshipType: 'SUPERSET',
      confidenceScore: 92,
      auditGuidance: 'Technical dossiers recording neural network topologies, hyperparameter sweeps, and loss curves.'
    },
    euAiActCrosswalk: 'Art. 11 (Detailed model architecture and design documentation)',
    evidenceRequirements: ["Model Architecture Design Dossier","Hyperparameter Tuning Log","Algorithmic Selection Justification"]
  },
  {
    controlCode: 'A.6.2.4',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system verification and validation',
    description: 'The organization shall define and implement verification and validation processes for AI systems, ensuring performance, robustness, safety, and compliance with specifications.',
    standardGuidance: 'Execute automated regression testing, out-of-distribution evaluation, benchmark comparisons, and adversarial testing against holdout sets.',
    applicable: true,
    inclusionJustification: 'Validates that algorithms operate within calibrated risk tolerances before exposure to live users.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.29',
      controlTitle: 'Security testing in development and acceptance',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 96,
      auditGuidance: 'Benchmarking accuracy, precision/recall, calibration curves, and adversarial prompt resilience.'
    },
    euAiActCrosswalk: 'Art. 15 (Testing, verification, and adversarial validation)',
    evidenceRequirements: ["Validation & Benchmark Test Suite Report","Holdout Dataset Evaluation Metrics","Model Robustness Verification Sign-Off"]
  },
  {
    controlCode: 'A.6.2.5',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system deployment',
    description: 'The organization shall manage the deployment of AI systems, establishing release criteria, deployment environments, shadow deployments, and rollback procedures.',
    standardGuidance: 'Utilize canary rollouts, blue-green deployments, and automated health checks with instantaneous rollback triggers.',
    applicable: true,
    inclusionJustification: 'Prevents flawed model weights from causing widespread operational or economic damage upon launch.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.8.31',
      controlTitle: 'Separation of development, test and production environments',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Canary deployments, blue-green switches, and automated health checks with one-click rollback.'
    },
    euAiActCrosswalk: 'Art. 14 & Art. 15 (Controlled deployment and rollback)',
    evidenceRequirements: ["Canary Deployment SOP & Rollback Plan","Release Readiness Gate Approval Record","Deployment Environment Configuration Logs"]
  },
  {
    controlCode: 'A.6.2.6',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system operation and monitoring',
    description: 'The organization shall establish processes for the operation of AI systems, including continuous operational monitoring, resource tracking, and operational incident response.',
    standardGuidance: 'Monitor real-time latency, throughput, error rates, concept drift, and operational health with dedicated alerting channels.',
    applicable: true,
    inclusionJustification: 'Ensures live model availability, responsiveness, and prompt anomaly containment.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.8.16',
      controlTitle: 'Monitoring activities',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 97,
      auditGuidance: 'Real-time telemetry tracking prediction latency, covariate drift (PSI), and anomalous input volumes.'
    },
    euAiActCrosswalk: 'Art. 72 (Post-market monitoring plan and execution)',
    evidenceRequirements: ["Operational Telemetry Runbook","Production Incident Response Playbook","Weekly Service Level Performance Logs"]
  },
  {
    controlCode: 'A.6.2.7',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system technical documentation',
    description: 'The organization shall create and maintain technical documentation of AI systems to enable verification, audit, operation, and maintenance.',
    standardGuidance: 'Maintain standardized technical dossiers including model architecture, hyperparameters, training loss curves, dependencies, and API contracts.',
    applicable: true,
    inclusionJustification: 'Ensures system transparency, operational continuity, and readiness for third-party conformity audits.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.5.37',
      controlTitle: 'Documented operating procedures',
      relationshipType: 'SUPERSET',
      confidenceScore: 92,
      auditGuidance: 'Comprehensive technical dossiers maintained and updated across model release iterations.'
    },
    euAiActCrosswalk: 'Art. 11 & Annex IV (Technical documentation standards)',
    evidenceRequirements: ["Standardized Model Cards (v1.0-v3.0)","System Architecture Dossier","Inference API Swagger / OpenAPI Specs"]
  },
  {
    controlCode: 'A.6.2.8',
    domainCode: 'A.6',
    domainTitle: 'AI System Life Cycle',
    title: 'AI system recording of event logs',
    description: 'The organization shall log and record relevant events during the operation of AI systems to ensure traceability, accountability, and post-incident forensic investigation.',
    standardGuidance: 'Enforce immutable logging of input prompts, model inference outputs, confidence scores, human overrides, and system exceptions.',
    applicable: true,
    inclusionJustification: 'Provides forensic traceability and audit trails essential for legal defensibility and incident investigation.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    iso27001Crosswalk: {
      controlCode: 'A.8.15',
      controlTitle: 'Logging',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 98,
      auditGuidance: 'Inference request/response payloads, latency metrics, and anomaly scores captured in centralized logs.'
    },
    euAiActCrosswalk: 'Art. 12 (Record-keeping and automatic logging)',
    evidenceRequirements: ["Immutable Audit Logging Configuration","Prompt/Inference Logging Architecture","Log Retention and Integrity Verification"]
  },
  {
    controlCode: 'A.7.2',
    domainCode: 'A.7',
    domainTitle: 'Data for AI Systems',
    title: 'Data for development and enhancement of AI system',
    description: 'The organization shall establish processes for acquiring, selecting, and curating data used for training and fine-tuning AI systems, ensuring relevance, suitability, and compliance with legal requirements.',
    standardGuidance: 'Document data sourcing licenses, copyright permissions, terms of service compliance, and legal consent mechanisms.',
    applicable: true,
    inclusionJustification: 'Guarantees legal acquisition of training corpora, mitigating copyright and IP infringement risks.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.32',
      controlTitle: 'Information classification',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Classify training datasets by confidentiality and copyright status prior to ingest into pipelines.'
    },
    euAiActCrosswalk: 'Art. 10.2 (Appropriate data governance and management practices)',
    evidenceRequirements: ["Training Data Licensing Register","Copyright Clearance Audit Log","Data Sourcing Terms & Consent Repository"]
  },
  {
    controlCode: 'A.7.3',
    domainCode: 'A.7',
    domainTitle: 'Data for AI Systems',
    title: 'Acquisition of data',
    description: 'The organization shall establish and implement processes for the lawful and compliant acquisition of data for AI systems.',
    standardGuidance: 'Enforce due diligence on data brokers, public web scraping, third-party vendor APIs, and end-user consent mechanisms.',
    applicable: true,
    inclusionJustification: 'Ensures data provenance and prevents regulatory penalties under GDPR, DPDP Act, and copyright statutes.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.34',
      controlTitle: 'Privacy and protection of PII',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Verify lawful basis for processing, copyright licensing, and data transfer mechanisms.'
    },
    euAiActCrosswalk: 'Art. 10.5 (Lawful sourcing and copyright compliance)',
    evidenceRequirements: ["Data Ingestion Due Diligence Records","Vendor Data Acquisition Agreements","Statutory Consent Audit Trail"]
  },
  {
    controlCode: 'A.7.4',
    domainCode: 'A.7',
    domainTitle: 'Data for AI Systems',
    title: 'Quality of data for AI systems',
    description: 'The organization shall define and apply data quality criteria for data used in AI systems, covering accuracy, completeness, integrity, representativeness, and timeliness.',
    standardGuidance: 'Deploy automated data quality profiling pipelines detecting missing values, outlier distributions, label errors, and demographic skews.',
    applicable: true,
    inclusionJustification: 'Garbage in, garbage out: robust data quality is a prerequisite for fair and reliable model inferences.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.9',
      controlTitle: 'Configuration management',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 89,
      auditGuidance: 'Automated data profiling for missing values, label noise, demographic representation, and outliers.'
    },
    euAiActCrosswalk: 'Art. 10.3 (Relevance, representativeness, and completeness of data)',
    evidenceRequirements: ["Data Quality Benchmark Suite Report","Missing Value & Outlier Profile Matrix","Dataset Representativeness Assessment"]
  },
  {
    controlCode: 'A.7.5',
    domainCode: 'A.7',
    domainTitle: 'Data for AI Systems',
    title: 'Data provenance',
    description: 'The organization shall track and document the provenance, lineage, and transformations applied to data throughout the AI system lifecycle.',
    standardGuidance: 'Utilize data versioning tooling (DVC, Delta Lake) tracking raw ingestion, feature extraction, filtering, and tokenization steps.',
    applicable: true,
    inclusionJustification: 'Enables complete reproducibility and forensic tracking of data transformations.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.5.33',
      controlTitle: 'Protection of records',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Traceability graphs connecting raw data sources to processed tensors and model weights.'
    },
    euAiActCrosswalk: 'Art. 10 & Art. 12 (Traceability of data sources and transformations)',
    evidenceRequirements: ["Data Lineage & Provenance Graph","Data Transformation Pipeline Code","DVC / Git LFS Dataset Version Hashes"]
  },
  {
    controlCode: 'A.7.6',
    domainCode: 'A.7',
    domainTitle: 'Data for AI Systems',
    title: 'Data preparation',
    description: 'The organization shall define and control processes for data preparation, including data cleaning, anonymization, pseudonymization, labeling, and augmentation.',
    standardGuidance: 'Enforce automated PII redaction, differential privacy injection where required, and dual-blind labeling protocols with inter-annotator agreement metrics.',
    applicable: true,
    inclusionJustification: 'Ensures consistent preprocessing, label integrity, and strict adherence to privacy regulations (GDPR/DPDP).',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    iso27001Crosswalk: {
      controlCode: 'A.8.11',
      controlTitle: 'Data masking',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 97,
      auditGuidance: 'PII scrubbing, tokenization, anonymization, and labeling QA protocols in preprocessing pipelines.'
    },
    euAiActCrosswalk: 'Art. 10.4 (Data preparation, cleaning, labeling, and aggregation)',
    evidenceRequirements: ["PII Scrubbing & Anonymization SOP","Annotator Agreement Benchmark Report","Data Preprocessing Pipeline Specs"]
  },
  {
    controlCode: 'A.8.2',
    domainCode: 'A.8',
    domainTitle: 'Information for Interested Parties',
    title: 'System documentation and information for users',
    description: 'The organization shall provide adequate system documentation, user manuals, instructions for use, and guidance on interpreting AI outputs.',
    standardGuidance: 'Author clear user guides detailing system capabilities, expected error rates, confidence score interpretations, and override steps.',
    applicable: true,
    inclusionJustification: 'Ensures users understand system recommendations, avoid automation bias, and know when to apply human judgment.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.5.37',
      controlTitle: 'Documented operating procedures',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Operating manuals explaining AI inference confidence scores, known failure modes, and override steps.'
    },
    euAiActCrosswalk: 'Art. 13 (Transparency and instructions for use)',
    evidenceRequirements: ["End-User Operating Manual","AI Output Interpretation Guide","Human Override Procedure Documentation"]
  },
  {
    controlCode: 'A.8.3',
    domainCode: 'A.8',
    domainTitle: 'Information for Interested Parties',
    title: 'External reporting',
    description: 'The organization shall define and implement processes for external reporting of information about AI systems to relevant interested parties, regulators, and affected individuals.',
    standardGuidance: 'Publish public AI transparency statements, model disclosures, regulatory reporting dossiers, and environmental footprint metrics.',
    applicable: true,
    inclusionJustification: 'Builds public trust, complies with statutory transparency mandates, and satisfies interested party expectations.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.5',
      controlTitle: 'Contact with special interest groups',
      relationshipType: 'SUPERSET',
      confidenceScore: 91,
      auditGuidance: 'Public AI disclosures, ESG compute energy reporting, and statutory regulatory filings.'
    },
    euAiActCrosswalk: 'Art. 71 & Art. 72 (Statutory reporting to authorities)',
    evidenceRequirements: ["Public AI Transparency Disclosure","Regulatory Notification Dossier","External Reporting Procedure"]
  },
  {
    controlCode: 'A.8.4',
    domainCode: 'A.8',
    domainTitle: 'Information for Interested Parties',
    title: 'Communication of incidents',
    description: 'The organization shall establish processes for communicating AI-related incidents, adverse outcomes, and severe model failures to affected parties and regulatory authorities.',
    standardGuidance: 'Define statutory notification timelines (e.g. 72-hour regulatory breach, mandatory disclosure of high-severity AI safety incidents).',
    applicable: true,
    inclusionJustification: 'Ensures rapid, transparent stakeholder communication in the event of algorithmic harm or data breach.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    iso27001Crosswalk: {
      controlCode: 'A.6.8',
      controlTitle: 'Information security event reporting',
      relationshipType: 'EXACT_EQUIVALENT',
      confidenceScore: 96,
      auditGuidance: 'Notification workflows for algorithmic discrimination breaches, hallucination incidents, and regulatory alerts.'
    },
    euAiActCrosswalk: 'Art. 73 (Reporting of serious incidents to authorities)',
    evidenceRequirements: ["AI Incident Notification Protocol","Template Customer Advisory Notices","Regulatory Breach Escalation Matrix"]
  },
  {
    controlCode: 'A.8.5',
    domainCode: 'A.8',
    domainTitle: 'Information for Interested Parties',
    title: 'Information for interested parties',
    description: 'The organization shall provide clear, meaningful, and accessible information to interested parties regarding the operation, capabilities, limitations, and intended use of AI systems.',
    standardGuidance: 'Provide user-friendly system explanations, terms of use, privacy notices, and AI notification banners notifying users they are interacting with an AI.',
    applicable: true,
    inclusionJustification: 'Mandatory transparency requirement ensuring users are fully informed of AI interactions and automated decisions.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.5.34',
      controlTitle: 'Privacy and protection of PII',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 92,
      auditGuidance: 'Prominent UI notices informing end users that content or decisions are generated by artificial intelligence.'
    },
    euAiActCrosswalk: 'Art. 50 (Transparency obligations for AI systems interacting with humans)',
    evidenceRequirements: ["Customer-Facing AI Disclosure UI Screenshots","Terms of Use with AI Clauses","Plain-Language Model Factsheets"]
  },
  {
    controlCode: 'A.9.2',
    domainCode: 'A.9',
    domainTitle: 'Use of AI Systems',
    title: 'Processes for responsible use of AI systems',
    description: 'The organization shall define, implement, and maintain processes for the responsible and ethical use of AI systems across operational workflows.',
    standardGuidance: 'Publish internal AI Acceptable Use Policies covering prohibited prompts, intellectual property protection, and automated decision review.',
    applicable: true,
    inclusionJustification: 'Prevents employee misuse, confidential data leakage, and unvetted shadow AI tool adoption.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    iso27001Crosswalk: {
      controlCode: 'A.5.10',
      controlTitle: 'Acceptable use of information and other associated assets',
      relationshipType: 'SUPERSET',
      confidenceScore: 95,
      auditGuidance: 'Acceptable use policies governing generative AI prompt inputs, confidential code review, and shadow AI bans.'
    },
    euAiActCrosswalk: 'Art. 26 (Obligations of deployers of high-risk AI systems)',
    evidenceRequirements: ["Workforce AI Acceptable Use Policy","Annual Policy Attestation Log","Sanctioned AI Tool Whitelist"]
  },
  {
    controlCode: 'A.9.3',
    domainCode: 'A.9',
    domainTitle: 'Use of AI Systems',
    title: 'Objectives for responsible use of AI systems',
    description: 'The organization shall establish and track measurable objectives for the responsible use of AI systems, aligning with ethical standards and risk appetite.',
    standardGuidance: 'Document specific business cases, expected ROI, efficiency gains, and risk constraints for every internal AI deployment.',
    applicable: true,
    inclusionJustification: 'Ensures AI deployments are purposeful, strategically justified, and governed by return-on-risk metrics.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.5.1',
      controlTitle: 'Policies for information security',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 90,
      auditGuidance: 'Quantitative targets for accuracy thresholds, disparate impact limits, and human-in-the-loop review rates.'
    },
    euAiActCrosswalk: 'Art. 26 (Deployer compliance and risk mitigation objectives)',
    evidenceRequirements: ["AI Business Case Charter","Strategic Objectives Alignment Review","Quarterly Value Realization Report"]
  },
  {
    controlCode: 'A.9.4',
    domainCode: 'A.9',
    domainTitle: 'Use of AI Systems',
    title: 'Intended use of the AI system',
    description: 'The organization shall define and communicate the intended use, operating boundaries, and explicit out-of-scope uses of AI systems to prevent unintended operation or misuse.',
    standardGuidance: 'Specify permitted use cases, operational constraints, and explicitly prohibited applications in user agreements and system prompts.',
    applicable: true,
    inclusionJustification: 'Prevents model misuse, operational out-of-domain errors, and regulatory non-compliance.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    iso27001Crosswalk: {
      controlCode: 'A.5.37',
      controlTitle: 'Documented operating procedures',
      relationshipType: 'SUPERSET',
      confidenceScore: 93,
      auditGuidance: 'Enforcing runtime boundaries, allowed user cohorts, and prompt guardrails preventing prohibited uses.'
    },
    euAiActCrosswalk: 'Art. 13 & Art. 26 (Operating strictly within intended purpose parameters)',
    evidenceRequirements: ["Intended Use Boundary Specification","Out-of-Scope Use Declaration","System Prompt Boundary Constraints"]
  },
  {
    controlCode: 'A.10.2',
    domainCode: 'A.10',
    domainTitle: 'Third-Party & Customer Relationships',
    title: 'Allocating responsibilities',
    description: 'The organization shall clearly define, allocate, and document responsibilities for AI activities between the organization, suppliers, partners, and customers throughout the AI value chain.',
    standardGuidance: 'Formalize shared responsibility matrices across AI foundation model providers, fine-tuning partners, application integrators, and downstream users.',
    applicable: true,
    inclusionJustification: 'Clarifies legal and operational boundaries across complex multi-stakeholder AI supply chains.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.19',
      controlTitle: 'Information security in supplier relationships',
      relationshipType: 'SUPERSET',
      confidenceScore: 94,
      auditGuidance: 'Contractual RACI matrix delineating foundation model provider vs deployer accountability.'
    },
    euAiActCrosswalk: 'Art. 25 & Art. 28 (Allocation of obligations along AI value chain)',
    evidenceRequirements: ["AI Shared Responsibility Matrix","Vendor Partner Governance Framework","Customer Terms of Service AI Addendum"]
  },
  {
    controlCode: 'A.10.3',
    domainCode: 'A.10',
    domainTitle: 'Third-Party & Customer Relationships',
    title: 'Suppliers',
    description: 'The organization shall establish and implement processes to manage risks associated with AI suppliers, including foundation model APIs, data annotation vendors, and computing platforms.',
    standardGuidance: 'Execute pre-contractual due diligence questionnaires, verify Zero Data Retention (ZDR) clauses, evaluate upstream model deprecation policies, and mandate SOC 2 / ISO 27001 evidence.',
    applicable: true,
    inclusionJustification: 'Prevents intellectual property loss, data leakage, and silent model deprecation risks from external vendors.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    iso27001Crosswalk: {
      controlCode: 'A.5.20',
      controlTitle: 'Addressing information security within supplier agreements',
      relationshipType: 'SUPERSET',
      confidenceScore: 96,
      auditGuidance: 'Contractual ZDR addenda, prompt privacy protections, and SLA guarantees for external AI APIs.'
    },
    euAiActCrosswalk: 'Art. 28 (Responsibilities of third-party model and data suppliers)',
    evidenceRequirements: ["AI Vendor Due Diligence Questionnaires","Executed Data Processing Addenda with ZDR","Annual AI Supplier Risk Review"]
  },
  {
    controlCode: 'A.10.4',
    domainCode: 'A.10',
    domainTitle: 'Third-Party & Customer Relationships',
    title: 'Customers',
    description: 'The organization shall determine and communicate customer obligations, operational prerequisites, and usage guidelines for AI systems provided to customers.',
    standardGuidance: 'Author customer integration guides, responsible use covenants, SLA commitments, and terms specifying customer responsibilities for input data hygiene and human oversight.',
    applicable: true,
    inclusionJustification: 'Safeguards the organization against downstream misuse or customer negligence when deploying customer-facing AI capabilities.',
    implementationStatus: 'Implemented',
    maturityLevel: 4,
    responsibleDepartment: 'Customer Success & Legal Affairs',
    iso27001Crosswalk: {
      controlCode: 'A.5.22',
      controlTitle: 'Monitoring, review and change management of supplier services',
      relationshipType: 'RELATED_OVERLAP',
      confidenceScore: 91,
      auditGuidance: 'Customer integration playbooks, acceptable use covenants, and downstream oversight terms.'
    },
    euAiActCrosswalk: 'Art. 13 & Art. 26 (Customer deployment instructions and safeguards)',
    evidenceRequirements: ["Customer AI Implementation Guide","Acceptable Customer Use Policy for AI APIs","Customer Onboarding Responsibility Sign-Off"]
  }
];

// Pre-seeded AI-SIA Assessment Records
export const INITIAL_AISIA_ASSESSMENTS: AISIAAssessmentRecord[] = [
  {
    id: 'AISIA-2026-001',
    systemId: 'AI-SYS-001',
    systemName: 'Underwriting Credit Risk Scorer v3.2',
    assessorName: 'Marcus Vance, PhD',
    assessorTitle: 'Lead AI Risk & Algorithmic Ethics Assessor',
    assessmentDate: '2026-08-14',
    reviewCadence: 'Quarterly',
    version: '2.1',
    intendedDomain: 'Commercial and Retail Credit Limit Underwriting',
    deploymentContext: 'Integrated into core banking origination API; processes loan applications < $250k.',
    autonomyLevel: 'HUMAN_IN_THE_LOOP',
    targetStakeholders: ['Small Business Borrowers', 'Credit Underwriters', 'Banking Regulators'],
    individualRights: {
      adverseOutcomeSeverity: 4, // High impact on access to capital
      discriminationBiasPotential: 3, // Potential demographic or regional bias
      privacyIntrusionLevel: 2, // Uses standard credit bureau & banking history
      explainabilityBarrier: 3, // Gradient boosted trees require SHAP explainers
      notes: 'Potential adverse action notices required by Fair Credit Reporting Act.'
    },
    societalImpact: {
      criticalInfrastructureReliance: 3,
      disinformationHallucinationRisk: 1, // Deterministic numerical model, not LLM
      environmentalCarbonFootprint: 1, // Low compute footprint
      vulnerablePopulationExposure: 4, // Directly impacts underbanked applicants
      notes: 'Monitored under EEOC 4/5ths rule and MAS FEAT fairness principles.'
    },
    organizationalRisk: {
      regulatoryNonComplianceExposure: 4, // Strict banking regulations
      intellectualPropertyInfringement: 1, // Proprietary internal weights
      reputationalDamagePotential: 4, // Severe brand harm if discriminatory outcomes occur
      modelDriftOperationalInstability: 3, // Macroeconomic inflation drift
      notes: 'Quarterly Population Stability Index (PSI) monitoring enforced.'
    },
    appliedMitigations: [
      'Disparate impact analysis with re-weighing algorithm (Fairlearn)',
      'Mandatory Human-in-the-loop review for credit denials and borderline scores (0.45 - 0.65)',
      'SHAP value feature contribution generation for adverse action letters',
      'Real-time Population Stability Index (PSI) drift monitoring with 0.10 threshold'
    ],
    mitigationEffectiveness: 42, // 42% risk reduction
    inherentImpactScore: 78,
    residualImpactScore: 45,
    derivedRiskTier: 'HIGH_RISK',
    mandatoryControls: ['A.5.1', 'A.6.3', 'A.7.3', 'A.8.2', 'A.9.2'],
    approvalStatus: 'APPROVED',
    approverComments: 'Approved conditionally with requirement for monthly bias audits and mandatory human sign-off on credit denials.',
    approvedBy: 'Elena Rostova, Lead AI Ethics Officer & CISO',
    approvalDate: '2026-08-18',
    cryptographicDigest: 'sha256-8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b'
  },
  {
    id: 'AISIA-2026-002',
    systemId: 'AI-SYS-002',
    systemName: 'Omnichannel Customer Support Copilot',
    assessorName: 'Elena Rostova',
    assessorTitle: 'Chief AI Ethics & Governance Architect',
    assessmentDate: '2026-08-22',
    reviewCadence: 'Bi-Annual',
    version: '1.4',
    intendedDomain: 'Customer Service Knowledge Retrieval & Ticket Resolution',
    deploymentContext: 'Public-facing chat widget and internal support agent recommendation copilot.',
    autonomyLevel: 'HUMAN_ON_THE_LOOP',
    targetStakeholders: ['Bank Customers', 'Support Agents', 'IT Helpdesk'],
    individualRights: {
      adverseOutcomeSeverity: 2,
      discriminationBiasPotential: 2,
      privacyIntrusionLevel: 3, // Handles customer chat text that may contain PII
      explainabilityBarrier: 3, // Large Language Model RAG pipeline
      notes: 'Requires robust PII stripping before vector storage.'
    },
    societalImpact: {
      criticalInfrastructureReliance: 2,
      disinformationHallucinationRisk: 4, // LLM hallucination risk
      environmentalCarbonFootprint: 2, // Hosted API inference
      vulnerablePopulationExposure: 2,
      notes: 'NeMo Guardrails deployed to intercept financial advice requests.'
    },
    organizationalRisk: {
      regulatoryNonComplianceExposure: 3,
      intellectualPropertyInfringement: 2,
      reputationalDamagePotential: 4, // Hallucinated promises or offensive responses
      modelDriftOperationalInstability: 2,
      notes: 'Customer chat disclaimers explicitly label AI interaction.'
    },
    appliedMitigations: [
      'Microsoft Presidio PII anonymizer stripping card numbers and SSNs',
      'NeMo Guardrails active for prompt injection and topic boundaries',
      'Context grounding verification (RAG-triad evaluation) with 0.85 minimum threshold',
      'Mandatory disclaimer indicating AI generation with one-click human escalation'
    ],
    mitigationEffectiveness: 48,
    inherentImpactScore: 66,
    residualImpactScore: 34,
    derivedRiskTier: 'MEDIUM_RISK',
    mandatoryControls: ['A.7.4', 'A.8.2', 'A.9.2', 'A.10.2', 'A.10.3'],
    approvalStatus: 'APPROVED',
    approverComments: 'Verified zero-data-retention agreement with cloud provider and verified prompt sanitization filters.',
    approvedBy: 'David Vance, Head of GRC & Security',
    approvalDate: '2026-08-25',
    cryptographicDigest: 'sha256-1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c'
  },
  {
    id: 'AISIA-2026-003',
    systemId: 'AI-SYS-003',
    systemName: 'Anti-Money Laundering (AML) Anomaly Detector',
    assessorName: 'Dr. Aris Thorne',
    assessorTitle: 'Financial Crime & Graph Analytics Specialist',
    assessmentDate: '2026-09-01',
    reviewCadence: 'Quarterly',
    version: '3.0',
    intendedDomain: 'Sanctions Evasion & Graph-based Fraud Detection',
    deploymentContext: 'Batch and near-real-time streaming transaction analysis across SWIFT and FAST networks.',
    autonomyLevel: 'HUMAN_IN_THE_LOOP',
    targetStakeholders: ['Financial Crime Compliance Investigators', 'Correspondent Banks', 'Financial Intelligence Unit'],
    individualRights: {
      adverseOutcomeSeverity: 5, // Bank account freeze, SAR filing, criminal inquiry
      discriminationBiasPotential: 3, // Regional / geographic high-risk correlation
      privacyIntrusionLevel: 4, // Comprehensive transaction history and counterparty analysis
      explainabilityBarrier: 4, // Graph Convolutional Network subgraphs
      notes: 'Requires sub-graph visual evidence packages for compliance officers.'
    },
    societalImpact: {
      criticalInfrastructureReliance: 4, // Prevents terrorist financing and illicit flows
      disinformationHallucinationRisk: 1,
      environmentalCarbonFootprint: 2,
      vulnerablePopulationExposure: 3,
      notes: 'Ensures innocent individuals are not erroneously unbanked.'
    },
    organizationalRisk: {
      regulatoryNonComplianceExposure: 5, // Catastrophic regulatory fines if sanctions missed
      intellectualPropertyInfringement: 1,
      reputationalDamagePotential: 5,
      modelDriftOperationalInstability: 4, // Rapid evolution of laundering typologies
      notes: 'Zero automated account closures permitted without human officer sign-off.'
    },
    appliedMitigations: [
      'Strict Human-in-the-Loop: Anomaly scores trigger investigator triage; no automated account freezes',
      'Visual GNN Subgraph explainer showing specific transactional loops',
      'Regular typologies retuning against updated FATF & MAS advisories',
      'Independent red-teaming evasion testing by tier-1 external audit firm'
    ],
    mitigationEffectiveness: 38,
    inherentImpactScore: 89,
    residualImpactScore: 55,
    derivedRiskTier: 'HIGH_RISK',
    mandatoryControls: ['A.5.1', 'A.6.3', 'A.7.2', 'A.8.2', 'A.9.2', 'A.9.4'],
    approvalStatus: 'CONDITIONALLY_APPROVED',
    approverComments: 'Conditionally approved pending final validation of the new smurfing detection graph weights by October 1.',
    approvedBy: 'Elena Rostova, Chief AI Ethics Architect',
    approvalDate: '2026-09-04',
    cryptographicDigest: 'sha256-4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d'
  }
];

// Pre-seeded Third-Party AI Supplier Due Diligence Records
export const INITIAL_AI_SUPPLIER_DILIGENCE_RECORDS: AISupplierDueDiligenceRecord[] = [
  {
    id: 'SUP-AI-001',
    supplierName: 'Microsoft Azure OpenAI Service',
    serviceName: 'Azure OpenAI Enterprise API (GPT-4o & Text-Embedding-3)',
    category: 'Foundation Model API',
    modelFamiliesUsed: ['GPT-4o', 'GPT-4o-mini', 'text-embedding-3-large'],
    businessOwner: 'Enterprise Architecture & Cloud SecOps',
    contactEmail: 'azure-security@microsoft.com',
    contractRenewalDate: '2027-03-31',
    riskRating: 'APPROVED_FOR_PRODUCTION',
    zeroDataRetention: true,
    trainingExemptionGuaranteed: true,
    outputOwnershipConfirmed: true,
    ipIndemnificationProvided: true,
    dataResidencyOption: 'Singapore Local Region (Southeast Asia)',
    availabilitySla: '99.95%',
    p95LatencyGuarantee: '< 320ms',
    soc2Type2Verified: true,
    iso27001Certified: true,
    iso42001Compliant: true,
    dpaSignedDate: '2025-11-15',
    dpaDocumentRef: 'MSFT-DPA-2025-SG-SEC-09',
    overallScore: 96,
    lastAuditDate: '2026-07-20',
    nextAuditDueDate: '2027-01-20',
    checkItems: [
      {
        id: 'CHK-01',
        name: 'Zero Data Retention (ZDR) Verification',
        description: 'Verifies that prompt and completion payloads are not cached on disk beyond immediate inference execution.',
        status: 'PASS',
        evidenceCitation: 'Azure OpenAI Customer Data Protection Addendum Section 3.2 - Customer Prompts Exemption',
        verifiedAt: '2026-07-20',
        notes: 'Signed modified SLA with Abuse Monitoring opt-out exemption approved for financial services compliance.'
      },
      {
        id: 'CHK-02',
        name: 'Training Data Exclusion Guarantee',
        description: 'Vendor contractually covenants that customer inputs are strictly never used to train public foundation models.',
        status: 'PASS',
        evidenceCitation: 'Enterprise Terms Section 4.1: "Microsoft does not use Customer Data to train, retrain, or improve foundational models."',
        verifiedAt: '2026-07-20',
        notes: 'Enforced via tenant policy at organization level.'
      },
      {
        id: 'CHK-03',
        name: 'Model Output IP & Weights Ownership',
        description: 'Customer retains full ownership of all generated completions, representations, and derived embeddings.',
        status: 'PASS',
        evidenceCitation: 'Commercial Terms Section 5.3: Ownership of Output Artifacts',
        verifiedAt: '2026-07-20',
        notes: 'Customer owns all copyright and IP rights in generated text.'
      },
      {
        id: 'CHK-04',
        name: 'Copyright & Patent Indemnification',
        description: 'Vendor provides defense and indemnification against third-party copyright claims regarding model output.',
        status: 'PASS',
        evidenceCitation: 'Microsoft Copilot Copyright Commitment Addendum (Unlimited Cap)',
        verifiedAt: '2026-07-20',
        notes: 'Requires default safety filters to be left enabled.'
      },
      {
        id: 'CHK-05',
        name: 'Data Residency & Sovereign Boundary',
        description: 'Prompt vectors and inference processing stay strictly within designated geographical boundaries.',
        status: 'PASS',
        evidenceCitation: 'Azure Singapore (Southeast Asia) Geofenced Deployment Certificate',
        verifiedAt: '2026-07-20',
        notes: 'Cross-border data transfer disabled via Azure Policy enforcement.'
      },
      {
        id: 'CHK-06',
        name: 'SLA Uptime & Latency Guarantees',
        description: 'Financial penalty credits for downtime below 99.9% and p95 latency under 500ms.',
        status: 'PASS',
        evidenceCitation: 'Azure OpenAI Enterprise Service Level Agreement v2.4',
        verifiedAt: '2026-07-20',
        notes: 'Provisioned Throughput Units (PTU) reserved for predictable latency.'
      },
      {
        id: 'CHK-07',
        name: 'Model Deprecation Notice SLA',
        description: 'Advance notice SLA before model version checkpoints are discontinued.',
        status: 'PASS',
        evidenceCitation: 'Azure AI Lifecycle Policy: Mandatory 6-month deprecation warning',
        verifiedAt: '2026-07-20',
        notes: 'Ensures sufficient lead time for regression and prompt testing.'
      }
    ]
  },
  {
    id: 'SUP-AI-002',
    supplierName: 'Amazon Web Services (AWS Bedrock)',
    serviceName: 'AWS Bedrock (Anthropic Claude 3.5 Sonnet & Titan Embeddings)',
    category: 'Foundation Model API',
    modelFamiliesUsed: ['Claude 3.5 Sonnet', 'Claude 3 Haiku', 'Amazon Titan v2'],
    businessOwner: 'Data Science & Platform Engineering',
    contactEmail: 'aws-ai-compliance@amazon.com',
    contractRenewalDate: '2026-12-15',
    riskRating: 'APPROVED_FOR_PRODUCTION',
    zeroDataRetention: true,
    trainingExemptionGuaranteed: true,
    outputOwnershipConfirmed: true,
    ipIndemnificationProvided: true,
    dataResidencyOption: 'ap-southeast-1 (Singapore)',
    availabilitySla: '99.9%',
    p95LatencyGuarantee: '< 380ms',
    soc2Type2Verified: true,
    iso27001Certified: true,
    iso42001Compliant: true,
    dpaSignedDate: '2025-10-01',
    dpaDocumentRef: 'AWS-BEDROCK-DPA-2025-081',
    overallScore: 94,
    lastAuditDate: '2026-06-18',
    nextAuditDueDate: '2026-12-18',
    checkItems: [
      {
        id: 'CHK-01',
        name: 'Zero Data Retention (ZDR) Verification',
        description: 'Bedrock does not log customer content unless CloudWatch logs are explicitly enabled in customer VPC.',
        status: 'PASS',
        evidenceCitation: 'AWS Bedrock Security Documentation & VPC PrivateLink Architecture',
        verifiedAt: '2026-06-18',
        notes: 'All model inference traffic routed through private AWS VPC endpoints.'
      },
      {
        id: 'CHK-02',
        name: 'Training Data Exclusion Guarantee',
        description: 'Third-party model providers on Bedrock (Anthropic, Cohere) cannot access prompts for training.',
        status: 'PASS',
        evidenceCitation: 'AWS Service Terms Section 50.10: Data Isolation for Foundation Models',
        verifiedAt: '2026-06-18',
        notes: 'Anthropic contractual guarantee passed through AWS Marketplace.'
      },
      {
        id: 'CHK-03',
        name: 'Model Output IP & Weights Ownership',
        description: 'Customer retains full ownership of output tokens and fine-tuned adapter weights.',
        status: 'PASS',
        evidenceCitation: 'AWS Customer Agreement Section 8.2: Intellectual Property',
        verifiedAt: '2026-06-18',
        notes: 'Adapter checkpoints stored in customer KMS-encrypted S3 bucket.'
      },
      {
        id: 'CHK-04',
        name: 'Copyright & Patent Indemnification',
        description: 'Vendor indemnification for foundation model outputs.',
        status: 'PASS',
        evidenceCitation: 'AWS Generative AI IP Indemnity Coverage Terms',
        verifiedAt: '2026-06-18',
        notes: 'Standard enterprise indemnity applies.'
      },
      {
        id: 'CHK-05',
        name: 'Data Residency & Sovereign Boundary',
        description: 'Inference executed strictly in AWS Singapore region.',
        status: 'PASS',
        evidenceCitation: 'AWS Region Specification: ap-southeast-1',
        verifiedAt: '2026-06-18',
        notes: 'Cross-region model inference disabled via IAM SCP guardrails.'
      },
      {
        id: 'CHK-06',
        name: 'SLA Uptime & Latency Guarantees',
        description: '99.9% uptime SLA across availability zones.',
        status: 'PASS',
        evidenceCitation: 'AWS Bedrock Service Level Agreement',
        verifiedAt: '2026-06-18',
        notes: 'Multi-AZ deployment active.'
      },
      {
        id: 'CHK-07',
        name: 'Model Deprecation Notice SLA',
        description: 'Legacy checkpoint deprecation notifications.',
        status: 'FLAGGED',
        evidenceCitation: 'Bedrock Model Version Notice: 90-day notification timeline',
        verifiedAt: '2026-06-18',
        notes: 'Flagged for monitoring: 90 days notice requires rapid regression suite turnaround.'
      }
    ]
  },
  {
    id: 'SUP-AI-003',
    supplierName: 'OpenAI Direct API (Tier 5)',
    serviceName: 'OpenAI Direct Enterprise API',
    category: 'Foundation Model API',
    modelFamiliesUsed: ['GPT-4-Turbo', 'o1-preview', 'Whisper-large-v3'],
    businessOwner: 'R&D Innovation Lab',
    contactEmail: 'enterprise-security@openai.com',
    contractRenewalDate: '2026-10-31',
    riskRating: 'RESTRICTED_PILOT_ONLY',
    zeroDataRetention: true,
    trainingExemptionGuaranteed: true,
    outputOwnershipConfirmed: true,
    ipIndemnificationProvided: true,
    dataResidencyOption: 'US-East Default (No SG Local Inference Option)',
    availabilitySla: '99.5%',
    p95LatencyGuarantee: '< 650ms (Variable)',
    soc2Type2Verified: true,
    iso27001Certified: true,
    iso42001Compliant: false,
    dpaSignedDate: '2025-09-12',
    dpaDocumentRef: 'OAI-ENT-DPA-2025-998',
    overallScore: 78,
    lastAuditDate: '2026-05-10',
    nextAuditDueDate: '2026-11-10',
    checkItems: [
      {
        id: 'CHK-01',
        name: 'Zero Data Retention (ZDR) Verification',
        description: 'Zero Data Retention configuration on OpenAI Enterprise endpoints.',
        status: 'PASS',
        evidenceCitation: 'OpenAI Business Terms Section 3: Zero Data Retention (ZDR) Certificate',
        verifiedAt: '2026-05-10',
        notes: 'Confirmed 0-day retention flag enabled on organization API keys.'
      },
      {
        id: 'CHK-02',
        name: 'Training Data Exclusion Guarantee',
        description: 'Customer API inputs not used for training.',
        status: 'PASS',
        evidenceCitation: 'OpenAI Enterprise Privacy Policy: "We do not train on business data."',
        verifiedAt: '2026-05-10',
        notes: 'Verified.'
      },
      {
        id: 'CHK-03',
        name: 'Model Output IP & Weights Ownership',
        description: 'Customer owns completions and outputs.',
        status: 'PASS',
        evidenceCitation: 'OpenAI Terms of Use Section 3.a',
        verifiedAt: '2026-05-10',
        notes: 'Assigned to customer.'
      },
      {
        id: 'CHK-04',
        name: 'Copyright & Patent Indemnification',
        description: 'Copyright Shield protection.',
        status: 'PASS',
        evidenceCitation: 'OpenAI Copyright Shield terms for API customers',
        verifiedAt: '2026-05-10',
        notes: 'Standard indemnification.'
      },
      {
        id: 'CHK-05',
        name: 'Data Residency & Sovereign Boundary',
        description: 'Local data residency within Singapore.',
        status: 'FAIL',
        evidenceCitation: 'Inference traffic routed through US-East and EU clusters only',
        verifiedAt: '2026-05-10',
        notes: 'FAILED: Cannot host banking customer PII. Restricted to internal developer sandbox and anonymized pilot workflows.'
      },
      {
        id: 'CHK-06',
        name: 'SLA Uptime & Latency Guarantees',
        description: 'SLA uptime guarantee.',
        status: 'FLAGGED',
        evidenceCitation: 'Direct API SLA is 99.5% with no financial credit automatic reimbursement',
        verifiedAt: '2026-05-10',
        notes: 'Variable latency during peak US hours.'
      },
      {
        id: 'CHK-07',
        name: 'ISO 42001 Certification Status',
        description: 'Vendor ISO 42001 compliance certification.',
        status: 'FLAGGED',
        evidenceCitation: 'Vendor in progress for ISO 42001; SOC 2 Type II active',
        verifiedAt: '2026-05-10',
        notes: 'Requested Stage 2 certificate upon publication.'
      }
    ]
  },
  {
    id: 'SUP-AI-004',
    supplierName: 'Google Cloud Vertex AI',
    serviceName: 'GCP Vertex AI (Gemini 1.5 Pro & Multimodal Embeddings)',
    category: 'Foundation Model API',
    modelFamiliesUsed: ['Gemini 1.5 Pro', 'Gemini 1.5 Flash', 'Gecko Embedding v004'],
    businessOwner: 'Enterprise Data Lake & Analytics Team',
    contactEmail: 'cloud-compliance@google.com',
    contractRenewalDate: '2027-06-30',
    riskRating: 'APPROVED_FOR_PRODUCTION',
    zeroDataRetention: true,
    trainingExemptionGuaranteed: true,
    outputOwnershipConfirmed: true,
    ipIndemnificationProvided: true,
    dataResidencyOption: 'asia-southeast1 (Jurong West, Singapore)',
    availabilitySla: '99.95%',
    p95LatencyGuarantee: '< 290ms',
    soc2Type2Verified: true,
    iso27001Certified: true,
    iso42001Compliant: true,
    dpaSignedDate: '2026-01-20',
    dpaDocumentRef: 'GCP-VERTEX-DPA-2026-SG-01',
    overallScore: 97,
    lastAuditDate: '2026-08-05',
    nextAuditDueDate: '2027-02-05',
    checkItems: [
      {
        id: 'CHK-01',
        name: 'Zero Data Retention (ZDR) Verification',
        description: 'Zero data logging on Vertex AI customer calls.',
        status: 'PASS',
        evidenceCitation: 'Google Cloud Data Governance & Vertex AI Security Whitepaper',
        verifiedAt: '2026-08-05',
        notes: 'Customer data is processed in ephemeral memory and discarded upon token stream completion.'
      },
      {
        id: 'CHK-02',
        name: 'Training Data Exclusion Guarantee',
        description: 'Contractual guarantee that customer prompts are not used to train Gemini models.',
        status: 'PASS',
        evidenceCitation: 'Google Cloud Terms: "Your data is not used to train Google models without permission."',
        verifiedAt: '2026-08-05',
        notes: 'Confirmed in Master Services Agreement.'
      },
      {
        id: 'CHK-03',
        name: 'Model Output IP & Weights Ownership',
        description: 'Customer owns all generated output and fine-tuned LoRA adapters.',
        status: 'PASS',
        evidenceCitation: 'Google Cloud Service Specific Terms: Generative AI Intellectual Property',
        verifiedAt: '2026-08-05',
        notes: 'Customer holds all commercial rights.'
      },
      {
        id: 'CHK-04',
        name: 'Copyright & Patent Indemnification',
        description: 'Comprehensive Generative AI Indemnification.',
        status: 'PASS',
        evidenceCitation: 'Google Cloud Generative AI Indemnification Program (Uncapped)',
        verifiedAt: '2026-08-05',
        notes: 'Covers training data and generated output claims.'
      },
      {
        id: 'CHK-05',
        name: 'Data Residency & Sovereign Boundary',
        description: 'Local processing inside Singapore Jurong West data center.',
        status: 'PASS',
        evidenceCitation: 'GCP Region: asia-southeast1 (Singapore)',
        verifiedAt: '2026-08-05',
        notes: 'All compute and storage localized.'
      },
      {
        id: 'CHK-06',
        name: 'SLA Uptime & Latency Guarantees',
        description: '99.95% availability SLA with sub-300ms p95 latency.',
        status: 'PASS',
        evidenceCitation: 'Vertex AI Service Level Agreement',
        verifiedAt: '2026-08-05',
        notes: 'Exceeds financial services requirements.'
      },
      {
        id: 'CHK-07',
        name: 'ISO 42001 Certification Status',
        description: 'ISO/IEC 42001:2023 certified infrastructure.',
        status: 'PASS',
        evidenceCitation: 'Google Cloud ISO/IEC 42001:2023 Certificate (BSI)',
        verifiedAt: '2026-08-05',
        notes: 'Audited and verified by BSI.'
      }
    ]
  }
];

export const INITIAL_AI_SUPPLIER_RECORDS = INITIAL_AI_SUPPLIER_DILIGENCE_RECORDS;
