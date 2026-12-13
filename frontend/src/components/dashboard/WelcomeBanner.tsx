'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function WelcomeBanner() {
  const router = useRouter();
  const [question, setQuestion] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed) {
      router.push(`/projects/new?question=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/projects/new');
    }
  }

  return (
    <section className="mx-auto max-w-[760px] py-4 sm:py-6 text-center space-y-5">
      <div className="space-y-2">
        <h2 className="font-serif text-[32px] leading-[40px] sm:text-[36px] sm:leading-[44px] font-medium tracking-[-0.02em] text-foreground">
          What do you want to investigate?
        </h2>
        <p className="text-[14.5px] leading-[22px] text-muted-foreground">
          Ask a research question to launch a multi-agent investigation with traceable citations.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto flex max-w-[680px] items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-5 transition-colors duration-150 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/40"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything — e.g. Clinical outcomes of GLP-1 agonists on cardiovascular risk…"
          aria-label="Research question"
          className="flex-1 min-w-0 bg-transparent py-2 text-[14.5px] leading-[22px] text-foreground placeholder:text-subtle-foreground focus:outline-none"
        />
        <Button type="submit" variant="primary" size="md" className="shrink-0">
          <span>Investigate</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </section>
  );
}
