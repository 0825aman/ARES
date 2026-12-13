'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ChevronDown,
  Download,
  File,
  FileText,
  Hash,
  History,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getApiBaseUrl } from '@/lib/api/client';
import { listExports, triggerExport } from '@/lib/api/runs';
import type { ExportRecord } from '@/lib/types/run';

interface ExportPanelProps {
  projectId: string;
  runId: string;
  reportId?: string;
  reportVersionNumber?: number;
}

type ExportFormat = 'pdf' | 'docx' | 'markdown';

const FORMAT_CONFIG: Record<
  ExportFormat,
  {
    label: string;
    ext: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pdf: { label: 'PDF document', ext: 'pdf', icon: FileText },
  docx: { label: 'Word document (.docx)', ext: 'docx', icon: File },
  markdown: { label: 'Markdown (.md)', ext: 'md', icon: Hash },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function downloadFromRecord(url: string, filename: string) {
  const base = getApiBaseUrl();
  const rawUrl = url.startsWith('http')
    ? url
    : `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  const separator = rawUrl.includes('?') ? '&' : '?';
  const a = document.createElement('a');
  a.href = `${rawUrl}${separator}t=${Date.now()}`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function ExportPanel({
  projectId,
  runId,
  reportId,
  reportVersionNumber,
}: ExportPanelProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [generating, setGenerating] = useState<ExportFormat | null>(null);
  const [exports, setExports] = useState<ExportRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  useEffect(() => {
    setExports([]);
    setHistoryLoaded(false);
  }, [projectId, runId]);

  useEffect(() => {
    if (!menuOpen || historyLoaded) return;
    let cancelled = false;
    setLoadingHistory(true);
    listExports(projectId, runId)
      .then((data) => {
        if (!cancelled) {
          setExports(data.items);
          setHistoryLoaded(true);
        }
      })
      .catch(() => {
        // Ignore history fetch errors
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [menuOpen, historyLoaded, projectId, runId]);

  async function handleExport(format: ExportFormat) {
    setGenerating(format);
    try {
      const record = await triggerExport(projectId, runId, {
        format,
        report_id: reportId,
      });
      if (record.download_url) {
        downloadFromRecord(
          record.download_url,
          `ARES_Report_${record.id.slice(0, 8)}.${FORMAT_CONFIG[format].ext}`,
        );
      }
      setExports((prev) => [record, ...prev]);
      toast.success(`${FORMAT_CONFIG[format].label} ready.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setGenerating(null);
    }
  }

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={generating !== null}
        >
          {generating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>
            Export
            {reportVersionNumber && reportVersionNumber > 1
              ? ` v${reportVersionNumber}`
              : ''}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60 p-1.5">
        <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground">
          Download report
        </DropdownMenuLabel>

        {(['pdf', 'docx', 'markdown'] as ExportFormat[]).map((fmt) => {
          const cfg = FORMAT_CONFIG[fmt];
          const Icon = cfg.icon;
          return (
            <DropdownMenuItem
              key={fmt}
              disabled={generating !== null}
              onSelect={() => {
                void handleExport(fmt);
              }}
              className="cursor-pointer gap-2 text-xs"
            >
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{cfg.label}</span>
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="gap-2 text-xs">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Export history</span>
            {exports.length > 0 && (
              <span className="ml-auto font-mono text-[11px] text-subtle-foreground">
                {exports.length}
              </span>
            )}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-64 p-1.5">
            {loadingHistory ? (
              <div className="px-2.5 py-2 text-xs text-muted-foreground">
                Loading exports…
              </div>
            ) : exports.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-muted-foreground">
                No previous exports for this run.
              </div>
            ) : (
              exports.slice(0, 8).map((exp) => {
                const ext =
                  FORMAT_CONFIG[exp.format as ExportFormat]?.ext ?? exp.format;
                const ready = exp.status === 'ready' && Boolean(exp.download_url);
                return (
                  <DropdownMenuItem
                    key={exp.id}
                    disabled={!ready}
                    onSelect={() => {
                      if (exp.download_url) {
                        downloadFromRecord(
                          exp.download_url,
                          `ARES_Report_${exp.id.slice(0, 8)}.${ext}`,
                        );
                      }
                    }}
                    className="cursor-pointer justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono uppercase text-foreground">
                        {exp.format}
                      </span>
                      {exp.file_size_bytes != null && (
                        <span className="text-muted-foreground">
                          {formatBytes(exp.file_size_bytes)}
                        </span>
                      )}
                      <span className="text-subtle-foreground truncate">
                        {timeAgo(exp.created_at)}
                      </span>
                    </div>
                    {ready ? (
                      <Download className="h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : exp.status === 'failed' ? (
                      <span className="text-[11px] text-status-failed">Failed</span>
                    ) : null}
                  </DropdownMenuItem>
                );
              })
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
