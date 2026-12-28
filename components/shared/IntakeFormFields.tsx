'use client';

import { useId } from 'react';
import { PhoneField } from './PhoneField';
import type { IntakeFormField } from '@/lib/config/intakeFields';

/** A field's box. 16px on a phone: iOS zooms the page into anything smaller. */
export const fieldClass = (error?: string) =>
  `w-full border ${error ? 'border-rose-400' : 'border-slate-200'} rounded-lg px-3 py-2 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-card`;

/** Tells a screen reader the field is wrong, and which line says why. */
export const fieldState = (id: string, error?: string) =>
  (error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } as const : {});

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return <p id={`${id}-error`} className="mt-1 text-sm text-rose-600">{error}</p>;
}

/** Take somebody to the first field that needs them. */
export function focusFirstError(form: HTMLElement) {
  const field = form.querySelector('[data-invalid]');
  field?.scrollIntoView({ block: 'center' });
  field?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
}

/**
 * Renders an intake form's configurable fields (the cohort's `intakeFormSchema`).
 * Shared by the public apply form and the applicant portal's "edit my info" so
 * both render — and validate the look of — fields identically. Values are flat
 * strings keyed by field.key; multi-selects store a comma-joined string.
 */
export function IntakeFormFields({ fields, values, onChange, errors = {} }: {
  fields: IntakeFormField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  /** What is wrong with each field, by its key. */
  errors?: Record<string, string>;
}) {
  const ids = useId();
  return (
    <>
      {fields.map((field) => {
        const val = values[field.key] || '';
        const error = errors[field.key];
        const id = `${ids}-${field.key}`;
        const wrong = fieldState(id, error);
        const isGroup = field.type === 'checkboxes' || field.type === 'yes_no';
        const selected = val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [];
        const toggleCheckbox = (opt: string) => {
          const next = selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt];
          onChange(field.key, next.join(', '));
        };
        return (
          <div key={field.key} data-invalid={error ? '' : undefined}
            {...(isGroup ? { role: 'group', 'aria-labelledby': `${id}-label`, 'aria-describedby': wrong['aria-describedby'] } : {})}>
            <label id={`${id}-label`} htmlFor={isGroup ? undefined : id} className="block text-sm font-medium text-slate-700 mb-1">
              {field.label}{field.required && <span className="text-rose-500"> *</span>}
            </label>
            {field.type === 'phone' ? (
              <PhoneField id={id} value={val} onChange={(v) => onChange(field.key, v)} invalid={!!error} describedBy={wrong['aria-describedby']} />
            ) : field.type === 'textarea' ? (
              <textarea id={id} rows={3} value={val} onChange={(e) => onChange(field.key, e.target.value)} className={fieldClass(error)} {...wrong} />
            ) : field.type === 'select' ? (
              <select id={id} value={val} onChange={(e) => onChange(field.key, e.target.value)} className={fieldClass(error)} {...wrong}>
                <option value="">Select…</option>
                {(field.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            ) : field.type === 'checkboxes' ? (
              <div className="space-y-1.5">
                {(field.options || []).map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggleCheckbox(opt)} className="accent-brand-600" />
                    {opt}
                  </label>
                ))}
              </div>
            ) : field.type === 'yes_no' ? (
              <div className="flex gap-4 text-sm text-slate-700">
                {['Yes', 'No'].map((opt) => (
                  <label key={opt} className="inline-flex items-center gap-2">
                    <input type="radio" name={field.key} checked={val === opt} onChange={() => onChange(field.key, opt)} className="accent-brand-600" />
                    {opt}
                  </label>
                ))}
              </div>
            ) : (
              <input
                id={id}
                type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
                placeholder={field.type === 'url' ? 'https://…' : undefined}
                value={val} onChange={(e) => onChange(field.key, e.target.value)} className={fieldClass(error)} {...wrong} />
            )}
            <FieldError id={id} error={error} />
          </div>
        );
      })}
    </>
  );
}
