'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Globe, Loader2, Network, ArrowRight, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils/cn';
import { FileUploadArea } from './FileUploadArea';
import { startRun, uploadDocuments } from '@/lib/api/runs';
import { ApiError } from '@/lib/api/client';
import { SUPPORTED_LANGUAGES } from '@/lib/constants/languages';
import type { ResearchRun } from '@/lib/types/run';

interface ResearchFormProps {
  projectId: string;
  defaultQuestion: string;
  onRunStarted: (run: ResearchRun) => void;
}

function parseInitialLanguage(q: string): {
  cleanQuestion: string;
  langCode: string;
} {
  const match = q.match(
    /\[(?:Target Output Language|Output Language|Target Language|Language):\s*([^\]]+)\]/i,
  );
  if (!match) return { cleanQuestion: q, langCode: 'en' };
  const targetStr = match[1].trim().toLowerCase();
  const found = SUPPORTED_LANGUAGES.find(
    (l) =>
      l.name.toLowerCase() === targetStr ||
      targetStr.includes(l.name.toLowerCase()) ||
      targetStr.includes(l.native.toLowerCase()),
  );
  return {
    cleanQuestion: q
      .replace(
        /\s*\[(?:Target Output Language|Output Language|Target Language|Language):\s*[^\]]+\]/i,
        '',
      )
      .trim(),
    langCode: found ? found.code : 'en',
  };
}

