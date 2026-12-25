/**
 * Small form controls that commit their value on Enter or when focus leaves,
 * so typing a number makes one undo step instead of one per keystroke.
 *
 * @module
 */
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';

/** Props for {@link NumberField}. */
export interface NumberFieldProps {
  /** Current value. */
  value: number;
  /**
   * Called with the new value once committed.
   *
   * @param value - The parsed number.
   */
  onCommit(value: number): void;
  /** Label shown before the input. */
  label?: string;
  /** Input step. */
  step?: number;
  /** Lowest value accepted. */
  min?: number;
  /** Highest value accepted. */
  max?: number;
  /** Tooltip. */
  title?: string;
}

/**
 * Formats a number compactly.
 *
 * @param value - The number.
 * @returns At most four decimal places, without trailing zeros.
 */
export function formatNumber(value: number): string {
  return String(Math.round(value * 10000) / 10000);
}

/**
 * Commits on Enter, reverts on Escape.
 *
 * @param event - The key event.
 */
function commitKeys(event: KeyboardEvent<HTMLInputElement>): void {
  if (event.key === 'Enter') event.currentTarget.blur();
  if (event.key === 'Escape') {
    event.currentTarget.dataset.cancel = '1';
    event.currentTarget.blur();
  }
}

/**
 * A number input.
 *
 * @param props - Value, callback and limits.
 * @returns The field.
 */
export function NumberField({ value, onCommit, label, step, min, max, title }: NumberFieldProps) {
  const [text, setText] = useState(formatNumber(value));
  useEffect(() => setText(formatNumber(value)), [value]);
  const input = (
    <input
      type="number"
      value={text}
      step={step ?? 'any'}
      title={title}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={commitKeys}
      onBlur={(e) => {
        const cancelled = e.currentTarget.dataset.cancel === '1';
        delete e.currentTarget.dataset.cancel;
        let n = Number(text);
        if (cancelled || text.trim() === '' || !Number.isFinite(n)) {
          setText(formatNumber(value));
          return;
        }
        if (min !== undefined) n = Math.max(min, n);
        if (max !== undefined) n = Math.min(max, n);
        setText(formatNumber(n));
        if (n !== value) onCommit(n);
      }}
    />
  );
  return label ? (
    <label className="field">
      <span>{label}</span>
      {input}
    </label>
  ) : (
    input
  );
}

/** Props for {@link TextField}. */
export interface TextFieldProps {
  /** Current value. */
  value: string;
  /**
   * Called with the new text once committed.
   *
   * @param value - The text.
   */
  onCommit(value: string): void;
  /** Label shown before the input. */
  label?: string;
}

/**
 * A text input.
 *
 * @param props - Value, callback and label.
 * @returns The field.
 */
export function TextField({ value, onCommit, label }: TextFieldProps) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const input = (
    <input
      type="text"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={commitKeys}
      onBlur={(e) => {
        const cancelled = e.currentTarget.dataset.cancel === '1';
        delete e.currentTarget.dataset.cancel;
        if (cancelled) setText(value);
        else if (text !== value) onCommit(text);
      }}
    />
  );
  return label ? (
    <label className="field">
      <span>{label}</span>
      {input}
    </label>
  ) : (
    input
  );
}

/** Props for {@link SelectField}. */
export interface SelectFieldProps<T extends string> {
  /** Current value. */
  value: T;
  /** Choices as value and label pairs. */
  options: readonly (readonly [T, string])[];
  /**
   * Called with the chosen value.
   *
   * @param value - The value.
   */
  onChange(value: T): void;
  /** Label shown before the select. */
  label?: string;
}

/**
 * A drop-down list.
 *
 * @param props - Value, options and callback.
 * @returns The field.
 */
export function SelectField<T extends string>({
  value,
  options,
  onChange,
  label,
}: SelectFieldProps<T>) {
  const select = (
    <select value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
  return label ? (
    <label className="field">
      <span>{label}</span>
      {select}
    </label>
  ) : (
    select
  );
}

/** Props for {@link Section}. */
export interface SectionProps {
  /** Heading text. */
  title: string;
  /** Content. */
  children: ReactNode;
  /** Buttons shown next to the heading. */
  actions?: ReactNode;
}

/**
 * A titled panel section.
 *
 * @param props - Title, actions and content.
 * @returns The section.
 */
export function Section({ title, children, actions }: SectionProps) {
  return (
    <section className="section">
      <header className="section__head">
        <h2>{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}
