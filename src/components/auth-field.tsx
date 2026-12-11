import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: ComponentType<{ className?: string }>;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "email" | "decimal";
  maxLength?: number;
  error?: string | null;
  right?: ReactNode;
  autoFocus?: boolean;
};

export function AuthField({
  id,
  label,
  value,
  onChange,
  icon: Icon,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  error,
  right,
  autoFocus,
}: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-erro` : undefined}
          className={cn(
            "h-11 w-full rounded-lg border bg-background text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:ring-4",
            Icon ? "pl-10" : "pl-3.5",
            right ? "pr-11" : "pr-3.5",
            error
              ? "border-destructive focus:border-destructive focus:ring-destructive/15"
              : "border-input focus:border-primary focus:ring-primary/15",
          )}
        />
        {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error && (
        <p id={`${id}-erro`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
