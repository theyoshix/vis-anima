/**
 * Small helpers for updating arrays without mutating them. Every edit in the
 * Studio produces a new model that shares untouched data with the old one,
 * which is what makes undo cheap.
 *
 * @module
 */

/**
 * Returns a copy of a list with one item replaced.
 *
 * @param list - The list.
 * @param index - Index to replace.
 * @param value - The new item.
 * @returns A new list; the original when `index` is out of range.
 */
export function replaceAt<T>(list: readonly T[], index: number, value: T): T[] {
  if (index < 0 || index >= list.length) return list.slice();
  const out = list.slice();
  out[index] = value;
  return out;
}

/**
 * Returns a copy of a list with one item removed.
 *
 * @param list - The list.
 * @param index - Index to remove.
 * @returns A new list.
 */
export function removeAt<T>(list: readonly T[], index: number): T[] {
  return list.filter((_, i) => i !== index);
}

/**
 * Returns a copy of a list with an item inserted.
 *
 * @param list - The list.
 * @param index - Where the new item goes; clamped to the list.
 * @param value - The new item.
 * @returns A new list.
 */
export function insertAt<T>(list: readonly T[], index: number, value: T): T[] {
  const i = Math.max(0, Math.min(list.length, index));
  return [...list.slice(0, i), value, ...list.slice(i)];
}

/**
 * Returns a copy of a list with one item changed by a function.
 *
 * @param list - The list.
 * @param index - Index to change.
 * @param update - Returns the new item from the old one.
 * @returns A new list; the original items when `index` is out of range.
 */
export function updateAt<T>(list: readonly T[], index: number, update: (item: T) => T): T[] {
  const item = list[index];
  return item === undefined ? list.slice() : replaceAt(list, index, update(item));
}

/**
 * Moves an item to another index.
 *
 * @param list - The list.
 * @param from - Current index.
 * @param to - New index.
 * @returns A new list.
 */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const item = list[from];
  if (item === undefined) return list.slice();
  return insertAt(removeAt(list, from), to, item);
}
