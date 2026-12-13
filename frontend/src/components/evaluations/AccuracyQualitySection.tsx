'use client';

import { BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { AccuracyMetrics } from '@/lib/types/evaluation';
import { EvalBarRow, EvalSectionHeader } from './EvalPrimitives';

interface AccuracyQualitySectionProps {
  metrics: AccuracyMetrics;
}

export function AccuracyQualitySection({ metrics }: AccuracyQualitySectionProps) {
  const coreMetrics = [
    { label: 'Accuracy', value: (metrics.accuracy * 100).toFixed(1), desc: 'Factual correctness across predictions' },
    { label: 'Precision', value: (metrics.precision * 100).toFixed(1), desc: 'Relevant ratio among generated statements' },
    { label: 'Recall', value: (metrics.recall * 100).toFixed(1), desc: 'Reference coverage successfully retained' },
    { label: 'F1 score', value: (metrics.f1_score * 100).toFixed(1), desc: 'Harmonic mean of precision and recall' },
    { label: 'Exact match', value: (metrics.exact_match * 100).toFixed(1), desc: 'Direct match against reference text' },
    { label: 'Semantic sim.', value: (metrics.semantic_similarity * 100).toFixed(1), desc: 'Cosine vector meaning similarity' },
  ];

  const bleuScores = [
    { label: 'BLEU-1 (unigrams)', value: (metrics.bleu_1 * 100).toFixed(1) },
    { label: 'BLEU-2 (bigrams)', value: (metrics.bleu_2 * 100).toFixed(1) },
    { label: 'BLEU-3 (trigrams)', value: (metrics.bleu_3 * 100).toFixed(1) },
    { label: 'BLEU-4 (4-grams)', value: (metrics.bleu_4 * 100).toFixed(1) },
  ];

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={CheckCircle2}
        title="Accuracy & quality metrics"
        description="Factual accuracy, token precision/recall balance, exact match frequency, and n-gram overlap."
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {coreMetrics.map((item) => (
          <Card key={item.label} className="p-3.5 space-y-1.5">
            <span className="block text-xs text-muted-foreground truncate">
              {item.label}
            </span>
            <div className="font-mono text-[22px] font-medium text-foreground tabular-nums">
              {item.value}
              <span className="ml-0.5 text-xs text-muted-foreground">%</span>
            </div>
            <p className="text-[11px] text-subtle-foreground line-clamp-2 leading-relaxed">
              {item.desc}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              ROUGE overlap scores
            </h3>
            <Badge tone="status-verified">Recall-focused</Badge>
          </div>
          <div className="space-y-3">
            <EvalBarRow label="ROUGE-1 (unigram overlap)" valuePct={metrics.rouge_1 * 100} tone="verified" />
            <EvalBarRow label="ROUGE-2 (bigram phrase overlap)" valuePct={metrics.rouge_2 * 100} tone="verified" />
            <EvalBarRow label="ROUGE-L (longest common subsequence)" valuePct={metrics.rouge_l * 100} tone="verified" />
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Layers className="h-4 w-4 text-primary" />
              BLEU n-gram precision
            </h3>
            <Badge tone="primary">Precision-focused</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {bleuScores.map((b) => (
              <div
                key={b.label}
                className="rounded-lg border border-border bg-surface-sunken p-3 space-y-1"
              >
                <span className="block text-xs text-muted-foreground">{b.label}</span>
                <span className="block font-mono text-[19px] font-medium text-foreground tabular-nums">
                  {b.value}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
