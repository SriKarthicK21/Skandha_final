// ============================================================================
// SKANDA ENTERPRISE GRC: ISO/IEC 42001:2023 MASTER DATA REGISTRY
// Artificial Intelligence Management System (AIMS)
// Standards Alignment: Normative Clauses 4-10 & Annex A Controls (A.2 to A.10)
// Path: src/data/iso42001MasterData.ts
// ============================================================================

import { ControlItem } from '../types';
import { CrossFrameworkMappingRule } from '../types/regulatoryTypes';

export interface ISO42001ClauseSubItem {
  code: string;
  title: string;
  requirement: string;
  guidance: string;
  auditCheck: string;
  deliverable: string;
}

export interface ISO42001ClauseItem {
  clauseNumber: string;
  title: string;
  complianceStatus: 'Compliant' | 'In Progress' | 'Action Required';
  subClauses: ISO42001ClauseSubItem[];
}

// ----------------------------------------------------------------------------
// NORMATIVE CLAUSES 4–10 OF ISO/IEC 42001:2023
// ----------------------------------------------------------------------------
export const ISO42001_CLAUSES_4_10: ISO42001ClauseItem[] = [
  {
    clauseNumber: '4',
    title: 'Context of the Organization',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '4.1',
        title: 'Understanding the organization and its context',
        requirement: 'The organization shall determine external and internal issues relevant to its purpose that affect its ability to achieve the intended results of its AIMS, distinguishing whether the organization is an AI developer, AI deployer, AI procurer, or operator.',
        guidance: 'Evaluate technical capabilities, regulatory requirements (EU AI Act, MAS FEAT, US NIST AI RMF), market drivers, and ethical constraints across the AI value chain.',
        auditCheck: 'Is an organizational context register maintained distinguishing AI developer vs. deployer roles?',
        deliverable: 'Organizational AI Context Dossier & Role Boundary Statement'
      },
      {
        code: '4.2',
        title: 'Understanding the needs and expectations of interested parties',
        requirement: 'The organization shall determine interested parties relevant to the AIMS, their requirements, and which of these requirements will be addressed through the AIMS.',
        guidance: 'Map requirements from customers, regulators, employees, subjects of AI inferences, civil society, and AI supply chain vendors.',
        auditCheck: 'Does the stakeholder register capture affected groups and algorithmic transparency expectations?',
        deliverable: 'AIMS Stakeholder Register & Regulatory Applicability Matrix'
      },
      {
        code: '4.3',
        title: 'Determining the scope of the AI management system',
        requirement: 'The organization shall determine the boundaries and applicability of the AIMS to establish its scope, considering organizational context, interfaces, internal and externally sourced AI systems.',
        guidance: 'Document physical, organizational, and technological boundaries for all in-scope models, datasets, inference APIs, and embedded generative AI tools.',
        auditCheck: 'Is the AIMS Scope Statement formally documented, approved by leadership, and publicly summarized?',
        deliverable: 'Formal AIMS Scope Statement & Boundary Architecture Diagram'
      },
      {
        code: '4.4',
        title: 'AI management system',
        requirement: 'The organization shall establish, implement, maintain and continually improve an AIMS, including the processes needed and their interactions, in accordance with ISO/IEC 42001:2023.',
        guidance: 'Define end-to-end AIMS lifecycle processes integrated into existing enterprise IT and GRC frameworks.',
        auditCheck: 'Are AIMS core processes identified, documented, and reviewed for operational efficacy?',
        deliverable: 'AIMS Process Architecture & Lifecycle Integration Charter'
      }
    ]
  },
  {
    clauseNumber: '5',
    title: 'Leadership & AI Governance',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '5.1',
        title: 'Leadership and commitment',
        requirement: 'Top management shall demonstrate leadership and commitment with respect to the AIMS by establishing policies, ensuring resources, promoting ethical culture, and supporting AI governance roles.',
        guidance: 'Executive leadership must allocate compute/engineering budget, ratify AI governance charters, and ensure alignment with business strategy.',
        auditCheck: 'Are board minutes and executive signatures present on the AI Governance Charter and resource commitments?',
        deliverable: 'Executive Leadership Commitment Record & AIMS Budget Authorization'
      },
      {
        code: '5.2',
        title: 'AI policy',
        requirement: 'Top management shall establish an AI policy that is appropriate to the organization, provides a framework for setting AI objectives, commits to ethical principles, and is communicated within the organization.',
        guidance: 'Formulate an enterprise Responsible AI Policy covering fairness, transparency, accountability, safety, privacy, and robust human oversight.',
        auditCheck: 'Has the AI Policy been endorsed by C-level leadership, communicated, and acknowledged by relevant personnel?',
        deliverable: 'Approved Enterprise Responsible AI Policy & Workforce Attestation Log'
      },
      {
        code: '5.3',
        title: 'Organizational roles, responsibilities and authorities',
        requirement: 'Top management shall ensure that the responsibilities and authorities for roles relevant to the AIMS are assigned and communicated throughout the organization.',
        guidance: 'Appoint an AI Governance Committee, AI System Owners, ML Engineers, Data Stewards, and AI Ethics/Risk Officers with documented RACI charts.',
        auditCheck: 'Are AI roles clearly documented in job descriptions, RACI matrices, and escalation protocols?',
        deliverable: 'AIMS RACI Matrix & AI Governance Committee Terms of Reference'
      }
    ]
  },
  {
    clauseNumber: '6',
    title: 'Planning, AI Risk & Impact Assessment',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '6.1.1',
        title: 'Actions to address risks and opportunities - General',
        requirement: 'When planning for the AIMS, the organization shall consider the issues referred to in 4.1 and requirements in 4.2 to determine risks and opportunities that need to be addressed.',
        guidance: 'Identify strategic, operational, reputational, and compliance opportunities and risks arising from AI deployment.',
        auditCheck: 'Are strategic AI risks and opportunities formally cataloged and linked to AIMS objectives?',
        deliverable: 'AIMS Strategic Risk & Opportunity Assessment Ledger'
      },
      {
        code: '6.1.2',
        title: 'AI risk assessment',
        requirement: 'The organization shall define and apply an AI risk assessment process that establishes risk criteria, identifies AI risks (including hallucination, bias, poisoning, safety failures, and misuse), and evaluates their severity.',
        guidance: 'Utilize ISO 31000 and ISO/IEC 23894 guidance to assess likelihood and impact across technical and societal dimensions.',
        auditCheck: 'Is an AI risk register maintained with quantitative inherent and residual scoring across distinct AI scenarios?',
        deliverable: 'Enterprise AI Risk Register (ISO 23894 / ISO 42001 Cl 6.1.2)'
      },
      {
        code: '6.1.3',
        title: 'AI risk treatment',
        requirement: 'The organization shall define and apply an AI risk treatment process to select appropriate treatment options, determine necessary controls, compare them with Annex A, and produce a Statement of Applicability (SoA).',
        guidance: 'Map controls to treated risks, formulate risk treatment plans, justify inclusions and exclusions from Annex A, and obtain residual risk acceptance.',
        auditCheck: 'Is the Statement of Applicability (SoA) formally generated from actual risk treatment decisions with documented justifications?',
        deliverable: 'Approved AI Risk Treatment Plan & Statement of Applicability (SoA)'
      },
      {
        code: '6.1.4',
        title: 'AI system impact assessment (AI-SIA)',
        requirement: 'The organization shall define, implement and maintain a process for assessing the potential impacts of AI systems on individuals, groups of individuals, and society throughout their life cycle.',
        guidance: 'Conduct formal AI-SIA evaluating foreseeable misuse, adverse outcomes, fundamental rights, fairness metrics (disparate impact), and safety.',
        auditCheck: 'Are documented AI System Impact Assessments signed and archived for all production models?',
        deliverable: 'Signed AI System Impact Assessment (AI-SIA) Dossiers'
      },
      {
        code: '6.2',
        title: 'AI objectives and planning to achieve them',
        requirement: 'The organization shall establish measurable AI objectives at relevant functions and levels, determining what will be done, what resources are required, who will be responsible, and how results will be evaluated.',
        guidance: 'Establish verifiable metrics for algorithmic accuracy, disparate impact thresholds (>0.85), maximum drift tolerance, and audit readiness.',
        auditCheck: 'Are AI governance objectives monitored on a defined schedule with quantifiable targets?',
        deliverable: 'AIMS Measurable Objectives Register & Quarterly Achievement Scorecards'
      },
      {
        code: '6.3',
        title: 'Planning of changes',
        requirement: 'When the organization determines the need for changes to the AIMS or in-scope AI systems, the changes shall be carried out in a planned and systematic manner.',
        guidance: 'Implement structured change management for model weight updates, fine-tuning datasets, architectural revisions, and cloud inference provider transitions.',
        auditCheck: 'Are significant model updates and dataset revisions governed by formal change impact assessments?',
        deliverable: 'AI Change Management Register & Model Release Impact Records'
      }
    ]
  },
  {
    clauseNumber: '7',
    title: 'Support, Resources & Competence',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '7.1',
        title: 'Resources',
        requirement: 'The organization shall determine and provide the resources needed for the establishment, implementation, maintenance and continual improvement of the AIMS.',
        guidance: 'Provision secure compute/GPU infrastructure, specialized MLOps tooling, testing frameworks, and skilled personnel.',
        auditCheck: 'Are computational resources, GPU capacities, and budget allocations formally monitored and sufficient?',
        deliverable: 'AIMS Resource & Infrastructure Allocation Register'
      },
      {
        code: '7.2',
        title: 'Competence',
        requirement: 'The organization shall determine necessary competence of persons doing work under its control affecting AI performance, ensure they are competent through education or training, and retain documented evidence.',
        guidance: 'Establish competence matrices covering ML engineering, AI ethics, prompt security, bias testing, and AIMS auditing.',
        auditCheck: 'Are training logs and competency assessments archived for all personnel developing or overseeing AI systems?',
        deliverable: 'AI Workforce Competence Matrix & Training Verification Records'
      },
      {
        code: '7.3',
        title: 'Awareness',
        requirement: 'Persons doing work under the organization control shall be aware of the AI policy, their contribution to AIMS effectiveness, and the implications of not conforming with AIMS requirements.',
        guidance: 'Conduct mandatory workforce training on acceptable use of AI, shadow AI risks, reporting concerns, and algorithmic transparency.',
        auditCheck: 'Is workforce attendance and comprehension tracked for annual responsible AI awareness programs?',
        deliverable: 'Workforce Responsible AI Awareness Curriculum & Completion Log'
      },
      {
        code: '7.4',
        title: 'Communication',
        requirement: 'The organization shall determine the need for internal and external communications relevant to the AIMS, including what, when, with whom, and how to communicate.',
        guidance: 'Establish communication protocols for AI system transparency reports, incident disclosures, stakeholder feedback, and internal steering briefings.',
        auditCheck: 'Are internal escalation paths and external stakeholder communication mechanisms operational?',
        deliverable: 'AIMS Stakeholder Communication Plan & Transparency Reporting SOP'
      },
      {
        code: '7.5',
        title: 'Documented information',
        requirement: 'The AIMS shall include documented information required by ISO/IEC 42001 and determined by the organization as necessary for effectiveness, including creation, updating, versioning, and access control.',
        guidance: 'Implement version-controlled repositories for model cards, data provenance sheets, system architectures, and evidence dossiers with cryptographic integrity.',
        auditCheck: 'Is documented information protected against unauthorized alteration and retained according to statutory schedules?',
        deliverable: 'Controlled AIMS Document Repository & Version Control Register'
      }
    ]
  },
  {
    clauseNumber: '8',
    title: 'Operation & AI Lifecycle Governance',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '8.1',
        title: 'Operational planning and control',
        requirement: 'The organization shall plan, implement and control processes needed to meet requirements, implementing the actions determined in Clause 6 by establishing criteria for AI lifecycle processes and keeping documented information.',
        guidance: 'Enforce stage gates across AI system lifecycle: Requirements -> Design -> Data Preparation -> Training -> Validation -> Deployment -> Operation -> Retirement.',
        auditCheck: 'Are formal stage-gate approval records enforced prior to promoting models from staging to production?',
        deliverable: 'AI System Lifecycle Gate Procedure & Release Sign-Off Logs'
      },
      {
        code: '8.2',
        title: 'AI risk assessment (operational execution)',
        requirement: 'The organization shall execute the AI risk assessment process at planned intervals or when significant changes are proposed or occur.',
        guidance: 'Re-assess risks when fine-tuning models on novel customer data, switching inference endpoints, or entering new regulatory jurisdictions.',
        auditCheck: 'Are operational AI risk assessments performed and documented upon significant model or data revisions?',
        deliverable: 'Operational AI Risk Re-Evaluation Dossiers'
      },
      {
        code: '8.3',
        title: 'AI risk treatment (operational execution)',
        requirement: 'The organization shall implement the AI risk treatment plan and retain documented information of the results of the treatment.',
        guidance: 'Verify operational effectiveness of guardrails (NeMo, Llama Guard), output filtering, human underwriter reviews, and circuit breakers.',
        auditCheck: 'Are risk treatment controls verified in operational environments with test records?',
        deliverable: 'Risk Treatment Operational Implementation Evidence Records'
      },
      {
        code: '8.4',
        title: 'AI system impact assessment (operational execution)',
        requirement: 'The organization shall execute the AI system impact assessment process for planned AI systems and when significant changes occur to deployed systems.',
        guidance: 'Continuously assess real-world impacts, telemetry anomaly trends, user feedback, and adverse demographic outcomes.',
        auditCheck: 'Are periodic post-deployment impact assessments conducted for live customer-facing models?',
        deliverable: 'Post-Deployment AI Impact Monitoring Reports'
      }
    ]
  },
  {
    clauseNumber: '9',
    title: 'Performance Evaluation & Model Auditing',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '9.1',
        title: 'Monitoring, measurement, analysis and evaluation',
        requirement: 'The organization shall determine what needs to be monitored and measured, the methods for monitoring, when monitoring shall be performed, and who shall evaluate the results, covering model performance, fairness, and control effectiveness.',
        guidance: 'Deploy continuous telemetry monitoring inference accuracy, concept/data drift, latency, token costs, hallucination rates, and prompt injection attempts.',
        auditCheck: 'Are live telemetry dashboards and model drift alerts continuously accessible to compliance and engineering teams?',
        deliverable: 'Continuous AI Telemetry & Model Performance Monitoring Reports'
      },
      {
        code: '9.2',
        title: 'Internal audit',
        requirement: 'The organization shall conduct internal audits at planned intervals to provide information on whether the AIMS conforms to organization requirements and ISO/IEC 42001:2023, and is effectively implemented.',
        guidance: 'Establish an independent internal audit programme covering model governance, data provenance, third-party AI APIs, and control effectiveness.',
        auditCheck: 'Is an independent annual AIMS internal audit report documented with tracked findings and working papers?',
        deliverable: 'AIMS Annual Internal Audit Programme, Checklists & Audit Report'
      },
      {
        code: '9.3',
        title: 'Management review',
        requirement: 'Top management shall review the organization AIMS at planned intervals to ensure its continuing suitability, adequacy and effectiveness, addressing required inputs and generating decisions and action items.',
        guidance: 'Review status of actions from previous reviews, changes in context, AI incident trends, nonconformities, audit findings, and resource adequacy.',
        auditCheck: 'Are formal management review minutes signed by executive leadership with assigned action items and due dates?',
        deliverable: 'AIMS Executive Management Review Minutes & Action Item Log'
      }
    ]
  },
  {
    clauseNumber: '10',
    title: 'Improvement & AI Incident CAPA',
    complianceStatus: 'Compliant',
    subClauses: [
      {
        code: '10.1',
        title: 'Continual improvement',
        requirement: 'The organization shall continually improve the suitability, adequacy and effectiveness of the AI management system.',
        guidance: 'Adopt state-of-the-art red-teaming methodologies, update prompt guardrails, incorporate new regulatory benchmarks, and refine model architectures.',
        auditCheck: 'Are continual improvement initiatives formally recorded, executed, and re-evaluated annually?',
        deliverable: 'AIMS Continual Improvement Register & Annual Enhancement Benchmarks'
      },
      {
        code: '10.2',
        title: 'Nonconformity and corrective action',
        requirement: 'When a nonconformity, model failure, or safety incident occurs, the organization shall react, take action to control and correct it, evaluate the need for action to eliminate causes, implement corrective action, and review effectiveness.',
        guidance: 'Execute 5-Whys root cause analysis, fine-tune models, patch guardrails, and mandate independent auditor verification before closing CAPA items.',
        auditCheck: 'Are all AI nonconformities and safety incidents tracked in a CAPA register with verified evidence of effectiveness prior to closure?',
        deliverable: 'AI Incident & Nonconformity CAPA Register with Effectiveness Sign-Off'
      }
    ]
  }
];

