'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Plus, Search, X } from 'lucide-react';
import { ProjectGrid } from './ProjectGrid';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { getProjects } from '@/lib/api/projects';
import { PROJECT_CATEGORIES } from '@/lib/constants/categories';
import type { Project, ProjectStatus } from '@/lib/types/project';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';

type StatusFilter = 'all' | ProjectStatus;
type SortOption = 'updated' | 'newest' | 'oldest' | 'title';

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'not_started', label: 'Queued' },
  { value: 'in_progress', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export function ProjectsClient() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProjects({ limit: 100 });
      setProjects(data.items);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: projects.length,
      not_started: 0,
      in_progress: 0,
      completed: 0,
      archived: 0,
    };
    for (const p of projects) {
      if (p.status in counts) {
        counts[p.status] += 1;
      }
    }
    return counts;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q) {
        const matchesTitle = p.title.toLowerCase().includes(q);
        const matchesQuestion = (p.research_question || '').toLowerCase().includes(q);
        const matchesId = p.id.toLowerCase().includes(q);
        if (!matchesTitle && !matchesQuestion && !matchesId) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      const aTime = new Date(a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.updated_at || b.created_at).getTime();
      return bTime - aTime;
    });

    return sorted;
  }, [projects, searchQuery, statusFilter, categoryFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'all' || categoryFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  if (loading && projects.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-9 w-full lg:max-w-sm rounded-full" />
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 w-80 rounded-lg" />
            <Skeleton className="h-9 w-40 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-5 space-y-4">
              <Skeleton className="h-5 w-3/4" />
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-5/6" />
              </div>
              <div className="pt-3 border-t border-border/70 flex items-center justify-between">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-4 w-20" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ApiConnectionError
        message={error.message}
        onRetry={fetchProjects}
      />
    );
  }

  if (projects.length === 0) {
    return (
      <Card className="mx-auto max-w-xl px-6 py-12 text-center space-y-5">
        <div className="space-y-2">
          <h2 className="font-serif text-[26px] leading-[34px] font-medium tracking-[-0.015em] text-foreground">
            No research missions yet
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Create your first mission to orchestrate multi-agent investigation,
            cross-source verification, and a citation-grounded report.
          </p>
        </div>

        <div className="flex justify-center">
          <Link href="/projects/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New mission
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter & search toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Pill search input */}
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search missions, questions, or IDs..."
              aria-label="Search missions"
              className="rounded-full pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Domain & Sort dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                aria-label="Filter by category"
                className="w-full sm:w-[210px]"
              >
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {PROJECT_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value as SortOption)}
            >
              <SelectTrigger aria-label="Sort missions" className="w-full sm:w-[175px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Recently updated</SelectItem>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="title">Title A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Status segmented filter + matching count */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter missions by status"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-sunken p-1"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              const count = statusCounts[tab.value];
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-card text-foreground shadow-sm border border-border/80'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'font-mono text-[11px] tabular-nums',
                      active ? 'text-foreground' : 'text-subtle-foreground'
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>
              {hasActiveFilters
                ? `Showing ${filteredProjects.length} of ${projects.length} missions`
                : `${projects.length} ${projects.length === 1 ? 'mission' : 'missions'}`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mission grid or filtered empty state */}
      {filteredProjects.length === 0 ? (
        <Card className="px-6 py-10 text-center space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-[16px] font-medium text-foreground">
              No missions match your filters
            </h3>
            <p className="text-sm text-muted-foreground">
              Try broadening your search query, status tab, or category selection.
            </p>
          </div>
          <div>
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </Card>
      ) : (
        <ProjectGrid projects={filteredProjects} />
      )}
    </div>
  );
}