export function ResearchForm({
  projectId,
  defaultQuestion,
  onRunStarted,
}: ResearchFormProps) {
  const initial = parseInitialLanguage(defaultQuestion);
  const [question, setQuestion] = useState(initial.cleanQuestion);
  const [language, setLanguage] = useState<string>(initial.langCode);
  const [useWeb, setUseWeb] = useState(true);
  const [useDocs, setUseDocs] = useState(false);
  const [workflowMode, setWorkflowMode] = useState<'sequential' | 'multi_agent'>(
    'multi_agent',
  );
  const [verificationDepth, setVerificationDepth] = useState<'basic' | 'thorough'>(
    'basic',
  );
  const [files, setFiles] = useState<File[]>([]);
  const [serverRejected, setServerRejected] = useState<
    Array<{ filename: string; reason: string }>
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const selectedLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === language);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!useWeb && !useDocs) {
      setSourceError('Select at least one information source.');
      return;
    }
    if (useDocs && files.length === 0) {
      setSourceError('Upload at least one document for document research.');
      return;
    }
    setSourceError(null);
    setServerRejected([]);

    if (!question.trim()) {
      toast.error('Research question is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      let documentIds: string[] = [];

      if (useDocs && files.length > 0) {
        const uploadResult = await uploadDocuments(projectId, files);
        if (uploadResult.rejected.length > 0) {
          setServerRejected(uploadResult.rejected);
        }
        if (uploadResult.uploaded.length === 0) {
          toast.error('All uploaded files were rejected.');
          return;
        }
        documentIds = uploadResult.uploaded.map((d) => d.id);
        if (uploadResult.rejected.length > 0) {
          toast.warning(
            `${uploadResult.rejected.length} file(s) rejected; proceeding with ${uploadResult.uploaded.length}.`,
          );
        }
      }

      const finalQuestion =
        language !== 'en' && selectedLangObj
          ? `${question.trim()}\n\n[Target Output Language: ${selectedLangObj.name} (${selectedLangObj.native})]`
          : question.trim();

      const run = await startRun(projectId, {
        research_question: finalQuestion,
        use_web: useWeb,
        use_documents: useDocs && documentIds.length > 0,
        document_ids: documentIds,
        workflow_mode: workflowMode,
        verification_depth: verificationDepth,
      });

      toast.success('Research run started.');
      onRunStarted(run);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to start run. Please try again.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-border">
        <CardTitle>New research run</CardTitle>
        <CardDescription>
          Choose workflow architecture, retrieval channels, verification depth, and
          output language.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Research Question */}
          <div className="space-y-1.5">
            <Label htmlFor="research-question">Research question</Label>
            <Textarea
              id="research-question"
              rows={3}
              dir="auto"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What question should this research run investigate?"
              className="resize-none"
              disabled={isSubmitting}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Primary prompt for planning and retrieval</span>
              <span className="font-mono">{question.length}/1000</span>
            </div>
          </div>

          {/* Workflow Mode Radio Cards */}
          <div className="space-y-2">
            <Label>Workflow mode</Label>
            <div
              role="radiogroup"
              aria-label="Workflow mode"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <button
                type="button"
                role="radio"
                aria-checked={workflowMode === 'multi_agent'}
                onClick={() => setWorkflowMode('multi_agent')}
                disabled={isSubmitting}
                className={cn(
                  'flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  workflowMode === 'multi_agent'
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground">
                    <Network className="h-4 w-4 text-primary" />
                    Multi-agent swarm
                  </span>
                  <Badge tone="primary">Recommended</Badge>
                </div>
                <span className="text-xs leading-[18px] text-muted-foreground">
                  4-agent pipeline with planning, retrieval, supervision, and critic
                  verification.
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={workflowMode === 'sequential'}
                onClick={() => setWorkflowMode('sequential')}
                disabled={isSubmitting}
                className={cn(
                  'flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  workflowMode === 'sequential'
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground">
                  <ArrowRight className="h-4 w-4 text-primary" />
                  Sequential single-pass
                </span>
                <span className="text-xs leading-[18px] text-muted-foreground">
                  Linear single-pass research pipeline with direct citation grounding.
                </span>
              </button>
            </div>
          </div>

          {/* Retrieval Channels */}
          <div className="space-y-2">
            <Label>Retrieval channels</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                htmlFor="use-web"
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors duration-150',
                  useWeb
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <Checkbox
                  id="use-web"
                  checked={useWeb}
                  onCheckedChange={(v) => {
                    setUseWeb(!!v);
                    setSourceError(null);
                  }}
                  disabled={isSubmitting}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <p className="text-[13px] font-medium text-foreground">
                    Live web search
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Query public web sources and academic literature
                  </p>
                </div>
              </label>

              <label
                htmlFor="use-docs"
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors duration-150',
                  useDocs
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <Checkbox
                  id="use-docs"
                  checked={useDocs}
                  onCheckedChange={(v) => {
                    setUseDocs(!!v);
                    setSourceError(null);
                  }}
                  disabled={isSubmitting}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <p className="text-[13px] font-medium text-foreground">
                    Uploaded documents
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Index local PDF, DOCX, and TXT files
                  </p>
                </div>
              </label>
            </div>
            {sourceError && (
              <p className="text-xs text-status-failed" role="alert">
                {sourceError}
              </p>
            )}
          </div>

          {useDocs && (
            <div className="space-y-2">
              <Label>Reference documents</Label>
              <FileUploadArea
                onFilesChange={(nextFiles) => {
                  setFiles(nextFiles);
                  setServerRejected([]);
                }}
                serverRejected={serverRejected}
                disabled={isSubmitting}
              />
            </div>
          )}

          {/* Verification Depth */}
          <div className="space-y-2">
            <Label>Verification depth</Label>
            <div
              role="radiogroup"
              aria-label="Verification depth"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <button
                type="button"
                role="radio"
                aria-checked={verificationDepth === 'basic'}
                onClick={() => setVerificationDepth('basic')}
                disabled={isSubmitting}
                className={cn(
                  'flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  verificationDepth === 'basic'
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <span className="text-[13px] font-medium text-foreground">
                  Basic verification
                </span>
                <span className="text-xs text-muted-foreground">
                  Verifies key findings and high-impact claims
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={verificationDepth === 'thorough'}
                onClick={() => setVerificationDepth('thorough')}
                disabled={isSubmitting}
                className={cn(
                  'flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  verificationDepth === 'thorough'
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-card hover:border-border-strong',
                )}
              >
                <span className="text-[13px] font-medium text-foreground">
                  Thorough audit
                </span>
                <span className="text-xs text-muted-foreground">
                  Full atomic claim extraction with critic cross-examination
                </span>
              </button>
            </div>
          </div>

          {/* Output Language */}
          <div className="space-y-1.5">
            <Label htmlFor="run_language" className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Output language</span>
            </Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger id="run_language">
                <SelectValue placeholder="Select output language" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code} className="text-xs">
                    <span className="font-medium">{lang.name}</span>{' '}
                    <span className="text-muted-foreground">({lang.native})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {language !== 'en' && selectedLangObj && (
              <p className="text-xs text-primary">
                Synthesis report will be written in{' '}
                <span className="font-medium">
                  {selectedLangObj.name} ({selectedLangObj.native})
                </span>
                .
              </p>
            )}
          </div>

          {/* Sticky Primary Submit on Mobile */}
          <div className="sticky bottom-0 z-10 -mx-6 px-6 py-3 bg-background/95 backdrop-blur-md border-t border-border sm:static sm:mx-0 sm:px-0 sm:py-0 sm:bg-transparent sm:backdrop-blur-none sm:border-t-0 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Starting run…</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Start run</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
