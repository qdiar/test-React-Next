import { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  id: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className = "", ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2">
        <label
          htmlFor={id}
          className="text-[13px] font-medium uppercase tracking-wider text-gray-500"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`rounded-xl border bg-surface-input px-4 py-3.5 text-[15px] text-white shadow-input placeholder:text-gray-600 transition-all duration-200
            ${
              error
                ? "border-accent-red/40 focus:border-accent-red/60 focus:shadow-[0_0_0_3px_rgba(248,113,113,0.1)]"
                : "border-surface-border hover:border-surface-border-hover focus:border-brand/50 focus:shadow-[0_0_0_3px_rgba(123,90,255,0.1)]"
            }
            outline-none
            disabled:cursor-not-allowed disabled:opacity-40
            ${className}`}
          {...props}
        />
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="animate-fade-in text-xs font-medium text-accent-red"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
