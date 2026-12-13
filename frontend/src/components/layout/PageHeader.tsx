import { SystemStatusPopover } from './SystemStatusPopover';
import { ThemeToggle } from './ThemeToggle';

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: React.ReactNode;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  children,
}: PageHeaderProps) {
  return (
    <header className="page-header min-h-[56px] bg-background/85 backdrop-blur-md">
      <div className="min-w-0 flex-1 space-y-0.5">
        {breadcrumb && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {breadcrumb}
          </div>
        )}
        <h1 className="text-[19px] leading-[26px] font-medium tracking-tight text-foreground truncate">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] leading-[18px] text-muted-foreground line-clamp-1">
            {description}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 min-w-0 sm:justify-end">
        {children}
        <SystemStatusPopover className="hidden md:inline-flex" />
        <ThemeToggle className="hidden md:inline-flex" />
      </div>
    </header>
  );
}
