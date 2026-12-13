'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Activity,
  ChevronsUpDown,
  Compass,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import { useAuth } from '@/lib/hooks/useAuth';
import { startAresTour } from '@/components/tutorial/AresGuidedTour';

const SIDEBAR_COLLAPSED_KEY = 'ares_sidebar_collapsed_v1';

interface NavItemProps {
  href: string;
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  exact?: boolean;
  collapsed?: boolean;
  tourTarget?: string;
  onClick?: () => void;
}

function NavItem({
  href,
  icon: Icon,
  label,
  shortcut,
  exact = false,
  collapsed = false,
  tourTarget,
  onClick,
}: NavItemProps) {
  const pathname = usePathname();

  let active = false;
  if (exact) {
    active = pathname === href;
  } else if (href === '/projects') {
    active =
      (pathname === '/projects' || pathname.startsWith('/projects/')) &&
      pathname !== '/projects/new';
  } else {
    active = pathname === href;
  }

  const linkEl = (
    <Link
      href={href}
      onClick={onClick}
      data-tour-target={tourTarget}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex items-center rounded-full text-[13px] font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        collapsed ? 'h-9 w-9 justify-center mx-auto' : 'h-9 justify-between px-3',
        active
          ? 'bg-primary-soft text-primary'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {active && !collapsed && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-primary"
        />
      )}
      <span className={cn('flex items-center min-w-0', !collapsed && 'gap-2.5')}>
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            active ? 'text-primary' : 'text-muted-foreground',
          )}
        />
        {!collapsed && <span className="truncate">{label}</span>}
      </span>
      {!collapsed && shortcut && (
        <span className="text-[11px] text-subtle-foreground shrink-0 pl-2">
          {shortcut}
        </span>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
        <TooltipContent side="right">
          <span>{label}</span>
          {shortcut && <span className="ml-2 text-muted-foreground">{shortcut}</span>}
        </TooltipContent>
      </Tooltip>
    );
  }

  return linkEl;
}

export interface SidebarProps {
  onNavigate?: () => void;
  onClose?: () => void;
  inDrawer?: boolean;
  className?: string;
}

