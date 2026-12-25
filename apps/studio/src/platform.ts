/**
 * Files and dialogs, desktop or browser. In the desktop app, files are picked
 * and saved with native dialogs and read and written in place; in a browser,
 * file inputs and downloads stand in.
 *
 * @module
 */
import { isTauri } from '@tauri-apps/api/core';
import { ask, open, save } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile } from '@tauri-apps/plugin-fs';
import { baseName, downloadBytes } from './load-model.js';

/** A file type choice in a native dialog. */
export interface FileFilter {
  /** Label, such as `Vis Anima model`. */
  name: string;
  /** Extensions without the dot. */
  extensions: string[];
}

/** Files the Import PSD command accepts. */
export const PSD_FILTERS: FileFilter[] = [{ name: 'Photoshop document', extensions: ['psd'] }];
/** The Open and Save commands' file type. */
export const ANIMA_FILTERS: FileFilter[] = [{ name: 'Vis Anima model', extensions: ['anima'] }];
/** The Save snapshot command's file type. */
export const PNG_FILTERS: FileFilter[] = [{ name: 'PNG image', extensions: ['png'] }];

/**
 * Whether the Studio runs in the desktop app.
 *
 * @returns True inside the desktop app.
 */
export function isDesktop(): boolean {
  return isTauri();
}

/** A file picked in a native dialog, read into memory. */
export interface PickedFiles {
  /** The files, as `File` objects so they work like browser picks. */
  files: File[];
  /** Their paths on disk, in the same order. */
  paths: string[];
}

/**
 * Shows a native open dialog and reads the chosen files. Desktop only.
 *
 * @param filters - File types to offer.
 * @param multiple - Allow choosing several files.
 * @returns The files, or null when the user cancelled.
 */
export async function pickFiles(
  filters: FileFilter[],
  multiple: boolean,
): Promise<PickedFiles | null> {
  const chosen = await open({ multiple, filters, directory: false });
  if (chosen === null) return null;
  const paths = Array.isArray(chosen) ? chosen : [chosen];
  if (paths.length === 0) return null;
  const files = await Promise.all(
    paths.map(async (path) => new File([await readFile(path)], baseName(path))),
  );
  return { files, paths };
}

/**
 * Saves bytes: in place when a path is known, otherwise where the user
 * chooses (desktop) or as a download (browser).
 *
 * @param bytes - File contents.
 * @param fileName - Suggested file name.
 * @param path - Save here without asking (desktop only).
 * @param filters - File types offered in the save dialog; `.anima` by default.
 * @returns The path written (desktop), `''` for a browser download, or null when the user cancelled.
 */
export async function saveBytes(
  bytes: Uint8Array,
  fileName: string,
  path?: string | null,
  filters: FileFilter[] = ANIMA_FILTERS,
): Promise<string | null> {
  if (!isDesktop()) {
    downloadBytes(bytes, fileName);
    return '';
  }
  const target = path ?? (await save({ defaultPath: fileName, filters }));
  if (!target) return null;
  await writeFile(target, bytes);
  return target;
}

/**
 * Asks a yes/no question.
 *
 * @param message - The question.
 * @returns True for yes.
 */
export async function confirmAction(message: string): Promise<boolean> {
  if (!isDesktop()) return confirm(message);
  return ask(message, { title: 'Vis Anima Studio', kind: 'warning' });
}
