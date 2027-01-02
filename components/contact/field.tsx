import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { choiceStyle } from './styles';

export const errorId = (name: string) => `${name}-error`;

/** What links a control to its error. The form moves focus to the first `data-invalid`. */
export function errorProps(name: string, error?: string) {
  return error
    ? { 'data-invalid': true, 'aria-invalid': true, 'aria-describedby': errorId(name) }
    : {};
}

/** Not an alert: focus moves to the field, and the error is read with it. */
export function FieldError({ name, error }: { name: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={errorId(name)} className="mt-2 font-medium text-red-800">
      {error}
    </p>
  );
}

/** The star is for the eyes only. Controls say it with `required`. */
export function LabelText({
  children,
  required,
  optional,
}: {
  children: ReactNode;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <>
      {children}
      {required ? <span aria-hidden> *</span> : null}
      {optional ? <span className="text-muted-foreground"> (optional)</span> : null}
    </>
  );
}

/** A label above one control, with its error below. */
export function Field({
  name,
  label,
  error,
  required,
  optional,
  children,
}: {
  /** Also the id of the control. */
  name: string;
  label: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-foreground">
        <LabelText required={required} optional={optional}>
          {label}
        </LabelText>
      </label>
      {children}
      <FieldError name={name} error={error} />
    </div>
  );
}

/** A radio button or checkbox with its label, tall enough for a thumb. */
export function Choice({
  children,
  className,
  ...input
}: ComponentProps<'input'> & { type: 'radio' | 'checkbox' }) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-center gap-3', className)}>
      <input {...input} className={choiceStyle} />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  );
}
