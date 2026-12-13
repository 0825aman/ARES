export type AgentId = 'planner' | 'researcher' | 'supervisor' | 'critic';

export interface AgentTokenStyle {
  id: string;
  label: string;
  dotClass: string;
  textClass: string;
  softBgClass: string;
  borderClass: string;
  badgeTone:
    | 'agent-planner'
    | 'agent-researcher'
    | 'agent-supervisor'
    | 'agent-critic'
    | 'neutral';
  cssColor: string;
  cssSoftBg: string;
  cssBorder: string;
}

const AGENT_STYLE_MAP: Record<AgentId, AgentTokenStyle> = {
  planner: {
    id: 'planner',
    label: 'Planner',
    dotClass: 'bg-agent-planner',
    textClass: 'text-agent-planner',
    softBgClass: 'bg-agent-planner/10',
    borderClass: 'border-agent-planner/35',
    badgeTone: 'agent-planner',
    cssColor: 'hsl(var(--agent-planner))',
    cssSoftBg: 'hsl(var(--agent-planner) / 0.14)',
    cssBorder: 'hsl(var(--agent-planner) / 0.45)',
  },
  researcher: {
    id: 'researcher',
    label: 'Researcher',
    dotClass: 'bg-agent-researcher',
    textClass: 'text-agent-researcher',
    softBgClass: 'bg-agent-researcher/10',
    borderClass: 'border-agent-researcher/35',
    badgeTone: 'agent-researcher',
    cssColor: 'hsl(var(--agent-researcher))',
    cssSoftBg: 'hsl(var(--agent-researcher) / 0.14)',
    cssBorder: 'hsl(var(--agent-researcher) / 0.45)',
  },
  supervisor: {
    id: 'supervisor',
    label: 'Supervisor',
    dotClass: 'bg-agent-supervisor',
    textClass: 'text-agent-supervisor',
    softBgClass: 'bg-agent-supervisor/10',
    borderClass: 'border-agent-supervisor/35',
    badgeTone: 'agent-supervisor',
    cssColor: 'hsl(var(--agent-supervisor))',
    cssSoftBg: 'hsl(var(--agent-supervisor) / 0.14)',
    cssBorder: 'hsl(var(--agent-supervisor) / 0.45)',
  },
  critic: {
    id: 'critic',
    label: 'Critic',
    dotClass: 'bg-agent-critic',
    textClass: 'text-agent-critic',
    softBgClass: 'bg-agent-critic/10',
    borderClass: 'border-agent-critic/35',
    badgeTone: 'agent-critic',
    cssColor: 'hsl(var(--agent-critic))',
    cssSoftBg: 'hsl(var(--agent-critic) / 0.14)',
    cssBorder: 'hsl(var(--agent-critic) / 0.45)',
  },
};

export function getAgentStyle(agentId: string, fallbackLabel?: string): AgentTokenStyle {
  const key = agentId.trim().toLowerCase() as AgentId;
  if (key in AGENT_STYLE_MAP) {
    return AGENT_STYLE_MAP[key];
  }
  return {
    id: key || 'unknown',
    label: fallbackLabel || agentId || 'Agent',
    dotClass: 'bg-muted-foreground',
    textClass: 'text-muted-foreground',
    softBgClass: 'bg-surface-sunken',
    borderClass: 'border-border',
    badgeTone: 'neutral',
    cssColor: 'hsl(var(--muted-foreground))',
    cssSoftBg: 'hsl(var(--surface-sunken))',
    cssBorder: 'hsl(var(--border-strong))',
  };
}

/**
 * Ordered ramp built from teal (--primary) and neutral tokens by index.
 * Never reuses agent series tokens for models.
 */
const MODEL_RAMP = [
  { bgClass: 'bg-primary', cssColor: 'hsl(var(--primary))' },
  { bgClass: 'bg-primary/65', cssColor: 'hsl(var(--primary) / 0.65)' },
  { bgClass: 'bg-muted-foreground', cssColor: 'hsl(var(--muted-foreground))' },
  { bgClass: 'bg-border-strong', cssColor: 'hsl(var(--border-strong))' },
];

export function getModelRampStyle(index: number) {
  return MODEL_RAMP[index % MODEL_RAMP.length];
}
