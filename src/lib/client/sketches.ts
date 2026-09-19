import type { SketchId } from '../../data/projects';
import { createEmbeddingField } from '../sketches/embedding-field';
import { createGateTrace } from '../sketches/gate-trace';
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
  'gate-trace': createGateTrace,
};

for (const canvas of document.querySelectorAll<HTMLCanvasElement>('[data-sketch]')) {
  const id = canvas.dataset.sketch as SketchId | undefined;
  const factory = id ? registry[id] : undefined;
  // Unknown id: skip quietly. A missing sketch should leave a blank frame, not
  // take down every other script on the page.
  if (factory) mountSketch(canvas, factory);
}

export {};
