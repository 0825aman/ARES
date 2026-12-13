export interface GuardrailCategoryStatus {
  status: string;
  features: string[];
}

export interface GuardrailsStatusResponse {
  status: string;
  system_name: string;
  version: string;
  categories: Record<string, GuardrailCategoryStatus>;
  recent_audit_events_count: number;
}

export interface OperationalBudgetsPolicy {
  max_execution_time_seconds: number;
  max_tokens_per_run: number;
  max_cost_budget_usd: number;
  max_supervisor_iterations: number;
  max_critic_cycles: number;
}

export interface GuardrailsPoliciesResponse {
  role_tool_permissions: Record<string, string[]>;
  restricted_system_tools: string[];
  user_roles_rbac: Record<string, string[]>;
  actions_requiring_human_approval: Record<string, string>;
  operational_budgets: OperationalBudgetsPolicy;
  failover_chain?: string[];
}

export interface GuardrailAuditEntry {
  timestamp: string;
  guardrail_type: string;
  event_type: string;
  decision: string;
  details: Record<string, unknown>;
}

export interface ValidateInputRequest {
  text: string;
  mask_pii?: boolean;
}

export interface DetectedPIIEntity {
  type: string;
  masked: string;
}

export interface ValidateInputResponse {
  is_valid: boolean;
  sanitized_text: string;
  risk_score: number;
  violations: string[];
  detected_pii: DetectedPIIEntity[];
  detected_injections: string[];
  detected_malicious: string[];
  detected_inappropriate: string[];
}

export interface ValidateOutputRequest {
  text: string;
  expected_format?: 'text' | 'json' | 'report';
  citations?: Array<Record<string, unknown>>;
  claims?: Array<Record<string, unknown>>;
}

export interface ValidateOutputResponse {
  is_valid: boolean;
  hallucination_score: number;
  toxicity_score: number;
  violations: string[];
  redacted_secrets: string[];
  format_errors: string[];
  unsupported_claims_count: number;
}
