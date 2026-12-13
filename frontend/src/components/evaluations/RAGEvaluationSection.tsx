'use client';

import { Database } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { RAGMetrics } from '@/lib/types/evaluation';
import { EvalSectionHeader } from './EvalPrimitives';

interface RAGEvaluationSectionProps {
  metrics: RAGMetrics;
}

export function RAGEvaluationSection({ metrics }: RAGEvaluationSectionProps) {
  const ragCards = [
    {
      title: 'Context precision',
      score: metrics.context_precision,
      desc: 'Whether retrieved document and web snippets align directly with the research query.',
    },
    {
      title: 'Context recall',
      score: metrics.context_recall,
      desc: 'Share of required reference evidence present inside the retrieved chunks.',
    },
    {
      title: 'Faithfulness',
      score: metrics.faithfulness,
      desc: 'Degree to which generated findings are strictly inferable from cited sources.',
    },
    {
      title: 'Answer relevancy',
      score: metrics.answer_relevancy,
      desc: 'How directly the synthesized report resolves the user prompt.',
    },
    {
      title: 'Context relevancy',
      score: metrics.context_relevancy,
      desc: 'Signal-to-noise ratio of retrieved evidence passages.',
    },
    {
      title: 'Groundedness',
      score: metrics.groundedness,
      desc: 'Verification strength across claim-to-evidence citation bindings.',
    },
  ];

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={Database}
        title="RAG retrieval & grounding metrics"
        description="Context retrieval signal, answer faithfulness, evidence grounding, and citation alignment."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ragCards.map((card) => {
          const percent = card.score * 100;
          const isStrong = percent >= 85;
          return (
            <Card key={card.title} className="p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{card.title}</span>
                  <Badge tone={isStrong ? 'status-verified' : 'status-paused'}>
                    {isStrong ? 'Strong' : 'Monitored'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-subtle-foreground">Score</span>
                  <span className="font-mono text-[20px] font-medium text-foreground tabular-nums">
                    {percent.toFixed(1)}%
                  </span>
                </div>
                <Progress
                  value={percent}
                  indicatorClassName={isStrong ? 'bg-status-verified' : 'bg-primary'}
                />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
