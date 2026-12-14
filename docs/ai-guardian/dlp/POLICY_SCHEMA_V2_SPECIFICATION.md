# SKANDA ENTERPRISE AI GUARDIAN – POLICY SCHEMA V2 SPECIFICATION
## Signed Policy Package Schema Extension, Capability Gates, and Contextual Evaluation Rules

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-5, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Policy Architecture & Capability Gating

The Policy Engine reuses the cryptographic trust chain established in Increment 3:
- Policies are compiled into canonical JSON, signed with `ES256` detached JWS signatures, and distributed to enrolled endpoints via the signed policy distribution route.
- **Monotonic Anti-Rollback:** Endpoints reject any policy where `sequence_number <= current_active_sequence_number`.

### 1.1 Capability Gating on Policy Publication
The backend policy authoring service (`server/services/aiGuardian/policy/`) strictly enforces activation lock capability dependencies before compiling or signing a policy draft:

```
+----------------------------------------------------------------------------------------------------+
|                                    CAPABILITY GATING RULES MATRIX                                   |
+--------------------------------------+-------------------------------------------------------------+
| Policy Feature Included in Draft     | Required Unlocked Server Capability                         |
+--------------------------------------+-------------------------------------------------------------+
| Enable DLP Detection on any Surface  | `LIVE_DETECTION_ON_CUSTOMER_DATA`                           |
| Policy Action == 'BLOCK' or 'REDACT' | `ENFORCEMENT_AND_BLOCKING`                                  |
| User / Device Attribution Telemetry  | `EMPLOYEE_MONITORING`                                       |
+--------------------------------------+-------------------------------------------------------------+
```

**Non-Negotiable Refusal:** If an administrator attempts to publish a policy containing `BLOCK` rules while `ENFORCEMENT_AND_BLOCKING` is in the `LOCKED` state, the server aborts compilation with HTTP 403: `CAPABILITY_LOCKED: Action 'BLOCK' requires unlocked ENFORCEMENT_AND_BLOCKING`. The extension never directly accesses the activation lock; the server enforces the boundary at authoring time.

---

