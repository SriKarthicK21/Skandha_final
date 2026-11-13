// Server-only side-effect module: wires the durable SQLite audit ledger into the
// platform audit service. Imported by server.ts (and by tests that need durability).
import { EnterpriseAuditService } from '../EnterpriseAuditService.js';
import { durableAuditLedger } from './DurableAuditLedger.js';

EnterpriseAuditService.registerDurableLedger(durableAuditLedger);
