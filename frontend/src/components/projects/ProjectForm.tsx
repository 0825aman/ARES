'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createProject } from '@/lib/api/projects';
import { PROJECT_CATEGORIES } from '@/lib/constants/categories';
import { SUPPORTED_LANGUAGES } from '@/lib/constants/languages';
import type { ProjectCategory } from '@/lib/types/project';
import { ApiError } from '@/lib/api/client';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SearchableSelect } from './SearchableSelect';
import { cn } from '@/lib/utils/cn';

const TITLE_MAX = 200;
const QUESTION_MAX = 1000;
const DESCRIPTION_MAX = 2000;

export function ProjectForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillQuestion = searchParams.get('question') ?? '';

  const [title, setTitle] = useState('');
  const [researchQuestion, setResearchQuestion] = useState(prefillQuestion);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('');
  const [outputLanguage, setOutputLanguage] = useState<string>('English');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefillQuestion && !researchQuestion) {
      setResearchQuestion(prefillQuestion.slice(0, QUESTION_MAX));
    }
    // Only sync when URL prefill changes on initial/search param navigation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillQuestion]);

  const categoryOptions = useMemo(
    () =>
      PROJECT_CATEGORIES.map((cat) => ({
        value: cat,
        label: cat,
      })),
    [],
  );

  const languageOptions = useMemo(
    () =>
      SUPPORTED_LANGUAGES.map((lang) => ({
        value: lang.name,
        label: lang.name,
        sublabel: lang.native !== lang.name ? lang.native : undefined,
        keywords: `${lang.code} ${lang.native} ${lang.name}`,
      })),
    [],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a mission title.');
      return;
    }
    if (title.length > TITLE_MAX) {
      setError(`Title must be ${TITLE_MAX} characters or fewer.`);
      return;
    }
    if (!researchQuestion.trim()) {
      setError('Please specify the core research question.');
      return;
    }
    if (researchQuestion.length > QUESTION_MAX) {
      setError(`Research question must be ${QUESTION_MAX} characters or fewer.`);
      return;
    }
    if (description.length > DESCRIPTION_MAX) {
      setError(`Background & scope must be ${DESCRIPTION_MAX} characters or fewer.`);
      return;
    }

    const selectedLangObj = SUPPORTED_LANGUAGES.find(
      (l) => l.name === outputLanguage,
    );
    const langInstruction = selectedLangObj
      ? `\n\n[Target Output Language: ${selectedLangObj.name} (${selectedLangObj.native})]`
      : `\n\n[Target Output Language: ${outputLanguage}]`;

    setSubmitting(true);
    try {
      const project = await createProject({
        title: title.trim(),
        research_question: `${researchQuestion.trim()}${langInstruction}`,
        description: description.trim() || undefined,
        category: (category as ProjectCategory) || undefined,
      });

      toast.success(`Mission "${project.title}" created.`);
      router.push(`/projects/${project.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the backend. Check the connection and try again.');
      }
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-status-failed/40 bg-status-failed/10 px-3.5 py-3 text-sm text-status-failed"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Group 1: The question */}
        <section className="space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-medium text-foreground">
              The question
            </h2>
            <p className="text-[13px] text-muted-foreground">
              State the central claim or hypothesis and any constraints for verification.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="title">
                Mission title <span className="text-status-failed">*</span>
              </Label>
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums',
                  title.length > TITLE_MAX
                    ? 'text-status-failed'
                    : 'text-subtle-foreground',
                )}
              >
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Enterprise RAG Citation Precision Benchmark"
              maxLength={TITLE_MAX}
              disabled={submitting}
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="research_question">
                Research question <span className="text-status-failed">*</span>
              </Label>
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums',
                  researchQuestion.length > QUESTION_MAX
                    ? 'text-status-failed'
                    : 'text-subtle-foreground',
                )}
              >
                {researchQuestion.length}/{QUESTION_MAX}
              </span>
            </div>
            <Textarea
              id="research_question"
              value={researchQuestion}
              onChange={(e) => setResearchQuestion(e.target.value)}
              placeholder="What specific question, comparison, or claim should the research swarm investigate and verify?"
              rows={3}
              maxLength={QUESTION_MAX}
              disabled={submitting}
              required
              className="resize-y"
            />
            <p className="text-xs text-muted-foreground">
              Guides query decomposition, source retrieval, and supervisor grading.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="description">
                Scope &amp; context{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums',
                  description.length > DESCRIPTION_MAX
                    ? 'text-status-failed'
                    : 'text-subtle-foreground',
                )}
              >
                {description.length}/{DESCRIPTION_MAX}
              </span>
            </div>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add preferred date ranges, excluded domains, target audience, or evaluation criteria..."
              rows={2}
              maxLength={DESCRIPTION_MAX}
              disabled={submitting}
              className="resize-y"
            />
          </div>
        </section>

        <Separator />

        {/* Group 2: Settings */}
        <section className="space-y-3.5">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-medium text-foreground">
              Settings
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Optional domain classification and final report language across 40 supported locales.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">
                Category{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <SearchableSelect
                id="category"
                value={category}
                onChange={setCategory}
                options={categoryOptions}
                clearOption={{ value: '', label: 'Unspecified' }}
                placeholder="Select domain..."
                searchPlaceholder="Search domains..."
                emptyMessage="No matching category."
                ariaLabel="Domain category"
                disabled={submitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="outputLanguage">Output language</Label>
              <SearchableSelect
                id="outputLanguage"
                value={outputLanguage}
                onChange={setOutputLanguage}
                options={languageOptions}
                placeholder="Select output language..."
                searchPlaceholder="Search 40 languages..."
                emptyMessage="No matching language."
                ariaLabel="Output language"
                disabled={submitting}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/projects" className="w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
          </Link>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating mission...
              </>
            ) : (
              <>
                Create mission
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
