'use client';

import { useState } from 'react';
import { AlertCircle, FlaskConical, Loader2, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { evaluateCustomText } from '@/lib/api/evaluations';
import type { CustomEvaluationResult } from '@/lib/types/evaluation';

const EXAMPLE_QUERY =
  'How do RAG systems reduce unsupported assertions in domain QA?';
const EXAMPLE_GENERATED =
  'Retrieval-augmented generation anchors model synthesis to verified source passages retrieved at query time, improving citation grounding and reducing hallucinated claims.';
const EXAMPLE_REFERENCE =
  'Retrieval-augmented generation reduces hallucinations by grounding synthesis against verified external source passages retrieved at query time.';
const EXAMPLE_CONTEXT =
  'Empirical benchmarks demonstrate that attaching retrieved passages improves faithfulness and factual grounding compared to closed-book generation.';

export function CustomEvaluationPanel() {
  const [query, setQuery] = useState('');
  const [generatedText, setGeneratedText] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [contextsInput, setContextsInput] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CustomEvaluationResult | null>(null);

  const loadSample = () => {
    setError(null);
    setQuery(EXAMPLE_QUERY);
    setGeneratedText(EXAMPLE_GENERATED);
    setReferenceText(EXAMPLE_REFERENCE);
    setContextsInput(EXAMPLE_CONTEXT);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!generatedText.trim() || !referenceText.trim()) {
      setError('Both generated text and reference text are required to run evaluation.');
      return;
    }

    const contexts = contextsInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    setEvaluating(true);
    try {
      const response = (await evaluateCustomText({
        query: query.trim() || undefined,
        generated_text: generatedText.trim(),
        reference_text: referenceText.trim(),
        retrieved_contexts: contexts,
      })) as CustomEvaluationResult;
      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to evaluate custom text pair.',
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="flex items-center gap-2 text-[15.5px] font-medium text-foreground">
            <FlaskConical className="h-4 w-4 text-primary" />
            Test custom text
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Score a generated answer against a reference text and retrieved context via the live evaluation engine.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={loadSample}
          disabled={evaluating}
          className="gap-1.5 self-start sm:self-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Load example
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-status-failed/40 bg-status-failed/10 px-3.5 py-2.5 text-sm text-status-failed"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="eval-custom-query">
            Research query{' '}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="eval-custom-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Optional question used to compute context precision & answer relevancy"
            disabled={evaluating}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="eval-custom-generated">
              Generated text <span className="text-status-failed">*</span>
            </Label>
            <Textarea
              id="eval-custom-generated"
              value={generatedText}
              onChange={(e) => setGeneratedText(e.target.value)}
              rows={3}
              placeholder="Paste synthesized answer or report excerpt..."
              disabled={evaluating}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="eval-custom-reference">
              Reference ground truth <span className="text-status-failed">*</span>
            </Label>
            <Textarea
              id="eval-custom-reference"
              value={referenceText}
              onChange={(e) => setReferenceText(e.target.value)}
              rows={3}
              placeholder="Paste expected reference answer..."
              disabled={evaluating}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="eval-custom-contexts">
            Retrieved context passages{' '}
            <span className="font-normal text-muted-foreground">(one per line, optional)</span>
          </Label>
          <Textarea
            id="eval-custom-contexts"
            value={contextsInput}
            onChange={(e) => setContextsInput(e.target.value)}
            rows={2}
            placeholder="Paste retrieved source snippets (one per line) to score RAG faithfulness..."
            disabled={evaluating}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={evaluating} className="gap-2">
            {evaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Evaluating...
              </>
            ) : (
              'Evaluate text'
            )}
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-4 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">
              Evaluation output
            </span>
            <Badge
              tone={
                result.safety.toxicity_score < 0.05 &&
                result.safety.bias_score < 0.05
                  ? 'status-verified'
                  : 'status-paused'
              }
            >
              Safety cleared
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {[
              { label: 'F1 score', val: `${(result.accuracy_and_quality.f1_score * 100).toFixed(1)}%` },
              { label: 'Precision', val: `${(result.accuracy_and_quality.precision * 100).toFixed(1)}%` },
              { label: 'Recall', val: `${(result.accuracy_and_quality.recall * 100).toFixed(1)}%` },
              { label: 'Semantic sim.', val: `${(result.accuracy_and_quality.semantic_similarity * 100).toFixed(1)}%` },
              { label: 'Faithfulness', val: `${(result.rag.faithfulness * 100).toFixed(1)}%` },
              { label: 'Relevancy', val: `${(result.rag.answer_relevancy * 100).toFixed(1)}%` },
              { label: 'Ctx precision', val: `${(result.rag.context_precision * 100).toFixed(1)}%` },
              { label: 'Toxicity', val: `${(result.safety.toxicity_score * 100).toFixed(1)}%` },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-border bg-surface-sunken p-2.5 space-y-0.5"
              >
                <span className="block text-[11px] text-subtle-foreground truncate">
                  {m.label}
                </span>
                <span className="block font-mono text-sm font-medium text-foreground tabular-nums">
                  {m.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