## 2. Policy Schema v2 JSON Schema Specification

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://skanda.io/schemas/policy-v2.json",
  "title": "SkandaAiGuardianPolicyPackageV2",
  "type": "object",
  "required": [
    "schema_version",
    "policy_id",
    "tenant_id",
    "sequence_number",
    "issued_at",
    "platforms",
    "dlp_rules",
    "default_action"
  ],
  "properties": {
    "schema_version": {
      "type": "string",
      "const": "2.0.0"
    },
    "policy_id": {
      "type": "string",
      "format": "uuid"
    },
    "tenant_id": {
      "type": "string",
      "format": "uuid"
    },
    "sequence_number": {
      "type": "integer",
      "minimum": 1
    },
    "issued_at": {
      "type": "string",
      "format": "date-time"
    },
    "expires_at": {
      "type": "string",
      "format": "date-time"
    },
    "platforms": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["platform_id", "tier", "enabled_surfaces"],
        "properties": {
          "platform_id": { "type": "string", "enum": ["chatgpt", "claude", "gemini", "copilot", "generic"] },
          "tier": { "type": "string", "enum": ["APPROVED_AI", "UNAPPROVED_AI", "MONITORED_AI"] },
          "enabled_surfaces": {
            "type": "array",
            "items": { "type": "string", "enum": ["prompt", "paste", "attachment"] }
          }
        }
      }
    },
    "detector_configuration": {
      "type": "object",
      "properties": {
        "enabled_detector_ids": {
          "type": "array",
          "items": { "type": "string" }
        },
        "enabled_country_packs": {
          "type": "array",
          "items": { "type": "string", "enum": ["pack_in", "pack_sg", "pack_us", "pack_uk", "pack_de", "pack_ph", "pack_ng", "pack_jp"] }
        },
        "confidence_thresholds": {
          "type": "object",
          "additionalProperties": { "type": "integer", "minimum": 0, "maximum": 100 }
        }
      }
    },
    "tenant_assets": {
      "type": "object",
      "properties": {
        "dictionaries": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["id", "sha256", "match_type", "terms"],
            "properties": {
              "id": { "type": "string" },
              "sha256": { "type": "string" },
              "match_type": { "type": "string", "enum": ["WORD_BOUNDARY", "SUBSTRING"] },
              "terms": { "type": "array", "items": { "type": "string" }, "maxItems": 5000 }
            }
          }
        },
        "custom_patterns": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["id", "sha256", "regex", "tier"],
            "properties": {
              "id": { "type": "string" },
              "sha256": { "type": "string" },
              "regex": { "type": "string", "maxLength": 256 },
              "tier": { "type": "string", "enum": ["INTERNAL", "CONFIDENTIAL", "RESTRICTED"] }
            }
          }
        }
      }
    },
    "dlp_rules": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["rule_id", "priority", "conditions", "action"],
        "properties": {
          "rule_id": { "type": "string" },
          "priority": { "type": "integer" },
          "conditions": {
            "type": "object",
            "properties": {
              "categories": { "type": "array", "items": { "type": "string" } },
              "min_classification": { "type": "string", "enum": ["INTERNAL", "CONFIDENTIAL", "RESTRICTED"] },
              "min_confidence": { "type": "string", "enum": ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
              "min_sensitivity_score": { "type": "integer", "minimum": 0, "maximum": 1000 },
              "platform_tiers": { "type": "array", "items": { "type": "string" } }
            }
          },
          "action": { "type": "string", "enum": ["ALLOW", "WARN", "BLOCK", "REDACT"] },
          "user_override_allowed": { "type": "boolean" },
          "redaction_pattern": { "type": "string" }
        }
      }
    },
    "attachment_controls": {
      "type": "object",
      "required": ["max_file_size_bytes", "allowed_mime_types", "uninspectable_action"],
      "properties": {
        "max_file_size_bytes": { "type": "integer", "maximum": 10485760 },
        "allowed_mime_types": { "type": "array", "items": { "type": "string" } },
        "uninspectable_action": { "type": "string", "enum": ["WARN", "BLOCK"] }
      }
    },
    "default_action": {
      "type": "string",
      "enum": ["ALLOW", "WARN", "BLOCK"]
    }
  }
}
```

---

## 3. Contextual Evaluation Algorithm

The evaluation engine evaluates policy rules deterministically in descending priority order:

1. **Context Construction:** Assemble input context tuple:
   $$\mathcal{C} = \langle \text{platform\_id}, \text{tier}, \text{surface}, \text{findings}, \text{classification}, \text{confidence}, \text{sensitivity\_score} \rangle$$
2. **Rule Traversal:** Evaluate `dlp_rules` ordered by `priority` ascending (1 = highest priority).
3. **Condition Matching:** A rule matches if all specified conditions (categories, minimum classification, minimum confidence, minimum score) are satisfied.
4. **Tie-Breaking:** If multiple rules share the identical priority, the most restrictive action wins:
   $$\text{BLOCK} > \text{REDACT} > \text{WARN} > \text{ALLOW}$$
5. **Default Fallback:** If no rule matches, apply `default_action` (default: `ALLOW`).
6. **Path Enforceability Check:** If the evaluated action is `BLOCK` or `REDACT` but the input surface does not support interception, return outcome `NOT_ENFORCEABLE_ON_PATH` and log telemetry.

---

## 4. Schema Compatibility Window & Safe Rollback

- **Supported Version Window:** The extension accepts schema versions `1.0.0` and `2.0.0`.
- **Incompatible Schema Handling:** If the extension receives a policy with `schema_version > 2.0.0`:
  1. The extension refuses activation.
  2. The extension retains its currently active valid policy package.
  3. Telemetry event `EVT_POLICY_VERSION_INCOMPATIBLE` is enqueued to inform administrators of required extension updates.
