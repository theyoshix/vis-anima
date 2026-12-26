/**
 * Pictures of the character in a pose, for choosing moves and expressions by
 * how they look. They are made one at a time and kept until the rig changes.
 *
 * @module
 */
import {
  centredBox,
  createDefaultParameterValues,
  createPoseEvaluator,
  findHeadMeshes,
  framingRegion,
  pad,
  poseBounds,
  type Framing,
  type Model,
  type Region,
} from '@vis-anima/core';
import { decodeImage, snapshot, type SnapshotOptions } from '@vis-anima/player';
import { useEffect, useMemo, useState } from 'react';
import { movesOf, poseOfMove, type MovePose } from './editing/moves.js';
import { partsOf } from './editing/parts.js';
import { isPlaying } from './rehearsal.js';
import { currentModel, studioStore, useStudio } from './store.js';

/** Width and height of a picture, in pixels. */
export const POSE_PICTURE = [192, 176] as const;
/** How many heads-and-shoulders high the picture of a move of the arms or body is. */
const UPPER_HEIGHT = 1.45;
/** Room above the head in that picture for raised hands, in the same measure. */
const UPPER_ROOM = 0.35;

/** The pictures of one rig. */
interface Kept {
  /** The model they were made from. */
  model: Model;
  /** The opened document they belong to. */
  revision: number;
  /** Image URLs by picture key. */
  urls: Map<string, string>;
}

let kept: Kept | null = null;

/**
 * Whether two versions of a model look the same in every pose. Physics is
 * left out: a picture shows everything at rest.
 *
 * @param a - A model.
 * @param b - Another version of it.
 * @returns True when pictures of one do for the other.
 */
export function sameLooks(a: Model, b: Model): boolean {
  return (
    a.meshes === b.meshes &&
    a.deformers === b.deformers &&
    a.parts === b.parts &&
    a.parameters === b.parameters &&
    a.motions === b.motions &&
    a.expressions === b.expressions &&
    a.canvas === b.canvas
  );
}

/** Room around the eyes and mouth in a picture of an expression, as a share of their size. */
const FACE_ROOM = 0.45;

/** Works out what each kind of picture shows of a model. */
interface Framings {
  /** For an expression. */
  face: Framing | Region;
  /**
   * For a move.
   *
   * @param pose - The pose and how much of it to show.
   * @returns The region.
   */
  move(pose: MovePose): Framing | Region;
}

/**
 * Works out what pictures of a model show.
 *
 * @param model - The model.
 * @returns The region for an expression, and for each move.
 */
function framings(model: Model): Framings {
  const evaluator = createPoseEvaluator(model);
  const defaults = createDefaultParameterValues(model);
  const pose = evaluator.evaluate((id) => defaults.get(id) ?? 0);
  const bust = framingRegion('portrait', pose, findHeadMeshes(model, evaluator));
  const height = bust.height * UPPER_HEIGHT;
  const width = (height * POSE_PICTURE[0]) / POSE_PICTURE[1];
  // The features rather than the head, which long hair makes much bigger than the face.
  const parts = partsOf(model);
  const features = parts.filter((p) => /^(eyes|brows|mouth)$/.test(p.id)).flatMap((p) => p.ids);
  // Eyes and a mouth painted on the face are somewhere on it.
  const shown = features.length ? features : (parts.find((p) => p.id === 'face')?.ids ?? []);
  const box = shown.length ? poseBounds(pose, (id) => shown.includes(id)) : null;
  const faceHeight = box
    ? Math.max(box.height, (box.width * POSE_PICTURE[1]) / POSE_PICTURE[0]) * (1 + 2 * FACE_ROOM)
    : 0;
  const upper: Region = {
    x: bust.x + bust.width / 2 - width / 2,
    y: bust.y - bust.height * UPPER_ROOM,
    width,
    height,
  };
  const scenery = new Set(parts.filter((p) => p.scenery).flatMap((p) => p.ids));
  return {
    face: box
      ? centredBox(
          box.x + box.width / 2,
          box.y + box.height / 2,
          (faceHeight * POSE_PICTURE[0]) / POSE_PICTURE[1],
          faceHeight,
        )
      : 'face',
    /**
     * See {@link Framings.move}.
     *
     * @param pose - The pose and how much of it to show.
     * @returns The region.
     */
    move: ({ parameters, framing }) => {
      if (framing !== 'upper') return framing;
      // As close as the pose allows: a bust ends sooner than a whole figure.
      const posed = evaluator.evaluate((id) => parameters[id] ?? defaults.get(id) ?? 0);
      const art = poseBounds(posed, (id) => !scenery.has(id)) ?? upper;
      const x = Math.max(art.x, upper.x);
      const y = Math.max(art.y, upper.y);
      return pad(
        {
          x,
          y,
          width: Math.min(art.x + art.width, upper.x + upper.width) - x,
          height: Math.min(art.y + art.height, upper.y + upper.height) - y,
        },
        0.03,
      );
    },
  };
}

