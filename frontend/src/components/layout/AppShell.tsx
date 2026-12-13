'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { Sidebar } from './Sidebar';
import { SystemStatusPopover } from './SystemStatusPopover';
import { ThemeToggle } from './ThemeToggle';
import { AresGuidedTour } from '@/components/tutorial/AresGuidedTour';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (mobileMenuOpen) {
      document.documentElement.dataset.wxoDrawerOpen = 'true';
    } else {
      delete document.documentElement.dataset.wxoDrawerOpen;
    }
    return () => {
      delete document.documentElement.dataset.wxoDrawerOpen;
    };
  }, [mobileMenuOpen]);

  if (isLoginPage) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        {children}
      </main>
    );
  }

  return (
    <div className="flex h-screen flex-col md:flex-row overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Top Bar */}
      <header className="md:hidden flex h-14 items-center justify-between gap-2 px-4 bg-background/90 border-b border-border backdrop-blur-md shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-lg shrink-0"
          >
            <Menu className="h-4 w-4" />
          </Button>

          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card p-1 overflow-hidden">
              <img src="/ares-logo.png" alt="ARES" className="h-full w-full object-contain" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-foreground truncate">
              ARES
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <SystemStatusPopover compact />
          <ThemeToggle />
          <Button variant="primary" size="icon" asChild className="h-8 w-8">
            <Link
              href="/projects/new"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="New mission"
              title="New mission"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          padded={false}
          hideClose
          className="w-[272px] max-w-[85vw] sm:w-[272px] sm:max-w-[272px] bg-background md:hidden"
        >
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SheetDescription className="sr-only">
            Primary ARES workspace navigation
          </SheetDescription>
          <Sidebar
            inDrawer
            onNavigate={() => setMobileMenuOpen(false)}
            onClose={() => setMobileMenuOpen(false)}
            className="w-full border-r-0"
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Column */}
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-background">
        {children}
      </main>

      {/* Guided Product Tour */}
      <AresGuidedTour />
    </div>
  );
}
