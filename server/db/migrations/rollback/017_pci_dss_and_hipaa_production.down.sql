-- Rollback for Migration 017 (PCI DSS v4.0.1 & HIPAA Compliance Tables)
DROP TABLE IF EXISTS pci_payment_scripts;
DROP TABLE IF EXISTS pci_tpsp_vendors;
DROP TABLE IF EXISTS pci_saq_profiles;
DROP TABLE IF EXISTS pci_targeted_risk_analyses;
DROP TABLE IF EXISTS pci_asv_pentest_scans;
DROP TABLE IF EXISTS pci_cde_scope_assets;
DROP TABLE IF EXISTS pci_requirement_assessments;
DROP TABLE IF EXISTS hipaa_breach_incidents;
DROP TABLE IF EXISTS hipaa_baa_registers;
DROP TABLE IF EXISTS hipaa_ephi_risk_analyses;
DROP TABLE IF EXISTS hipaa_safeguard_assessments;
