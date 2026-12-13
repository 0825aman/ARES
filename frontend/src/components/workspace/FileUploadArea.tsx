'use client';

import { useCallback, useRef, useState } from 'react';
import { AlertCircle, File, FileText, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

interface PendingFile {
  file: File;
  id: string;
  error?: string;
}

interface FileUploadAreaProps {
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
  serverRejected?: Array<{ filename: string; reason: string }>;
}

const ALLOWED_EXTS = ['.pdf', '.docx', '.txt'];
const MAX_SIZE_MB = 20;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTypeIcon({ name }: { name: string }) {
  const ext = name.toLowerCase().split('.').pop();
  if (ext === 'pdf') {
    return <FileText className="h-4 w-4 text-status-failed shrink-0" />;
  }
  return <File className="h-4 w-4 text-primary shrink-0" />;
}

export function FileUploadArea({
  onFilesChange,
  disabled = false,
  serverRejected = [],
}: FileUploadAreaProps) {
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | undefined => {
    const ext = '.' + file.name.toLowerCase().split('.').pop();
    if (!ALLOWED_EXTS.includes(ext)) {
      return `Unsupported file type '${ext}'. Accepted: PDF, DOCX, TXT.`;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return `Exceeds ${MAX_SIZE_MB} MB size limit.`;
    }
    return undefined;
  };

  const addFiles = useCallback(
    (newFiles: FileList | File[]) => {
      const fileArray = Array.from(newFiles);
      setPendingFiles((prev) => {
        const updated = [...prev];
        for (const file of fileArray) {
          const error = validateFile(file);
          const isDup = updated.some(
            (p) => p.file.name === file.name && p.file.size === file.size,
          );
          if (!isDup) {
            updated.push({
              file,
              id: `${file.name}-${file.size}-${Date.now()}`,
              error,
            });
          }
        }
        const validFiles = updated.filter((p) => !p.error).map((p) => p.file);
        onFilesChange(validFiles);
        return updated;
      });
    },
    [onFilesChange],
  );

  const removeFile = (id: string) => {
    setPendingFiles((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      onFilesChange(updated.filter((p) => !p.error).map((p) => p.file));
      return updated;
    });
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Drop PDF, DOCX or TXT (max 20 MB)"
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled) addFiles(e.dataTransfer.files);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          'rounded-xl border border-dashed p-6 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isDragging
            ? 'border-primary bg-primary-soft'
            : 'border-border-strong bg-surface-sunken/50 hover:border-primary/60',
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        )}
      >
        <Upload className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-foreground">
          Drop PDF, DOCX or TXT (max {MAX_SIZE_MB} MB)
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          or <span className="text-primary font-medium">browse files</span>
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          className="hidden"
          disabled={disabled}
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {pendingFiles.length > 0 && (
        <div className="space-y-2">
          {pendingFiles.map((pf) => (
            <div
              key={pf.id}
              className={cn(
                'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm',
                pf.error
                  ? 'border-status-failed/35 bg-status-failed-soft'
                  : 'border-border bg-card',
              )}
            >
              <FileTypeIcon name={pf.file.name} />
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'truncate text-[13px] font-medium',
                    pf.error ? 'text-status-failed' : 'text-foreground',
                  )}
                >
                  {pf.file.name}
                </p>
                {pf.error ? (
                  <p className="text-xs text-status-failed">{pf.error}</p>
                ) : (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {formatBytes(pf.file.size)}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove ${pf.file.name}`}
                className="h-7 w-7 shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(pf.id);
                }}
                disabled={disabled}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {serverRejected.length > 0 && (
        <div className="space-y-1.5" role="alert">
          {serverRejected.map((rej, idx) => (
            <div
              key={`${rej.filename}-${idx}`}
              className="flex items-start gap-2 rounded-lg border border-status-failed/35 bg-status-failed-soft px-3 py-2 text-xs text-status-failed"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-medium">{rej.filename}: </span>
                <span>{rej.reason}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