// ----------------------------------------------------------------------------
// NORMATIVE ANNEX A CONTROLS (EXACT 38 CONTROLS: A.2 TO A.10)
// Table A.1 of ISO/IEC 42001:2023
// ----------------------------------------------------------------------------
export const MASTER_ISO42001_CONTROLS: Omit<ControlItem, 'id'>[] = [
  // A.2 Policies related to AI (2 controls)
  {
    controlCode: 'A.2.1',
    title: 'AI Policy',
    category: 'AI Policies',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and maintain an AI policy that is appropriate to the purpose of the organization and provides a framework for setting AI objectives and aligns with its ethical principles and risk appetite.',
    guidance: 'Develop an enterprise Responsible AI Policy covering transparency, fairness, safety, accountability, human oversight, and data privacy. Ensure C-level endorsement and annual review.',
    applicable: true,
    justification: 'Mandatory foundational policy establishing organizational AI governance, ethical boundaries, and risk appetite.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ['Approved Responsible AI Policy v1.0', 'Executive Board / CISO Approval Minutes', 'Workforce AI Policy Acknowledgement Log'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Signed AI policy document by executive leadership, covering all in-scope AI initiatives with >95% workforce acknowledgment.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.2.2',
    title: 'Alignment with other organizational policies',
    category: 'AI Policies',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall ensure that the AI policy is aligned and integrated with existing organizational policies, including information security (ISO 27001), privacy, data governance, and risk management.',
    guidance: 'Cross-reference the AI Policy with ISMS (A.5.1), Data Classification (A.5.12), and Privacy Policies to ensure consistent classification of training data and AI outputs.',
    applicable: true,
    justification: 'Prevents governance silos between AI engineering, cybersecurity, and regulatory compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Policy Interoperability Matrix', 'Joint ISMS & AIMS Steering Committee Charter', 'Annual Policy Harmonization Review'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formal cross-policy harmonization sign-off by CISO and Data Protection Officer.',
    implementationStatus: 'Implemented'
  },

  // A.3 Internal organization (2 controls)
  {
    controlCode: 'A.3.1',
    title: 'AI roles and responsibilities',
    category: 'Internal Organization',
    framework: 'ISO/IEC 42001:2023',
    description: 'Roles and responsibilities for the AI management system and AI system life cycle shall be defined, documented, and allocated according to the organization needs.',
    guidance: 'Establish clear roles including AI System Owner, Lead ML Engineer, Data Steward, AI Ethics Officer, and AI Risk Assessor in job descriptions and RACI charts.',
    applicable: true,
    justification: 'Ensures operational accountability across the entire machine learning lifecycle.',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    evidenceRequirements: ['AIMS RACI Matrix', 'Job Descriptions with AI Governance Duties', 'AI Ethics Board Terms of Reference'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Published RACI matrix covering AI system design, training data curation, deployment approval, and model retirement.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.3.2',
    title: 'Reporting of concerns',
    category: 'Internal Organization',
    framework: 'ISO/IEC 42001:2023',
    description: 'A process shall be established for internal personnel and external parties to report concerns, unintended behaviors, biases, or safety incidents related to AI systems.',
    guidance: 'Implement a dedicated AI Whistleblowing / Safety reporting channel and integrate with the corporate incident management ticketing system.',
    applicable: true,
    justification: 'Ensures prompt detection and escalation of model hallucination, bias, or safety anomalies.',
    maturityLevel: 3,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ['AI Incident Reporting Channel SOP', 'Anonymous AI Safety Incident Portal URL', 'Quarterly AI Concern Triage Log'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Documented intake portal with 24-hour SLA for triage of High-severity AI safety incidents.',
    implementationStatus: 'Implemented'
  },

  // A.4 Resources for AI systems (3 controls)
  {
    controlCode: 'A.4.1',
    title: 'AI system resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall determine and provide the necessary computing resources, infrastructure, specialized hardware (e.g. GPUs, TPUs), and tooling for the effective operation and governance of AI systems.',
    guidance: 'Maintain inventory of GPU clusters, cloud AI services (AWS Bedrock, Azure OpenAI, GCP Vertex AI), model registries, and data pipelines with capacity monitoring.',
    applicable: true,
    justification: 'Ensures computational stability, cost predictability, and availability of AI training and inference pipelines.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['AI Infrastructure & GPU Inventory', 'Cloud Compute Architecture Diagram', 'Compute Capacity & Auto-Scaling Benchmark'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: '100% of production AI workloads hosted on managed infrastructure with high availability and automated failover.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.2',
    title: 'Data resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall identify, provision, and maintain adequate data resources, including storage, feature stores, and vector databases necessary for AI systems throughout their lifecycle.',
    guidance: 'Maintain data catalogs, vector databases (Pinecone, pgvector), data lakes, and training data storage with strict encryption, retention, and access policies.',
    applicable: true,
    justification: 'Data is the core substrate of machine learning; lack of data resource governance leads to training corruption and compliance breach.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Enterprise Feature Store Inventory', 'Vector Database Access Control Policy', 'Data Storage Encryption Attestation'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Formal data resource inventory covering all training and embedding datasets with encryption at rest verified.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.3',
    title: 'Tooling and environment resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall determine, provide and manage appropriate tooling, development environments, and platforms for developing, testing, deploying, and monitoring AI systems.',
    guidance: 'Enforce hardened MLOps platforms (MLflow, Kubeflow, SageMaker), containerized notebook servers, automated CI/CD security scanning, and dependency vulnerability controls.',
    applicable: true,
    justification: 'Prevents development notebook compromise, poisoned open-source model weights, and pipeline tampering.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['MLOps Tooling Architecture Matrix', 'Container Hardening Baseline', 'CI/CD Pipeline Security Gate Config'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'All ML engineering tools operated within segregated, containerized environments with automated secret scanning.',
    implementationStatus: 'Implemented'
  },

  // A.5 Assessing impacts of AI systems (4 controls)
  {
    controlCode: 'A.5.1',
    title: 'AI system impact assessment process',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish, implement, and maintain a documented process for assessing the potential impacts of AI systems on individuals, groups of individuals, and society.',
    guidance: 'Establish an AI System Impact Assessment (AI-SIA) procedure specifying assessment triggers, assessment team composition, evaluation criteria, and review frequencies.',
    applicable: true,
    justification: 'Mandatory standard requirement ensuring systemic assessment of societal and individual harms.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Documented AI-SIA Procedure v1.0', 'Impact Assessment Trigger Matrix', 'Impact Review Committee Roster'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Approved AI-SIA procedure covering all deployed and acquired AI systems.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.2',
    title: 'Documentation of AI system impact assessments',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall retain documented information of AI system impact assessments, including the assessment scope, identified potential impacts, and proposed mitigation actions.',
    guidance: 'Archive completed AI-SIA reports with unique identifiers, version numbers, stakeholder sign-offs, and mitigation tracking.',
    applicable: true,
    justification: 'Provides evidentiary proof of impact assessment to regulatory authorities and certification auditors.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ['Signed AI-SIA Assessment Reports', 'Impact Mitigation Tracking Log', 'AI-SIA Version Control History'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: '100% of production AI models possess an archived, signed AI-SIA report.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.3',
    title: 'Assessing AI system impact on individuals or groups',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall assess the potential adverse impacts of AI systems on individuals and groups of individuals, including discrimination, bias, privacy intrusion, and denial of economic opportunities.',
    guidance: 'Evaluate model outputs against protected demographic characteristics, disparate impact ratios, fairness metrics, and recourse mechanisms.',
    applicable: true,
    justification: 'Guarantees fundamental rights, algorithmic equity, and non-discrimination compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['Demographic Parity & Disparate Impact Evaluation', 'Adverse Outcome Remediation Plan', 'User Recourse Workflow Design'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Empirical fairness benchmarks demonstrate disparate impact ratios >= 0.85 across protected categories.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.4',
    title: 'Assessing societal impacts of AI systems',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall evaluate potential broader societal impacts of AI systems, including effects on democratic processes, labor markets, critical infrastructure, environment, and public safety.',
    guidance: 'Conduct macro-impact analyses for high-autonomy systems regarding carbon/compute expenditure, displacement of essential human roles, and systemic risk.',
    applicable: true,
    justification: 'Addresses systemic AI risks, environmental footprint, and societal trust required by ISO 42001 and the EU AI Act.',
    maturityLevel: 3,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Societal Impact Evaluation Report', 'AI Compute Carbon Footprint Assessment', 'Macro-Societal Risk Analysis'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formal societal impact assessment covering external dependencies, environmental impact, and workforce implications.',
    implementationStatus: 'Implemented'
  },

  // A.6 AI system life cycle (7 controls)
  {
    controlCode: 'A.6.1',
    title: 'AI system life cycle management',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and apply processes for managing the life cycle of AI systems, covering inception, design, data acquisition, development, verification, deployment, operation, and retirement.',
    guidance: 'Implement structured MLOps governance with explicit entry and exit criteria for each life cycle phase.',
    applicable: true,
    justification: 'Ensures structured governance across the full lifecycle, avoiding undocumented model releases.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['MLOps Life Cycle Architecture SOP', 'Phase Transition Gate Checklists', 'Model Decommissioning Protocol'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Published lifecycle standard enforced across all engineering squads with auditable stage-gate sign-offs.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2',
    title: 'Requirements and design of AI systems',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'Requirements for AI systems, including intended purpose, performance, safety, explainability, security, and human oversight, shall be documented and considered during design.',
    guidance: 'Author comprehensive Model Cards and System Requirements Specifications detailing intended purpose, out-of-scope uses, and fallback behaviors.',
    applicable: true,
    justification: 'Prevents scope creep, unintended misuse, and aligns engineering with ethical requirements.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['Model Specifications & Intended Purpose Sheets', 'Explainability Architecture Design Doc', 'Safety Guardrail Functional Specs'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: '100% of AI systems possess documented requirements and approved design specifications prior to training.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.3',
    title: 'Verification and validation of AI systems',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and implement verification and validation processes for AI systems, ensuring performance, robustness, safety, and compliance with specifications.',
    guidance: 'Execute automated regression testing, out-of-distribution evaluation, benchmark comparisons, and adversarial testing against holdout sets.',
    applicable: true,
    justification: 'Validates that algorithms operate within calibrated risk tolerances before exposure to live users.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Validation & Benchmark Test Suite Report', 'Holdout Dataset Evaluation Metrics', 'Model Robustness Verification Sign-Off'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Automated test suite passing all accuracy, latency, and robustness thresholds prior to production deployment.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.4',
    title: 'Deployment of AI systems',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall manage the deployment of AI systems, establishing release criteria, deployment environments, shadow deployments, and rollback procedures.',
    guidance: 'Utilize canary rollouts, blue-green deployments, and automated health checks with instantaneous rollback triggers.',
    applicable: true,
    justification: 'Prevents flawed model weights from causing widespread operational or economic damage upon launch.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['Canary Deployment SOP & Rollback Plan', 'Release Readiness Gate Approval Record', 'Deployment Environment Configuration Logs'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Auditable deployment pipeline with verified one-click rollback functionality for all model endpoints.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.5',
    title: 'Operation of AI systems',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for the operation of AI systems, including continuous operational monitoring, resource tracking, and operational incident response.',
    guidance: 'Monitor real-time latency, throughput, error rates, and operational health with dedicated alerting channels.',
    applicable: true,
    justification: 'Ensures live model availability, responsiveness, and prompt anomaly containment.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['Operational Telemetry Runbook', 'Production Incident Response Playbook', 'Weekly Service Level Performance Logs'],
    collectionFrequency: 'Continuous',
    acceptanceCriteria: '24/7 automated monitoring of live endpoints with alerting thresholds for latency spikes and model errors.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.6',
    title: 'Technical documentation of AI systems',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall create and maintain technical documentation of AI systems to enable verification, audit, operation, and maintenance.',
    guidance: 'Maintain standardized technical dossiers including model architecture, hyperparameters, training loss curves, dependencies, and API contracts.',
    applicable: true,
    justification: 'Ensures system transparency, operational continuity, and readiness for third-party conformity audits.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Standardized Model Cards (v1.0-v3.0)', 'System Architecture Dossier', 'Inference API Swagger / OpenAPI Specs'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Complete technical dossier maintained and up to date for every production machine learning system.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.7',
    title: 'AI system recording',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall log and record relevant events during the operation of AI systems to ensure traceability, accountability, and post-incident forensic investigation.',
    guidance: 'Enforce immutable logging of input prompts, model inference outputs, confidence scores, human overrides, and system exceptions.',
    applicable: true,
    justification: 'Provides forensic traceability and audit trails essential for legal defensibility and incident investigation.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['Immutable Audit Logging Configuration', 'Prompt/Inference Logging Architecture', 'Log Retention and Integrity Verification'],
    collectionFrequency: 'Continuous',
    acceptanceCriteria: '100% of inference requests logged with cryptographic hash protection and minimum 365-day retention.',
    implementationStatus: 'Implemented'
  },

  // A.7 Data for AI systems (5 controls)
  {
    controlCode: 'A.7.1',
    title: 'Data for AI system training',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for acquiring, selecting, and curating data used for training AI systems, ensuring relevance, suitability, and compliance with legal requirements.',
    guidance: 'Document data sourcing licenses, copyright permissions, terms of service compliance, and legal consent mechanisms.',
    applicable: true,
    justification: 'Guarantees legal acquisition of training corpora, mitigating copyright and IP infringement risks.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Training Data Licensing Register', 'Copyright Clearance Audit Log', 'Data Sourcing Terms & Consent Repository'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: '100% of training datasets possess documented legal title, licensing rights, or explicit user consent.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.2',
    title: 'Data for validation and testing',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish and maintain separate, representative datasets for validation and testing of AI systems, ensuring they are independent of training data.',
    guidance: 'Enforce strict physical and logical segregation of training, validation, and test datasets with anti-data-leakage verification.',
    applicable: true,
    justification: 'Prevents data contamination and model overfitting, ensuring honest generalization benchmarks.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Dataset Split & Holdout Verification Log', 'Test Dataset Independence Certification', 'Data Leakage Assessment Report'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Demonstrated zero overlap between training sets and test holdout sets with hash verification.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.3',
    title: 'Data quality for AI systems',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and apply data quality criteria for data used in AI systems, covering accuracy, completeness, integrity, representativeness, and timeliness.',
    guidance: 'Deploy automated data quality profiling pipelines detecting missing values, outlier distributions, label errors, and demographic skews.',
    applicable: true,
    justification: 'Garbage in, garbage out: robust data quality is a prerequisite for fair and reliable model inferences.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Data Quality Benchmark Suite Report', 'Missing Value & Outlier Profile Matrix', 'Dataset Representativeness Assessment'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Automated data quality checks pass with completeness >99% and zero unhandled anomalies.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.4',
    title: 'Data provenance and tracking',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall track and document the provenance, lineage, and transformations applied to data throughout the AI system lifecycle.',
    guidance: 'Utilize data versioning tooling (DVC, Delta Lake) tracking raw ingestion, feature extraction, filtering, and tokenization steps.',
    applicable: true,
    justification: 'Enables complete reproducibility and forensic tracking of data transformations.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Data Lineage & Provenance Graph', 'Data Transformation Pipeline Code', 'DVC / Git LFS Dataset Version Hashes'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'End-to-end lineage graph linking raw datasets to final model weights with immutable version tags.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.5',
    title: 'Data preparation for AI systems',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and control processes for data preparation, including data cleaning, anonymization, pseudonymization, labeling, and augmentation.',
    guidance: 'Enforce automated PII redaction, differential privacy injection where required, and dual-blind labeling protocols with inter-annotator agreement metrics.',
    applicable: true,
    justification: 'Ensures consistent preprocessing, label integrity, and strict adherence to privacy regulations (GDPR/DPDP).',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['PII Scrubbing & Anonymization SOP', 'Annotator Agreement Benchmark Report', 'Data Preprocessing Pipeline Specs'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Automated PII scrubbing validated with zero residual sensitive data and inter-annotator agreement > 90%.',
    implementationStatus: 'Implemented'
  },

  // A.8 Information for interested parties of AI systems (3 controls)
  {
    controlCode: 'A.8.1',
    title: 'External reporting',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and implement processes for external reporting of information about AI systems to relevant interested parties, regulators, and affected individuals.',
    guidance: 'Publish public AI transparency statements, model disclosures, regulatory reporting dossiers, and environmental footprint metrics.',
    applicable: true,
    justification: 'Builds public trust, complies with statutory transparency mandates, and satisfies interested party expectations.',
    maturityLevel: 3,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Public AI Transparency Disclosure', 'Regulatory Notification Dossier', 'External Reporting Procedure'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Published external AI disclosure statement detailing system capabilities, limitations, and governance.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.2',
    title: 'Communication of incidents',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for communicating AI-related incidents, adverse outcomes, and severe model failures to affected parties and regulatory authorities.',
    guidance: 'Define statutory notification timelines (e.g. 72-hour regulatory breach, mandatory disclosure of high-severity AI safety incidents).',
    applicable: true,
    justification: 'Ensures rapid, transparent stakeholder communication in the event of algorithmic harm or data breach.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ['AI Incident Notification Protocol', 'Template Customer Advisory Notices', 'Regulatory Breach Escalation Matrix'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Tested communication playbook with verified escalation paths for external incident notifications.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.3',
    title: 'Information for interested parties',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall provide clear, meaningful, and accessible information to interested parties regarding the operation, capabilities, limitations, and intended use of AI systems.',
    guidance: 'Provide user-friendly system explanations, terms of use, privacy notices, and AI notification banners notifying users they are interacting with an AI.',
    applicable: true,
    justification: 'Mandatory transparency requirement ensuring users are fully informed of AI interactions and automated decisions.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['Customer-Facing AI Disclosure UI Screenshots', 'Terms of Use with AI Clauses', 'Plain-Language Model Factsheets'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Clear AI disclosure banners active across 100% of end-user interactive AI touchpoints.',
    implementationStatus: 'Implemented'
  },

  // A.9 Use of AI systems (4 controls)
  {
    controlCode: 'A.9.1',
    title: 'Responsible use of AI systems',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and implement requirements and guidelines for the responsible and ethical use of AI systems by internal personnel and authorized users.',
    guidance: 'Publish internal AI Acceptable Use Policies covering prohibited prompts, intellectual property protection, and automated decision review.',
    applicable: true,
    justification: 'Prevents employee misuse, confidential data leakage, and unvetted shadow AI tool adoption.',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    evidenceRequirements: ['Workforce AI Acceptable Use Policy', 'Annual Policy Attestation Log', 'Sanctioned AI Tool Whitelist'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: '100% of staff with access to AI tools complete annual responsible AI attestation.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.2',
    title: 'Objectives for AI system use',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define clear business and operational objectives for the use of AI systems, ensuring they align with organizational strategy and risk appetite.',
    guidance: 'Document specific business cases, expected ROI, efficiency gains, and risk constraints for every internal AI deployment.',
    applicable: true,
    justification: 'Ensures AI deployments are purposeful, strategically justified, and governed by return-on-risk metrics.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['AI Business Case Charter', 'Strategic Objectives Alignment Review', 'Quarterly Value Realization Report'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Documented business objective and leadership sign-off for every deployed AI initiative.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.3',
    title: 'Intended use of AI systems',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and communicate the intended use, operating boundaries, and explicit out-of-scope uses of AI systems to prevent unintended operation or misuse.',
    guidance: 'Specify permitted use cases, operational constraints, and explicitly prohibited applications in user agreements and system prompts.',
    applicable: true,
    justification: 'Prevents model misuse, operational out-of-domain errors, and regulatory non-compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['Intended Use Boundary Specification', 'Out-of-Scope Use Declaration', 'System Prompt Boundary Constraints'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Explicit out-of-scope declarations documented and integrated into system boundary guardrails.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.4',
    title: 'End-user documentation',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall provide adequate end-user documentation, instructions for use, operating manuals, and guidance on interpreting AI outputs.',
    guidance: 'Author clear user guides detailing system capabilities, expected error rates, confidence score interpretations, and override steps.',
    applicable: true,
    justification: 'Ensures users understand system recommendations, avoid automation bias, and know when to apply human judgment.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ['End-User Operating Manual', 'AI Output Interpretation Guide', 'Human Override Procedure Documentation'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: 'Comprehensive operating instructions available to all end users interacting with AI outputs.',
    implementationStatus: 'Implemented'
  },

  // A.10 Third-party and customer relationships (8 controls)
  {
    controlCode: 'A.10.1',
    title: 'Responsibilities of external partners',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and allocate responsibilities between the organization and external partners throughout the AI system life cycle.',
    guidance: 'Execute shared responsibility matrices with AI cloud providers, system integrators, and consulting partners.',
    applicable: true,
    justification: 'Eliminates ambiguities regarding data ownership, model testing, and regulatory accountability.',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    evidenceRequirements: ['AI Shared Responsibility Model Document', 'Partner Governance SLA Agreement', 'Partner Roster & Scope Matrix'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Signed shared responsibility matrix in place for all external AI development partners.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.2',
    title: 'AI supplier relationships',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish and apply processes for identifying, assessing, and managing risks associated with suppliers of AI systems, models, data, and infrastructure.',
    guidance: 'Enforce pre-contractual due diligence questionnaires covering model training ethics, copyright clearance, SOC 2, and ISO 42001 certifications.',
    applicable: true,
    justification: 'Protects the organization from upstream supplier compliance failures and security vulnerabilities.',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    evidenceRequirements: ['AI Supplier Due Diligence Checklist', 'Supplier Risk Assessment Reports', 'Supplier Security Scorecards'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: '100% of AI vendors assessed against standard AI security and ethical benchmarks prior to onboarding.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.3',
    title: 'Integration of third-party AI systems',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall manage risks associated with integrating third-party AI systems, foundation models, and external APIs into organizational workflows.',
    guidance: 'Deploy API gateways with rate limiting, input sanitization, output guardrails, and automated fallback mechanisms for third-party LLM endpoints.',
    applicable: true,
    justification: 'Prevents external API outages, prompt injections, and data exfiltration through third-party services.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ['Third-Party AI Integration Architecture', 'API Gateway Security Baseline', 'Automated Fallback & Circuit Breaker Specs'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'All external AI API calls routed through enterprise gateway with guardrails and failover circuit breakers.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.4',
    title: 'Customer responsibilities',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'When the organization provides AI systems to customers, the organization shall communicate customer responsibilities, operating requirements, and safety obligations.',
    guidance: 'Formulate clear Customer Responsibility Matrices detailing client data obligations, prompt safety rules, and human-in-the-loop requirements.',
    applicable: true,
    justification: 'Delineates vendor vs. client responsibilities, mitigating liability for client misuse of AI capabilities.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Customer Shared Responsibility Guide', 'Master Services Agreement AI Addendum', 'Client Onboarding Compliance Checklist'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Standard customer responsibility terms incorporated into all client contracts and user agreements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.5',
    title: 'Third-party data usage',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall ensure that third-party data used for AI systems is acquired, processed, and managed in compliance with contractual, intellectual property, and privacy requirements.',
    guidance: 'Enforce contractual Zero Data Retention (ZDR) guarantees and ensure vendor commitments that client prompts and outputs are not used for model training.',
    applicable: true,
    justification: 'Guarantees proprietary customer data and trade secrets are not ingested into public foundation models.',
    maturityLevel: 5,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ['Supplier Zero Data Retention (ZDR) Agreements', 'Data Processing Addenda with AI Clauses', 'Vendor Training Exemption Attestation'],
    collectionFrequency: 'Semi-Annual',
    acceptanceCriteria: '100% of cloud AI suppliers execute contractual commitments prohibiting model training on client data.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.6',
    title: 'Third-party AI model governance',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes to govern, monitor, and assess third-party AI models and services throughout their operational usage, including model version tracking and deprecation.',
    guidance: 'Track third-party model versions, monitor upstream model updates or deprecations, and benchmark performance consistency.',
    applicable: true,
    justification: 'Prevents silent model updates or breaking changes from degrading enterprise application reliability.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ['Third-Party Model Version Tracking Log', 'Vendor Deprecation Monitoring Runbook', 'Model Consistency Benchmark Archive'],
    collectionFrequency: 'Quarterly',
    acceptanceCriteria: 'Documented version pinning and continuous regression testing across all third-party model dependencies.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.7',
    title: 'Audit and assurance of suppliers',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall verify the ongoing compliance and security posture of AI suppliers through audits, third-party assurance reports (e.g. SOC 2 Type II, ISO 42001 certification), or independent evaluations.',
    guidance: 'Collect and inspect annual SOC 2 Type II reports, ISO 27001/42001 certificates, and penetration testing summaries from critical AI suppliers.',
    applicable: true,
    justification: 'Provides continuous third-party assurance of supplier security and governance controls.',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    evidenceRequirements: ['Supplier SOC 2 Type II / ISO Certificates', 'Annual Supplier Security Audit Review', 'Vendor Remediation Action Tracker'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Annual audit review completed for 100% of tier-1 AI infrastructure and API providers.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.8',
    title: 'Termination and transition of AI suppliers',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for the termination of AI supplier relationships, including secure data return, certified data deletion, model weight retrieval, and orderly transition to alternative providers.',
    guidance: 'Document supplier offboarding procedures, data sanitization certificates, and transition architectures to avoid vendor lock-in.',
    applicable: true,
    justification: 'Prevents vendor lock-in, ensures statutory data erasure, and safeguards business continuity.',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    evidenceRequirements: ['AI Supplier Exit Strategy & Offboarding SOP', 'Certified Data Deletion Template', 'Alternative Vendor Transition Architecture'],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Documented exit plan and verified data return/destruction protocols for all critical AI suppliers.',
    implementationStatus: 'Implemented'
  }
];

// ----------------------------------------------------------------------------
// INFORMATIVE GUIDANCE (ANNEX B, C, D)
// ----------------------------------------------------------------------------
export const ISO42001_ANNEX_B_GUIDANCE = {
  title: 'Annex B (Informative) – Implementation Guidance for AI Controls',
  scope: 'Provides practical implementation methods, responsible functions, and evidentiary examples for all 38 Annex A controls without imposing additional normative obligations.',
  note: 'Annex B is non-normative guidance. Conformity is assessed against the requirements of Clauses 4-10 and applicable Annex A controls determined via Clause 6.1.3.'
};

export const ISO42001_ANNEX_C_RISK_SOURCES = [
  {
    category: 'Algorithmic & Technical',
    sources: [
      'Hallucination and ungrounded generation in Large Language Models',
      'Data poisoning and backdoors in training corpora',
      'Concept and covariate drift in live inference data',
      'Prompt injection and jailbreaking attacks',
      'Inadequate model explainability and black-box opacity'
    ]
  },
  {
    category: 'Ethical & Societal',
    sources: [
      'Disparate impact and systemic demographic bias in lending, hiring, or benefits',
      'Infringement of copyright, intellectual property, or trade secrets',
      'Automation bias and erosion of meaningful human oversight',
      'Privacy leakage through model inversion or membership inference attacks',
      'Excessive energy consumption and environmental footprint of large model training'
    ]
  },
  {
    category: 'Operational & Supply Chain',
    sources: [
      'Silent updates or unannounced deprecation by external foundation model providers',
      'Single-vendor lock-in for critical inference infrastructure',
      'Lack of zero data retention guarantees exposing proprietary customer data',
      'Inadequate MLOps access control and development environment compromise'
    ]
  }
];

export const ISO42001_ANNEX_D_SECTOR_PROFILES = [
  {
    sector: 'Financial Services & FinTech',
    keyConsiderations: 'High-stake credit underwriting, algorithmic trading, automated AML screening, MAS FEAT compliance, explainability, human-in-the-loop validation.',
    recommendedScoping: 'REGULATED_FINTECH',
    strictControls: ['A.5.3', 'A.6.3', 'A.7.3', 'A.9.3', 'A.10.5']
  },
  {
    sector: 'Healthcare & Life Sciences',
    keyConsiderations: 'Diagnostic accuracy, clinical safety, patient privacy (HIPAA/GDPR), medical device regulation, rigorous validation holdout sets.',
    recommendedScoping: 'AI_DEVELOPER',
    strictControls: ['A.5.1', 'A.6.3', 'A.6.7', 'A.7.5', 'A.10.2']
  },
  {
    sector: 'B2B Enterprise Software & SaaS',
    keyConsiderations: 'Multi-tenant isolation, customer data protection, zero data retention for third-party APIs, copyright indemnity, SLA stability.',
    recommendedScoping: 'AI_DEPLOYER',
    strictControls: ['A.2.1', 'A.4.1', 'A.8.3', 'A.9.1', 'A.10.3', 'A.10.5']
  }
];

// ----------------------------------------------------------------------------
// CROSS-FRAMEWORK HARMONIZATION MAPPINGS
// ----------------------------------------------------------------------------
export const ISO42001_CROSS_MAPPINGS: CrossFrameworkMappingRule[] = [
  {
    id: 'MAP-AI-01',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.2.1',
    sourceRequirementTitle: 'AI Policy',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.5.1',
    targetTitle: 'Policies for information security',
    mappingType: 'SUPERSET',
    confidenceScore: 95,
    justificationNotes: 'ISO 42001 AI Policy builds directly upon ISO 27001 A.5.1 information security policy governance structure.',
    humanVerified: true,
    verifiedBy: 'Elena Rostova, Lead Auditor',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-02',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.7.4',
    sourceRequirementTitle: 'Data provenance and tracking',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.8.11',
    targetTitle: 'Data masking',
    mappingType: 'EXACT_EQUIVALENT',
    confidenceScore: 96,
    justificationNotes: 'PII scrubbing and data masking in AI pipelines directly fulfill ISO 27001 A.8.11 data masking controls.',
    humanVerified: true,
    verifiedBy: 'David Vance, Lead Auditor',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-03',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.6.2',
    sourceRequirementTitle: 'Requirements and design of AI systems',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.8.25',
    targetTitle: 'Secure development life cycle',
    mappingType: 'RELATED_OVERLAP',
    confidenceScore: 92,
    justificationNotes: 'MLOps pipelines and secure code gates align with ISO 27001 secure development lifecycle requirements.',
    humanVerified: true,
    verifiedBy: 'Elena Rostova, Lead Auditor',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-04',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.10.2',
    sourceRequirementTitle: 'AI supplier relationships',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.5.19',
    targetTitle: 'Information security in supplier relationships',
    mappingType: 'SUPERSET',
    confidenceScore: 94,
    justificationNotes: 'AI vendor risk assessment extends standard ISO 27001 supplier security due diligence.',
    humanVerified: true,
    verifiedBy: 'David Vance, Lead Auditor',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-05',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.5.1',
    sourceRequirementTitle: 'AI system impact assessment process',
    targetFramework: 'MAS TRM 2021',
    targetControlOrClauseCode: 'Sec 3.0',
    targetTitle: 'IT Risk Management Framework & MAS FEAT Principles',
    mappingType: 'RELATED_OVERLAP',
    confidenceScore: 90,
    justificationNotes: 'MAS TRM technology risk assessments map directly to AI-SIA ethical and operational impact evaluations.',
    humanVerified: true,
    verifiedBy: 'Elena Rostova, Lead Auditor',
    evidenceReusability: 'REQUIRES_ADDITIONAL_METRIC'
  }
];
