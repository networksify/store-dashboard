import type { ReactNode } from "react";
import { cn } from "@/libs/cn";

export interface SectionCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Header slot for buttons, filters, or badges aligned to the inline end. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
}

/**
 * Shared dashboard surface: soft red border, rounded corners, crisp white
 * card (dark surface in dark mode), and an optional header row.
 */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  headerClassName,
  contentClassName,
}: SectionCardProps) {
  const hasHeader = Boolean(title || subtitle || action);

  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(31,41,55,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.25)]",
        className,
      )}
    >
      {hasHeader ? (
        <header
          className={cn(
            "flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-color)] px-5 py-4",
            headerClassName,
          )}
        >
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-bold text-[var(--text-default-color)]">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="mt-0.5 text-sm text-[var(--text-muted-color)]">
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          ) : null}
        </header>
      ) : null}

      <div className={cn("p-5", contentClassName)}>{children}</div>
    </section>
  );
}
