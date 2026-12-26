import type { ButtonProps } from "@/constants/interfaces";
import { cn } from "@/libs/cn";

export const Button = ({
  title,
  onClick,
  className,
  type = "button",
  disabled = false,
  ariaLabel,
}: ButtonProps) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--button-color)] px-4 py-2.5 text-sm font-bold text-[var(--button-text-color)] shadow-[0_8px_18px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {title}
    </button>
  );
};
