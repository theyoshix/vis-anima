/**
 * Part switching: groups of parts of which one is shown at a time (such as
 * alternative arm poses or outfits), cross-faded when the choice changes.
 * Times are in seconds.
 *
 * @module
 */
import type { PartGroup, PartSwitching } from './behaviour.js';
import type { Id } from './model.js';

/** Current choice in one group. */
export interface GroupState {
  /** The group. */
  group: PartGroup;
  /** Index of the entry being shown. */
  shown: number;
  /** Index of the entry fading out, or -1. */
  previous: number;
  /** When the last switch happened, in seconds. */
  switchedAt: number;
}

/** Where a part sits in the groups. */
export interface GroupMember {
  /** Its group. */
  state: GroupState;
  /** Index of the entry it belongs to. */
  entry: number;
}

/** Tracks which part of each group is visible and gives part opacities. */
export class PartSwitcher {
  readonly #fadeTime: number;
  readonly #states: GroupState[];
  readonly #groupOf = new Map<Id, GroupMember>();

  /**
   * Creates the switcher with the first entry of each group shown.
   *
   * @param switching - The model's part switching setup.
   */
  constructor(switching: PartSwitching) {
    this.#fadeTime = switching.fadeTime;
    this.#states = switching.groups.map((group) => ({
      group,
      shown: 0,
      previous: -1,
      switchedAt: -Infinity,
    }));
    for (const state of this.#states) {
      state.group.entries.forEach((e, entry) => {
        this.#groupOf.set(e.part, { state, entry });
        for (const linked of e.linked)
          if (!this.#groupOf.has(linked)) this.#groupOf.set(linked, { state, entry });
      });
    }
  }

  /**
   * Shows a part, hiding the others in its group.
   *
   * @param part - A part that is an entry (or linked to one) in some group.
   * @param time - The current time in seconds.
   * @returns False when the part is in no group.
   */
  show(part: Id, time: number): boolean {
    const found = this.#groupOf.get(part);
    if (!found) return false;
    const { state, entry } = found;
    if (state.shown !== entry) {
      state.previous = state.shown;
      state.shown = entry;
      state.switchedAt = time;
    }
    return true;
  }

  /**
   * Gets the opacity multiplier for a part.
   *
   * @param part - Part id.
   * @param time - The current time in seconds.
   * @returns From 0 to 1; 1 for parts in no group.
   */
  opacityOf(part: Id, time: number): number {
    const found = this.#groupOf.get(part);
    if (!found) return 1;
    const { state, entry } = found;
    const k = this.#fadeTime > 0 ? Math.min(1, (time - state.switchedAt) / this.#fadeTime) : 1;
    if (entry === state.shown) return k;
    if (entry === state.previous) return 1 - k;
    return 0;
  }

  /**
   * Lists the parts currently shown, one per group.
   *
   * @returns Part ids.
   */
  shownParts(): Id[] {
    return this.#states.flatMap((s) => {
      const part = s.group.entries[s.shown]?.part;
      return part === undefined ? [] : [part];
    });
  }
}
