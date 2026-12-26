/**
 * Small form controls that commit their value on Enter or when focus leaves,
 * so typing a number makes one undo step instead of one per keystroke.
 *
 * @module
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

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
  /** What it is for, for assistive technology, when no label is shown. */
  name?: string;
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
  name,
}: SelectFieldProps<T>) {
  const select = (
    <select aria-label={name} value={value} onChange={(e) => onChange(e.target.value as T)}>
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

/** Props for {@link CheckField}. */
export interface CheckFieldProps {
  /** Label shown after the box. */
  label: string;
  /** Whether it is ticked. */
  checked: boolean;
  /**
   * Called with the new state.
   *
   * @param checked - Whether it is ticked.
   */
  onChange(checked: boolean): void;
  /** Tooltip. */
  title?: string;
}

/**
 * A checkbox.
 *
 * @param props - Label, state and callback.
 * @returns The field.
 */
export function CheckField({ label, checked, onChange, title }: CheckFieldProps) {
  return (
    <label className="field field--inline" title={title}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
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

/** Which folds are open, so that one stays open from one selection to the next. */
const openFolds = new Map<string, boolean>();

/** Props for {@link Fold}. */
export interface FoldProps {
  /** Heading text; also what remembers whether it is open. */
  title: string;
  /** Shown beside the heading, such as how many things are inside. */
  note?: string;
  /** Keeps it open for as long as this is set. */
  forced?: boolean;
  /** Content. */
  children: ReactNode;
}

/**
 * A section that folds away behind its heading.
 *
 * @param props - Title, note and content.
 * @returns The section.
 */
export function Fold({ title, note, forced = false, children }: FoldProps) {
  const [open, setOpen] = useState(openFolds.get(title) ?? false);
  return (
    <section className="fold">
      <h3>
        <button
          aria-expanded={open || forced}
          onClick={() => {
            openFolds.set(title, !open);
            setOpen(!open);
          }}
          disabled={forced}
        >
          {title}
          {note && <span className="fold__note">{note}</span>}
        </button>
      </h3>
      {(open || forced) && <div className="fold__content">{children}</div>}
    </section>
  );
}

/** One row of a {@link PickList}. */
export interface PickItem {
  /** Tells rows apart. */
  key: string | number;
  /** Name. */
  name: string;
  /** Shown after the name. */
  note?: string;
}

/** Props for {@link PickList}. */
export interface PickListProps {
  /** What is listed, for assistive technology. */
  label: string;
  /** The rows. */
  items: readonly PickItem[];
  /** Index of the chosen row. */
  selected: number;
  /**
   * Called when a row is chosen.
   *
   * @param index - Its index.
   */
  onSelect(index: number): void;
}

/**
 * A list to choose one thing from.
 *
 * @param props - The rows and which is chosen.
 * @returns The list.
 */
export function PickList({ label, items, selected, onSelect }: PickListProps) {
  const list = useRef<HTMLUListElement>(null);
  // One just added is at the end, which may be out of sight.
  useEffect(() => {
    list.current?.children[selected]?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return (
    <ul className="pick-list" aria-label={label} ref={list}>
      {items.map((item, i) => (
        <li key={item.key}>
          <button className="row" aria-pressed={i === selected} onClick={() => onSelect(i)}>
            <span className="row__name">{item.name}</span>
            {item.note && <span className="row__note">{item.note}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Props for {@link Entry}. */
export interface EntryProps {
  /** What it is, such as a name or a drop-down list to choose it from. */
  head: ReactNode;
  /** What removing it is called. */
  removeLabel: string;
  /** Removes it; left out when it cannot be removed. */
  onRemove?: (() => void) | undefined;
  /** Its fields. */
  children: ReactNode;
}

/**
 * One of several alike things with fields of its own, such as an input of a
 * physics chain. The fields wrap to the width there is.
 *
 * @param props - Heading, fields and how to remove it.
 * @returns The entry.
 */
export function Entry({ head, removeLabel, onRemove, children }: EntryProps) {
  return (
    <li className="entry">
      <div className="entry__head">
        <div className="entry__name">{head}</div>
        {onRemove && (
          <button className="cross" title={removeLabel} aria-label={removeLabel} onClick={onRemove}>
            ×
          </button>
        )}
      </div>
      <div className="entry__fields">{children}</div>
    </li>
  );
}
