import type { SketchId } from '../../data/projects';
import { createDitherField, createDitherGround } from '../sketches/dither';
import { createEmbeddingField } from '../sketches/embedding-field';
import { createRippleMatrix } from '../sketches/ripple-matrix';
import { createScanLattice } from '../sketches/scan-lattice';
import { mountSketch, type SketchFactory } from './canvas';

/**
 * Sketch id → factory. Each factory closes over its own state, which is why
 * this registry needs no generics.
 */
const registry: Record<SketchId, SketchFactory> = {
  'embedding-field': createEmbeddingField,
  'scan-lattice': createScanLattice,
  'ripple-matrix': createRippleMatrix,
  'dither-field': createDitherField,
  'dither-ground': createDitherGround,
};

for (const canvas of document.querySelectorAll<HTMLCanvasElement>('[data-sketch]')) {
  const id = canvas.dataset.sketch as SketchId | undefined;
  const factory = id ? registry[id] : undefined;
  // Unknown id: skip quietly. A missing sketch should leave a blank frame, not
  // take down every other script on the page.
  if (factory) mountSketch(canvas, factory);
}

export {};
