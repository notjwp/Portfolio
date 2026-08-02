import { GLYPH_H, textToDots } from '../dotfont';

/** Cursor influence radius, and how much a dot may grow at the centre of it. */
const INFLUENCE = 150;
const MAX_SCALE = 2.1;

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

function mount(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grid = textToDots(canvas.dataset.dotmatrixText ?? '');
  const cols = grid[0]?.length ?? 0;
  if (cols === 0) return;

  let cell = 0;
  let width = 0;
  let height = 0;
  const pointer = { x: -9999, y: -9999, active: false };

  function draw(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    // Dots are squares, not pills: the site's mono is a bitmap face with
    // square pixels, and the wordmark has to speak the same pixel language.
    ctx.fillStyle = getComputedStyle(canvas).color;

    const base = cell * 0.62;

    for (let r = 0; r < GLYPH_H; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r][c]) continue;

        const cx = (c + 0.5) * cell;
        const cy = (r + 0.5) * cell;

        let size = base;
        if (pointer.active) {
          const d = Math.hypot(cx - pointer.x, cy - pointer.y);
          if (d < INFLUENCE) {
            // Smooth falloff — a linear ramp reads as a hard-edged circle.
            const t = 1 - d / INFLUENCE;
            size = base * (1 + (MAX_SCALE - 1) * t * t);
          }
        }

        ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
      }
    }
  }

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;

    cell = rect.width / cols;
    width = rect.width;
    height = cell * GLYPH_H;

    // Cap DPR at 2: a 3x phone would otherwise pay 9x the fill rate for a
    // difference nobody can see.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.height = `${height}px`;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    draw();
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  // Static under reduced motion or on touch: one frame, no listeners, no loop.
  if (prefersReduced || !finePointer) return;

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  };

  canvas.addEventListener(
    'pointermove',
    (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      schedule();
    },
    { passive: true },
  );

  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
    schedule();
  });
}

for (const canvas of document.querySelectorAll<HTMLCanvasElement>('[data-dotmatrix]')) {
  mount(canvas);
}