export function Sidebar({
  onNavigate,
  onClose,
  inDrawer = false,
  className,
}: SidebarProps = {}) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (inDrawer) return;
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (saved === 'true') {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage failures
    }
  }, [inDrawer]);

  // Global keyboard shortcuts Cmd/Ctrl + 1..6
  useEffect(() => {
    if (inDrawer) return;
    const routes: Record<string, string> = {
      '1': '/',
      '2': '/projects',
      '3': '/tokens',
      '4': '/evaluations',
      '5': '/guardrails',
      '6': '/settings',
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const route = routes[event.key];
      if (route) {
        event.preventDefault();
        router.push(route);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inDrawer, router]);

  const isCollapsed = !inDrawer && collapsed;

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        className={cn(
          'flex h-full flex-col shrink-0 select-none bg-background border-r border-border text-foreground transition-[width] duration-200 ease-out',
          isCollapsed ? 'w-16' : 'w-[248px]',
          className,
        )}
      >
        {/* Top Wordmark + Collapse / Mobile Close */}
        <div
          className={cn(
            'flex h-14 items-center shrink-0 border-b border-border',
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4',
          )}
        >
          <Link
            href="/"
            onClick={() => {
              onNavigate?.();
              onClose?.();
            }}
            className={cn(
              'flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              isCollapsed && 'justify-center',
            )}
            title="ARES Mission Control"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card p-1 overflow-hidden">
              <img
                src="/ares-logo.png"
                alt="ARES"
                className="h-full w-full object-contain"
              />
            </div>
            {!isCollapsed && (
              <span className="text-[15px] font-semibold tracking-tight text-foreground">
                ARES
              </span>
            )}
          </Link>

          {inDrawer && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>
          ) : !inDrawer && !isCollapsed ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Collapse restore row when icon-rail mode */}
        {isCollapsed && (
          <div className="flex justify-center pt-2.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label="Expand sidebar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Prominent Pill Primary Action */}
        <div className={cn('px-3 pt-3 pb-2 shrink-0', isCollapsed && 'px-2')}>
          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="primary"
                  size="icon"
                  asChild
                  className="mx-auto flex h-9 w-9"
                >
                  <Link
                    href="/projects/new"
                    data-tour-target="new-mission"
                    aria-label="New mission"
                    onClick={onNavigate}
                  >
                    <Plus className="h-4 w-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">New mission</TooltipContent>
            </Tooltip>
          ) : (
            <Button variant="primary" size="md" asChild className="w-full">
              <Link
                href="/projects/new"
                data-tour-target="new-mission"
                onClick={onNavigate}
              >
                <Plus className="h-4 w-4" />
                <span>New mission</span>
              </Link>
            </Button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Main navigation"
          className={cn(
            'flex-1 overflow-y-auto py-3 space-y-5',
            isCollapsed ? 'px-2' : 'px-3',
          )}
        >
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 pb-1 text-[11px] font-medium text-subtle-foreground">
                Workspace
              </p>
            )}
            <NavItem
              href="/"
              icon={LayoutDashboard}
              label="Mission Control"
              shortcut="⌘1"
              exact
              collapsed={isCollapsed}
              tourTarget="nav-dashboard"
              onClick={onNavigate}
            />
            <NavItem
              href="/projects"
              icon={FolderOpen}
              label="Missions"
              shortcut="⌘2"
              collapsed={isCollapsed}
              tourTarget="nav-projects"
              onClick={onNavigate}
            />
          </div>

          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 pb-1 text-[11px] font-medium text-subtle-foreground">
                Observe
              </p>
            )}
            <NavItem
              href="/tokens"
              icon={Zap}
              label="Token usage"
              shortcut="⌘3"
              exact
              collapsed={isCollapsed}
              tourTarget="nav-tokens"
              onClick={onNavigate}
            />
            <NavItem
              href="/evaluations"
              icon={Activity}
              label="Evaluations"
              shortcut="⌘4"
              exact
              collapsed={isCollapsed}
              tourTarget="nav-evaluations"
              onClick={onNavigate}
            />
            <NavItem
              href="/guardrails"
              icon={ShieldCheck}
              label="Guardrails"
              shortcut="⌘5"
              exact
              collapsed={isCollapsed}
              tourTarget="nav-guardrails"
              onClick={onNavigate}
            />
          </div>
        </nav>

        {/* Footer: Settings, Product Tour, User Menu */}
        <div
          className={cn(
            'border-t border-border py-3 space-y-1 shrink-0',
            isCollapsed ? 'px-2' : 'px-3',
          )}
        >
          <NavItem
            href="/settings"
            icon={Settings}
            label="Settings"
            shortcut="⌘6"
            exact
            collapsed={isCollapsed}
            tourTarget="nav-settings"
            onClick={onNavigate}
          />

          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate?.();
                    startAresTour();
                  }}
                  aria-label="Product tour"
                  className="mx-auto flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Compass className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Product tour</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                startAresTour();
              }}
              className="flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>Product tour</span>
            </button>
          )}

          {user && (
            <div className="pt-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="User menu"
                    className={cn(
                      'flex w-full items-center rounded-xl border border-transparent p-1.5 text-left transition-colors duration-150 hover:border-border hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isCollapsed ? 'justify-center' : 'justify-between gap-2',
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-sunken text-xs font-medium text-primary">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                      {!isCollapsed && (
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-foreground">
                            {user.username}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground capitalize">
                            {user.role}
                          </span>
                        </span>
                      )}
                    </span>
                    {!isCollapsed && (
                      <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side="top"
                  align={isCollapsed ? 'center' : 'start'}
                  className="w-52 p-1.5"
                >
                  <DropdownMenuLabel className="px-2 py-1.5 font-normal">
                    <p className="truncate text-xs font-medium text-foreground">
                      {user.username}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground capitalize">
                      {user.role}
                    </p>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuLabel className="px-2 py-1 text-[11px] font-medium text-subtle-foreground">
                    Theme
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={mounted ? theme ?? 'dark' : 'dark'}
                    onValueChange={(value) => setTheme(value)}
                  >
                    <DropdownMenuRadioItem value="dark" className="cursor-pointer gap-2 text-xs">
                      <Moon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Dark</span>
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="light" className="cursor-pointer gap-2 text-xs">
                      <Sun className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Paper Light</span>
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system" className="cursor-pointer gap-2 text-xs">
                      <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>System</span>
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onSelect={() => {
                      onNavigate?.();
                      void logout();
                    }}
                    className="cursor-pointer gap-2 text-xs text-status-failed focus:text-status-failed"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
