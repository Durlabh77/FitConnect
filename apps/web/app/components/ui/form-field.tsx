import { useId, type ComponentProps } from 'react';
import { Input } from './input';

export function FormField({
  id,
  label,
  description,
  error,
  ...props
}: ComponentProps<'input'> & { label: string; description?: string; error?: string }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = [
    props['aria-describedby'],
    description ? `${inputId}-hint` : '',
    error ? `${inputId}-error` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="form-field">
      <label htmlFor={inputId}>
        {label}
        {props.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <Input
        {...props}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
      />
      {description ? (
        <p className="form-hint" id={`${inputId}-hint`}>
          {description}
        </p>
      ) : null}
      {error ? (
        <p className="form-error" id={`${inputId}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