/** How often to look whether playback has ended, in milliseconds. */
const WAIT_MS = 150;

/**
 * Waits, letting everything else run.
 *
 * @param ms - How long.
 * @returns Resolves afterwards.
 */
function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The key of the picture without an expression. */
export const NEUTRAL_PICTURE = 'face:';

/**
 * The pictures to make for a model.
 *
 * @param model - The model.
 * @yields Each picture's key and what it shows.
 */
function* picturesFor(model: Model): Generator<[string, SnapshotOptions]> {
  const regions = framings(model);
  for (const move of movesOf(model)) {
    const pose = poseOfMove(model, move);
    yield [`move:${move.name}`, { parameters: pose.parameters, framing: regions.move(pose) }];
  }
  if (!model.expressions?.length) return;
  yield [NEUTRAL_PICTURE, { framing: regions.face }];
  for (const { name } of model.expressions)
    yield [`face:${name}`, { expression: name, framing: regions.face }];
}

/** Frees the pictures that are kept. */
function forget(): void {
  for (const url of kept?.urls.values() ?? []) URL.revokeObjectURL(url);
  kept = null;
}

/**
 * Pictures of every move (`move:<name>`) and expression (`face:<name>`) of
 * the open model.
 *
 * @returns Image URLs by key; they appear as they are made.
 */
export function usePosePictures(): ReadonlyMap<string, string> {
  const model = useStudio(currentModel);
  const revision = useStudio((s) => s.doc?.revision ?? 0);
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(new Map());
  const [looks, setLooks] = useState(model);
  // Only a change to how the character looks is worth new pictures.
  if (model !== looks && !(model && looks && sameLooks(model, looks))) setLooks(model);
  useEffect(() => {
    const { doc } = studioStore.getState();
    if (!looks || !doc) {
      setPictures(new Map());
      return;
    }
    if (!kept || kept.revision !== revision || !sameLooks(kept.model, looks)) {
      forget();
      kept = { model: looks, revision, urls: new Map() };
    }
    const mine = kept;
    let cancelled = false;
    setPictures(new Map(mine.urls));
    /** Makes the pictures that are missing, one after another. */
    const make = async () => {
      const images = await Promise.all(doc.textures.map(decodeImage));
      for (const [key, options] of picturesFor(looks)) {
        if (cancelled) return;
        if (mine.urls.has(key)) continue;
        // A move being played matters more than the next picture.
        while (isPlaying() && !cancelled) await pause(WAIT_MS);
        if (cancelled) return;
        const blob = await snapshot(looks, images, {
          width: POSE_PICTURE[0],
          height: POSE_PICTURE[1],
          ...options,
        });
        // The rig changed meanwhile.
        if (kept !== mine) return;
        if (!mine.urls.has(key)) mine.urls.set(key, URL.createObjectURL(blob));
        if (!cancelled) setPictures(new Map(mine.urls));
        // Let the character move between pictures.
        await pause(0);
      }
    };
    // The moves still have names without pictures.
    make().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [looks, revision]);
  return pictures;
}

/**
 * The moves of the open model.
 *
 * @returns The moves; empty when nothing is open.
 */
export function useMoves() {
  const model = useStudio(currentModel);
  return useMemo(() => (model ? movesOf(model) : []), [model]);
}
