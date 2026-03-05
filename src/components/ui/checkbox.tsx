import { forwardRef } from "react";

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  id: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error, id, className = "", ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2">
        <label
          htmlFor={id}
          className="group flex cursor-pointer select-none items-start gap-3 rounded-lg py-1 text-sm leading-relaxed text-gray-400 transition-colors hover:text-gray-300"
        >
          <input
            ref={ref}
            type="checkbox"
            id={id}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`custom-checkbox mt-0.75 ${className}`}
            {...props}
          />
          <span>{label}</span>
        </label>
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

Checkbox.displayName = "Checkbox";
