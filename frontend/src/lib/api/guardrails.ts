import { apiFetch } from './client';
import type {
  GuardrailAuditEntry,
  GuardrailsPoliciesResponse,
  GuardrailsStatusResponse,
  ValidateInputRequest,
  ValidateInputResponse,
  ValidateOutputRequest,
  ValidateOutputResponse,
} from '@/lib/types/guardrails';

export async function getGuardrailsStatus(): Promise<GuardrailsStatusResponse> {
  return apiFetch<GuardrailsStatusResponse>('/api/v1/guardrails/status');
}

export async function getGuardrailsPolicies(): Promise<GuardrailsPoliciesResponse> {
  return apiFetch<GuardrailsPoliciesResponse>('/api/v1/guardrails/policies');
}

export async function getGuardrailsAuditTrail(
  limit = 50,
): Promise<GuardrailAuditEntry[]> {
  return apiFetch<GuardrailAuditEntry[]>(
    `/api/v1/guardrails/audit-trail?limit=${encodeURIComponent(String(limit))}`,
  );
}

export async function validateGuardrailInput(
  payload: ValidateInputRequest,
): Promise<ValidateInputResponse> {
  return apiFetch<ValidateInputResponse>('/api/v1/guardrails/validate-input', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function validateGuardrailOutput(
  payload: ValidateOutputRequest,
): Promise<ValidateOutputResponse> {
  return apiFetch<ValidateOutputResponse>('/api/v1/guardrails/validate-output', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
