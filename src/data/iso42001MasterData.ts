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
  {
    controlCode: 'A.2.2',
    title: 'AI policy',
    category: 'AI Policies',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and maintain an AI policy that is appropriate to the purpose of the organization, provides a framework for setting AI objectives, and aligns with its ethical principles and risk appetite.',
    guidance: 'Develop an enterprise Responsible AI Policy covering transparency, fairness, safety, accountability, human oversight, and data privacy. Ensure C-level endorsement and annual review.',
    applicable: true,
    justification: 'Mandatory foundational policy establishing organizational AI governance, ethical boundaries, and risk appetite.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ["Approved Responsible AI Policy v1.0","Executive Board / CISO Approval Minutes","Workforce AI Policy Acknowledgement Log"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.2.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.2.3',
    title: 'Alignment with other organizational policies',
    category: 'AI Policies',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall ensure that the AI policy is aligned and integrated with existing organizational policies, including information security (ISO 27001), privacy, data governance, and risk management.',
    guidance: 'Cross-reference the AI Policy with ISMS (A.5.1), Data Classification (A.5.12), and Privacy Policies to ensure consistent classification of training data and AI outputs.',
    applicable: true,
    justification: 'Prevents governance silos between AI engineering, cybersecurity, and regulatory compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Policy Interoperability Matrix","Joint ISMS & AIMS Steering Committee Charter","Annual Policy Harmonization Review"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.2.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.2.4',
    title: 'Review of the AI policy',
    category: 'AI Policies',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall review the AI policy at planned intervals or if significant changes occur to ensure its continuing suitability, adequacy, and effectiveness.',
    guidance: 'Establish a scheduled annual review cycle and ad-hoc triggers (e.g. major foundation model updates, statutory EU AI Act enforcement, algorithmic safety incidents).',
    applicable: true,
    justification: 'Mandates continuous lifecycle governance of the overarching AI policy framework.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ["Annual AI Policy Review Minutes","Policy Version Change Log","Executive Sign-Off on Policy Revisions"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.2.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.3.2',
    title: 'AI roles and responsibilities',
    category: 'Internal Organization',
    framework: 'ISO/IEC 42001:2023',
    description: 'Roles and responsibilities for the AI management system and AI system life cycle shall be defined, documented, and allocated according to the organization needs.',
    guidance: 'Establish clear roles including AI System Owner, Lead ML Engineer, Data Steward, AI Ethics Officer, and AI Risk Assessor in job descriptions and RACI charts.',
    applicable: true,
    justification: 'Ensures operational accountability across the entire machine learning lifecycle.',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    evidenceRequirements: ["AIMS RACI Matrix","Job Descriptions with AI Governance Duties","AI Ethics Board Terms of Reference"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.3.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.3.3',
    title: 'Reporting of concerns',
    category: 'Internal Organization',
    framework: 'ISO/IEC 42001:2023',
    description: 'A process shall be established for internal personnel and external parties to report concerns, unintended behaviors, biases, or safety incidents related to AI systems.',
    guidance: 'Implement a dedicated AI Whistleblowing / Safety reporting channel and integrate with the corporate incident management ticketing system.',
    applicable: true,
    justification: 'Ensures prompt detection and escalation of model hallucination, bias, or safety anomalies.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ["AI Incident Reporting Channel SOP","Anonymous AI Safety Incident Portal URL","Quarterly AI Concern Triage Log"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.3.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.2',
    title: 'Resource documentation',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall identify, document, and account for the resources necessary for each phase of the AI system life cycle.',
    guidance: 'Maintain a centralized resource ledger detailing data stores, compute clusters, software dependencies, and personnel allocated to each registered AI system.',
    applicable: true,
    justification: 'Establishes clear traceability between organizational resources and AI system execution boundaries.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["AI Resource Allocation Register","System Life Cycle Resource Traceability Matrix","Quarterly Resource Capacity Audit"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.4.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.3',
    title: 'Data resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall identify, provision, and maintain adequate data resources, including storage, feature stores, and vector databases necessary for AI systems throughout their lifecycle.',
    guidance: 'Maintain data catalogs, vector databases (pgvector, Pinecone), data lakes, and training data storage with strict encryption, retention, and access policies.',
    applicable: true,
    justification: 'Data is the core substrate of machine learning; lack of data resource governance leads to training corruption and compliance breach.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Enterprise Feature Store Inventory","Vector Database Access Control Policy","Data Storage Encryption Attestation"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.4.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.4',
    title: 'Tooling resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall determine, provide, and manage appropriate tooling, development environments, and platforms for developing, testing, deploying, and monitoring AI systems.',
    guidance: 'Enforce hardened MLOps platforms (MLflow, Kubeflow, SageMaker), containerized notebook servers, automated CI/CD security scanning, and dependency vulnerability controls.',
    applicable: true,
    justification: 'Prevents development notebook compromise, poisoned open-source model weights, and pipeline tampering.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["MLOps Tooling Architecture Matrix","Container Hardening Baseline","CI/CD Pipeline Security Gate Config"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.4.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.5',
    title: 'System and computing resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall determine, provide, and monitor computing resources, hardware accelerators (GPUs/TPUs), network capacity, and cloud infrastructure needed for AI workloads.',
    guidance: 'Maintain inventory of GPU clusters, cloud AI services (AWS Bedrock, Azure OpenAI, GCP Vertex AI), model registries, and data pipelines with capacity monitoring.',
    applicable: true,
    justification: 'Ensures computational stability, cost predictability, and availability of AI training and inference pipelines.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["AI Infrastructure & GPU Inventory","Cloud Compute Architecture Diagram","Compute Capacity & Auto-Scaling Benchmark"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.4.5 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.4.6',
    title: 'Human resources',
    category: 'Resources for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall ensure that personnel responsible for the development, deployment, evaluation, and oversight of AI systems have the necessary competence and awareness.',
    guidance: 'Track technical competencies in data science, prompt engineering, adversarial safety, algorithmic bias testing, and ethical governance.',
    applicable: true,
    justification: 'Human competence is critical to mitigating operational and ethical AI risks.',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    evidenceRequirements: ["AI Workforce Training Curriculum","Competency Certification Log","Annual AI Ethics Refresher Records"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.4.6 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.2',
    title: 'AI system impact assessment process',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish, implement, and maintain a documented process for assessing the potential impacts of AI systems on individuals, groups of individuals, and society.',
    guidance: 'Establish an AI System Impact Assessment (AI-SIA) procedure specifying assessment triggers, assessment team composition, evaluation criteria, and review frequencies.',
    applicable: true,
    justification: 'Mandatory standard requirement ensuring systemic assessment of societal and individual harms.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Documented AI-SIA Procedure v1.0","Impact Assessment Trigger Matrix","Impact Review Committee Roster"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.5.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.3',
    title: 'Documentation of AI system impact assessments',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall retain documented information of AI system impact assessments, including the assessment scope, identified potential impacts, and proposed mitigation actions.',
    guidance: 'Archive completed AI-SIA reports with unique identifiers, version numbers, stakeholder sign-offs, and mitigation tracking.',
    applicable: true,
    justification: 'Provides evidentiary proof of impact assessment to regulatory authorities and certification auditors.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ["Signed AI-SIA Assessment Reports","Impact Mitigation Tracking Log","AI-SIA Version Control History"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.5.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.4',
    title: 'Assessing AI system impact on individuals or groups of individuals',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall assess the potential adverse impacts of AI systems on individuals and groups of individuals, including discrimination, bias, privacy intrusion, and denial of economic opportunities.',
    guidance: 'Evaluate model outputs against protected demographic characteristics, disparate impact ratios, fairness metrics, and recourse mechanisms.',
    applicable: true,
    justification: 'Guarantees fundamental rights, algorithmic equity, and non-discrimination compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["Demographic Parity & Disparate Impact Evaluation","Adverse Outcome Remediation Plan","User Recourse Workflow Design"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.5.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.5.5',
    title: 'Assessing societal impacts of AI systems',
    category: 'Assessing Impacts of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall evaluate potential broader societal impacts of AI systems, including effects on democratic processes, labor markets, critical infrastructure, environment, and public safety.',
    guidance: 'Conduct macro-impact analyses for high-autonomy systems regarding carbon/compute expenditure, displacement of essential human roles, and systemic risk.',
    applicable: true,
    justification: 'Addresses systemic AI risks, environmental footprint, and societal trust required by ISO 42001 and the EU AI Act.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Societal Impact Evaluation Report","AI Compute Carbon Footprint Assessment","Macro-Societal Risk Analysis"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.5.5 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.1.2',
    title: 'AI system life cycle operational guidance',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and provide operational guidance for the management of the AI system life cycle across all relevant phases.',
    guidance: 'Develop and publish standardized engineering handbooks and operational checklists for development teams building or integrating AI systems.',
    applicable: true,
    justification: 'Ensures consistent application of life cycle controls across distributed engineering squads.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["AI Life Cycle Operational Guide","Engineering Stage-Gate Handbooks","Developer AI Safety Playbook"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.1.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.1.3',
    title: 'AI system life cycle processes',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define, document, and apply processes for managing each phase of the AI system life cycle, including requirements, design, verification, deployment, operation, and retirement.',
    guidance: 'Implement structured MLOps governance with explicit entry and exit criteria for each life cycle phase.',
    applicable: true,
    justification: 'Ensures structured governance across the full lifecycle, avoiding undocumented model releases.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["MLOps Life Cycle Architecture SOP","Phase Transition Gate Checklists","Model Decommissioning Protocol"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.1.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.2',
    title: 'AI system requirements and specification',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'Requirements for AI systems, including intended purpose, performance, safety, explainability, security, and human oversight, shall be documented and considered during design.',
    guidance: 'Author comprehensive Model Cards and System Requirements Specifications detailing intended purpose, out-of-scope uses, and fallback behaviors.',
    applicable: true,
    justification: 'Prevents scope creep, unintended misuse, and aligns engineering with ethical requirements.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["Model Specifications & Intended Purpose Sheets","Explainability Architecture Design Doc","Safety Guardrail Functional Specs"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.3',
    title: 'Documentation of AI system design and development',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall document the design and development activities of AI systems, including model architecture, algorithms, hyperparameter selection, and design rationale.',
    guidance: 'Archive model design documents, architecture schematics, algorithmic choices, and trade-off analyses in versioned engineering repositories.',
    applicable: true,
    justification: 'Ensures technical transparency and repeatability of model training processes.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Model Architecture Design Dossier","Hyperparameter Tuning Log","Algorithmic Selection Justification"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.4',
    title: 'AI system verification and validation',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and implement verification and validation processes for AI systems, ensuring performance, robustness, safety, and compliance with specifications.',
    guidance: 'Execute automated regression testing, out-of-distribution evaluation, benchmark comparisons, and adversarial testing against holdout sets.',
    applicable: true,
    justification: 'Validates that algorithms operate within calibrated risk tolerances before exposure to live users.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Validation & Benchmark Test Suite Report","Holdout Dataset Evaluation Metrics","Model Robustness Verification Sign-Off"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.5',
    title: 'AI system deployment',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall manage the deployment of AI systems, establishing release criteria, deployment environments, shadow deployments, and rollback procedures.',
    guidance: 'Utilize canary rollouts, blue-green deployments, and automated health checks with instantaneous rollback triggers.',
    applicable: true,
    justification: 'Prevents flawed model weights from causing widespread operational or economic damage upon launch.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["Canary Deployment SOP & Rollback Plan","Release Readiness Gate Approval Record","Deployment Environment Configuration Logs"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.5 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.6',
    title: 'AI system operation and monitoring',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for the operation of AI systems, including continuous operational monitoring, resource tracking, and operational incident response.',
    guidance: 'Monitor real-time latency, throughput, error rates, concept drift, and operational health with dedicated alerting channels.',
    applicable: true,
    justification: 'Ensures live model availability, responsiveness, and prompt anomaly containment.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["Operational Telemetry Runbook","Production Incident Response Playbook","Weekly Service Level Performance Logs"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.6 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.7',
    title: 'AI system technical documentation',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall create and maintain technical documentation of AI systems to enable verification, audit, operation, and maintenance.',
    guidance: 'Maintain standardized technical dossiers including model architecture, hyperparameters, training loss curves, dependencies, and API contracts.',
    applicable: true,
    justification: 'Ensures system transparency, operational continuity, and readiness for third-party conformity audits.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Standardized Model Cards (v1.0-v3.0)","System Architecture Dossier","Inference API Swagger / OpenAPI Specs"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.7 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.6.2.8',
    title: 'AI system recording of event logs',
    category: 'AI System Life Cycle',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall log and record relevant events during the operation of AI systems to ensure traceability, accountability, and post-incident forensic investigation.',
    guidance: 'Enforce immutable logging of input prompts, model inference outputs, confidence scores, human overrides, and system exceptions.',
    applicable: true,
    justification: 'Provides forensic traceability and audit trails essential for legal defensibility and incident investigation.',
    maturityLevel: 4,
    responsibleDepartment: 'Software Engineering & DevOps',
    evidenceRequirements: ["Immutable Audit Logging Configuration","Prompt/Inference Logging Architecture","Log Retention and Integrity Verification"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.6.2.8 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.2',
    title: 'Data for development and enhancement of AI system',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for acquiring, selecting, and curating data used for training and fine-tuning AI systems, ensuring relevance, suitability, and compliance with legal requirements.',
    guidance: 'Document data sourcing licenses, copyright permissions, terms of service compliance, and legal consent mechanisms.',
    applicable: true,
    justification: 'Guarantees legal acquisition of training corpora, mitigating copyright and IP infringement risks.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Training Data Licensing Register","Copyright Clearance Audit Log","Data Sourcing Terms & Consent Repository"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.7.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.3',
    title: 'Acquisition of data',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish and implement processes for the lawful and compliant acquisition of data for AI systems.',
    guidance: 'Enforce due diligence on data brokers, public web scraping, third-party vendor APIs, and end-user consent mechanisms.',
    applicable: true,
    justification: 'Ensures data provenance and prevents regulatory penalties under GDPR, DPDP Act, and copyright statutes.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Data Ingestion Due Diligence Records","Vendor Data Acquisition Agreements","Statutory Consent Audit Trail"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.7.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.4',
    title: 'Quality of data for AI systems',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and apply data quality criteria for data used in AI systems, covering accuracy, completeness, integrity, representativeness, and timeliness.',
    guidance: 'Deploy automated data quality profiling pipelines detecting missing values, outlier distributions, label errors, and demographic skews.',
    applicable: true,
    justification: 'Garbage in, garbage out: robust data quality is a prerequisite for fair and reliable model inferences.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Data Quality Benchmark Suite Report","Missing Value & Outlier Profile Matrix","Dataset Representativeness Assessment"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.7.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.5',
    title: 'Data provenance',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall track and document the provenance, lineage, and transformations applied to data throughout the AI system lifecycle.',
    guidance: 'Utilize data versioning tooling (DVC, Delta Lake) tracking raw ingestion, feature extraction, filtering, and tokenization steps.',
    applicable: true,
    justification: 'Enables complete reproducibility and forensic tracking of data transformations.',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["Data Lineage & Provenance Graph","Data Transformation Pipeline Code","DVC / Git LFS Dataset Version Hashes"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.7.5 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.7.6',
    title: 'Data preparation',
    category: 'Data for AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and control processes for data preparation, including data cleaning, anonymization, pseudonymization, labeling, and augmentation.',
    guidance: 'Enforce automated PII redaction, differential privacy injection where required, and dual-blind labeling protocols with inter-annotator agreement metrics.',
    applicable: true,
    justification: 'Ensures consistent preprocessing, label integrity, and strict adherence to privacy regulations (GDPR/DPDP).',
    maturityLevel: 4,
    responsibleDepartment: 'Data Science & AI Engineering',
    evidenceRequirements: ["PII Scrubbing & Anonymization SOP","Annotator Agreement Benchmark Report","Data Preprocessing Pipeline Specs"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.7.6 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.2',
    title: 'System documentation and information for users',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall provide adequate system documentation, user manuals, instructions for use, and guidance on interpreting AI outputs.',
    guidance: 'Author clear user guides detailing system capabilities, expected error rates, confidence score interpretations, and override steps.',
    applicable: true,
    justification: 'Ensures users understand system recommendations, avoid automation bias, and know when to apply human judgment.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["End-User Operating Manual","AI Output Interpretation Guide","Human Override Procedure Documentation"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.8.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.3',
    title: 'External reporting',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and implement processes for external reporting of information about AI systems to relevant interested parties, regulators, and affected individuals.',
    guidance: 'Publish public AI transparency statements, model disclosures, regulatory reporting dossiers, and environmental footprint metrics.',
    applicable: true,
    justification: 'Builds public trust, complies with statutory transparency mandates, and satisfies interested party expectations.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["Public AI Transparency Disclosure","Regulatory Notification Dossier","External Reporting Procedure"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.8.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.4',
    title: 'Communication of incidents',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish processes for communicating AI-related incidents, adverse outcomes, and severe model failures to affected parties and regulatory authorities.',
    guidance: 'Define statutory notification timelines (e.g. 72-hour regulatory breach, mandatory disclosure of high-severity AI safety incidents).',
    applicable: true,
    justification: 'Ensures rapid, transparent stakeholder communication in the event of algorithmic harm or data breach.',
    maturityLevel: 4,
    responsibleDepartment: 'Information Security & Compliance',
    evidenceRequirements: ["AI Incident Notification Protocol","Template Customer Advisory Notices","Regulatory Breach Escalation Matrix"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.8.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.8.5',
    title: 'Information for interested parties',
    category: 'Information for Interested Parties',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall provide clear, meaningful, and accessible information to interested parties regarding the operation, capabilities, limitations, and intended use of AI systems.',
    guidance: 'Provide user-friendly system explanations, terms of use, privacy notices, and AI notification banners notifying users they are interacting with an AI.',
    applicable: true,
    justification: 'Mandatory transparency requirement ensuring users are fully informed of AI interactions and automated decisions.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["Customer-Facing AI Disclosure UI Screenshots","Terms of Use with AI Clauses","Plain-Language Model Factsheets"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.8.5 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.2',
    title: 'Processes for responsible use of AI systems',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define, implement, and maintain processes for the responsible and ethical use of AI systems across operational workflows.',
    guidance: 'Publish internal AI Acceptable Use Policies covering prohibited prompts, intellectual property protection, and automated decision review.',
    applicable: true,
    justification: 'Prevents employee misuse, confidential data leakage, and unvetted shadow AI tool adoption.',
    maturityLevel: 4,
    responsibleDepartment: 'Human Resources & People Ops',
    evidenceRequirements: ["Workforce AI Acceptable Use Policy","Annual Policy Attestation Log","Sanctioned AI Tool Whitelist"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.9.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.3',
    title: 'Objectives for responsible use of AI systems',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish and track measurable objectives for the responsible use of AI systems, aligning with ethical standards and risk appetite.',
    guidance: 'Document specific business cases, expected ROI, efficiency gains, and risk constraints for every internal AI deployment.',
    applicable: true,
    justification: 'Ensures AI deployments are purposeful, strategically justified, and governed by return-on-risk metrics.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["AI Business Case Charter","Strategic Objectives Alignment Review","Quarterly Value Realization Report"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.9.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.9.4',
    title: 'Intended use of the AI system',
    category: 'Use of AI Systems',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall define and communicate the intended use, operating boundaries, and explicit out-of-scope uses of AI systems to prevent unintended operation or misuse.',
    guidance: 'Specify permitted use cases, operational constraints, and explicitly prohibited applications in user agreements and system prompts.',
    applicable: true,
    justification: 'Prevents model misuse, operational out-of-domain errors, and regulatory non-compliance.',
    maturityLevel: 4,
    responsibleDepartment: 'Product Management & UX',
    evidenceRequirements: ["Intended Use Boundary Specification","Out-of-Scope Use Declaration","System Prompt Boundary Constraints"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.9.4 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.2',
    title: 'Allocating responsibilities',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall clearly define, allocate, and document responsibilities for AI activities between the organization, suppliers, partners, and customers throughout the AI value chain.',
    guidance: 'Formalize shared responsibility matrices across AI foundation model providers, fine-tuning partners, application integrators, and downstream users.',
    applicable: true,
    justification: 'Clarifies legal and operational boundaries across complex multi-stakeholder AI supply chains.',
    maturityLevel: 4,
    responsibleDepartment: 'Legal & Regulatory Affairs',
    evidenceRequirements: ["AI Shared Responsibility Matrix","Vendor Partner Governance Framework","Customer Terms of Service AI Addendum"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.10.2 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.3',
    title: 'Suppliers',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall establish and implement processes to manage risks associated with AI suppliers, including foundation model APIs, data annotation vendors, and computing platforms.',
    guidance: 'Execute pre-contractual due diligence questionnaires, verify Zero Data Retention (ZDR) clauses, evaluate upstream model deprecation policies, and mandate SOC 2 / ISO 27001 evidence.',
    applicable: true,
    justification: 'Prevents intellectual property loss, data leakage, and silent model deprecation risks from external vendors.',
    maturityLevel: 4,
    responsibleDepartment: 'Procurement & Vendor Management',
    evidenceRequirements: ["AI Vendor Due Diligence Questionnaires","Executed Data Processing Addenda with ZDR","Annual AI Supplier Risk Review"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.10.3 requirements.',
    implementationStatus: 'Implemented'
  },
  {
    controlCode: 'A.10.4',
    title: 'Customers',
    category: 'Third-Party & Customer Relationships',
    framework: 'ISO/IEC 42001:2023',
    description: 'The organization shall determine and communicate customer obligations, operational prerequisites, and usage guidelines for AI systems provided to customers.',
    guidance: 'Author customer integration guides, responsible use covenants, SLA commitments, and terms specifying customer responsibilities for input data hygiene and human oversight.',
    applicable: true,
    justification: 'Safeguards the organization against downstream misuse or customer negligence when deploying customer-facing AI capabilities.',
    maturityLevel: 4,
    responsibleDepartment: 'Customer Success & Legal Affairs',
    evidenceRequirements: ["Customer AI Implementation Guide","Acceptable Customer Use Policy for AI APIs","Customer Onboarding Responsibility Sign-Off"],
    collectionFrequency: 'Annual',
    acceptanceCriteria: 'Formally documented and approved evidence meeting ISO/IEC 42001:2023 A.10.4 requirements.',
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
    strictControls: ['A.5.3', 'A.6.2.4', 'A.7.3', 'A.9.2', 'A.10.2']
  },
  {
    sector: 'Healthcare & Life Sciences',
    keyConsiderations: 'Diagnostic accuracy, clinical safety, patient privacy (HIPAA/GDPR), medical device regulation, rigorous validation holdout sets.',
    recommendedScoping: 'AI_DEVELOPER',
    strictControls: ['A.5.2', 'A.6.2.4', 'A.6.2.7', 'A.7.5', 'A.10.2']
  },
  {
    sector: 'B2B Enterprise Software & SaaS',
    keyConsiderations: 'Multi-tenant isolation, customer data protection, zero data retention for third-party APIs, copyright indemnity, SLA stability.',
    recommendedScoping: 'AI_DEPLOYER',
    strictControls: ['A.2.2', 'A.4.2', 'A.8.3', 'A.9.2', 'A.10.2', 'A.10.3']
  }
];

// ----------------------------------------------------------------------------
// CROSS-FRAMEWORK HARMONIZATION MAPPINGS
// ----------------------------------------------------------------------------
export const ISO42001_CROSS_MAPPINGS: CrossFrameworkMappingRule[] = [
  {
    id: 'MAP-AI-01',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.2.2',
    sourceRequirementTitle: 'AI Policy',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.5.1',
    targetTitle: 'Policies for information security',
    mappingType: 'SUPERSET',
    justificationNotes: 'ISO 42001 AI Policy builds directly upon ISO 27001 A.5.1 information security policy governance structure.',
    humanVerified: false,
    validationStatus: 'SEEDED_PENDING_VALIDATION',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-02',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.7.5',
    sourceRequirementTitle: 'Data provenance and tracking',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.8.11',
    targetTitle: 'Data masking',
    mappingType: 'RELATED_OVERLAP',
    justificationNotes: 'PII scrubbing in AI data preparation pipelines aligns with ISO 27001 A.8.11 masking controls, but enterprise data masking requires comprehensive ISMS evaluation.',
    humanVerified: false,
    validationStatus: 'SEEDED_PENDING_VALIDATION',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-03',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.6.2.2',
    sourceRequirementTitle: 'Requirements and design of AI systems',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.8.25',
    targetTitle: 'Secure development life cycle',
    mappingType: 'RELATED_OVERLAP',
    justificationNotes: 'MLOps pipelines and secure code gates align with ISO 27001 secure development lifecycle requirements.',
    humanVerified: false,
    validationStatus: 'SEEDED_PENDING_VALIDATION',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-04',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.10.3',
    sourceRequirementTitle: 'AI supplier relationships',
    targetFramework: 'ISO/IEC 27001:2022',
    targetControlOrClauseCode: 'A.5.19',
    targetTitle: 'Information security in supplier relationships',
    mappingType: 'SUPERSET',
    justificationNotes: 'AI vendor risk assessment extends standard ISO 27001 supplier security due diligence.',
    humanVerified: false,
    validationStatus: 'SEEDED_PENDING_VALIDATION',
    evidenceReusability: 'DIRECT_REUSE'
  },
  {
    id: 'MAP-AI-05',
    sourceFramework: 'ISO/IEC 42001:2023',
    sourceRequirementCode: 'A.5.2', // corrected from A.5.1 (not an Annex A ID) to match SKANDA's own 42001 control list; still pending validation
    sourceRequirementTitle: 'AI system impact assessment process',
    targetFramework: 'MAS TRM 2021',
    targetControlOrClauseCode: 'Sec 3.0',
    targetTitle: 'IT Risk Management Framework & MAS FEAT Principles',
    mappingType: 'RELATED_OVERLAP',
    justificationNotes: 'MAS TRM technology risk assessments map directly to AI-SIA ethical and operational impact evaluations.',
    humanVerified: false,
    validationStatus: 'SEEDED_PENDING_VALIDATION',
    evidenceReusability: 'REQUIRES_ADDITIONAL_METRIC'
  }
];
