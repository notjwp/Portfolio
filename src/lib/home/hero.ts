import type MatterJS from 'matter-js';
import { copy } from '../../data/copy';
import { entered } from '../site/enter';
import { finePointer, gsap, reduced } from '../site/scroll';

type Matter = typeof MatterJS;

interface Piece {
  el: HTMLElement;
  body: MatterJS.Body;
  x0: number;
  y0: number;
}

export function initHero(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;

  const lines = [...hero.querySelectorAll<HTMLElement>('.hero__line')];
  const chars = [...hero.querySelectorAll<HTMLElement>('.ch')];
  const sticker = hero.querySelector<HTMLButtonElement>('[data-hero-sticker]')!;
  const inner = sticker.querySelector<HTMLElement>('[data-sticker-inner]')!;
  const label = sticker.querySelector<HTMLElement>('[data-sticker-label]')!;

  const setActive = (i: number) =>
    lines.forEach((l, j) => l.classList.toggle('is-on', j === i));

  /* ─── Entrance ─── */

  if (!reduced) {
    gsap.set(chars, { yPercent: 60, opacity: 0 });
    gsap.set(sticker, { scale: 0 });
    entered.then(() => {
      gsap.to(chars, {
        yPercent: 0,
        opacity: 1,
        duration: 1.1,
        ease: 'expo.out',
        stagger: { each: 0.006 },
      });
      gsap.to(sticker, { scale: 1, duration: 1, delay: 0.5, ease: 'back.out(1.6)' });
    });
  }

  /* ─── Sticker position ─── */

  const rest = () => {
    const hb = hero.getBoundingClientRect();
    if (!finePointer) {
      // Touch: nothing to follow, so the sticker waits under the text
      // instead of covering it.
      const all = hero.querySelector('[data-hero-lines]')!.getBoundingClientRect();
      const r = sticker.offsetWidth / 2;
      return {
        x: hb.width / 2,
        y: Math.min(hb.height - r - 24, all.bottom - hb.top + r + 32),
      };
    }
    const lb = lines[copy.hero.active].getBoundingClientRect();
    return {
      x: Math.min(hb.width - 90, lb.left - hb.left + lb.width * 0.52),
      y: lb.top - hb.top + lb.height * 0.55,
    };
  };

  const pos = rest();
  gsap.set(sticker, { x: pos.x, y: pos.y });
  const qx = gsap.quickTo(sticker, 'x', { duration: 0.7, ease: 'power3' });
  const qy = gsap.quickTo(sticker, 'y', { duration: 0.7, ease: 'power3' });
  const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.5, ease: 'power2' });
  const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.5, ease: 'power2' });

  const moveTo = (x: number, y: number) => {
    pos.x = x;
    pos.y = y;
    qx(x);
    qy(y);
  };

  let fallen = false;

  if (finePointer) {
    let lastX = 0;
    let lastY = 0;
    hero.addEventListener('pointermove', (e) => {
      const hb = hero.getBoundingClientRect();
      const x = e.clientX - hb.left;
      const y = e.clientY - hb.top;
      moveTo(x, y);
      const clamp = (v: number) => Math.max(-28, Math.min(28, v));
      ry(clamp((e.clientX - lastX) * 1.4));
      rx(clamp(-(e.clientY - lastY) * 1.4));
      lastX = e.clientX;
      lastY = e.clientY;

      if (!fallen) {
        const idx = lines.findIndex((l) => {
          const r = l.getBoundingClientRect();
          return e.clientY >= r.top && e.clientY <= r.bottom;
        });
        if (idx >= 0) setActive(idx);
      }
    });
    hero.addEventListener('pointerleave', () => {
      const r = rest();
      moveTo(r.x, r.y);
      rx(0);
      ry(0);
      if (!fallen) setActive(copy.hero.active);
    });
    // The sticker trails the pointer, so a quick click can land beside it.
    hero.addEventListener('click', (e) => {
      if (!(e.target as HTMLElement).closest('[data-hero-sticker]')) toggle();
    });
  } else if (!reduced) {
    let i = copy.hero.active;
    window.setInterval(() => {
      if (fallen) return;
      i = (i + 1) % lines.length;
      setActive(i);
    }, 2600);
  }

  window.addEventListener('resize', () => {
    if (!hero.matches(':hover')) {
      const r = rest();
      moveTo(r.x, r.y);
    }
  });

  /* ─── Physics ─── */

  let M: Matter | null = null;
  let engine: MatterJS.Engine | null = null;
  let collider: MatterJS.Body | null = null;
  let pieces: Piece[] = [];
  let raf = 0;
  let visible = true;

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && engine && !raf) raf = requestAnimationFrame(step);
  }).observe(hero);

  const step = () => {
    raf = 0;
    if (!engine || !M) return;
    if (collider) {
      // Velocity first, so letters struck by the moving sticker get a push.
      M.Body.setVelocity(collider, { x: pos.x - collider.position.x, y: pos.y - collider.position.y });
      M.Body.setPosition(collider, { x: pos.x, y: pos.y });
    }
    M.Engine.update(engine, 1000 / 60);
    for (const p of pieces) {
      gsap.set(p.el, {
        x: p.body.position.x - p.x0,
        y: p.body.position.y - p.y0,
        rotation: (p.body.angle * 180) / Math.PI,
      });
    }
    if (visible) raf = requestAnimationFrame(step);
  };

  const fall = async () => {
    M ??= (await import('matter-js')).default;
    const { Bodies, Body, Composite, Engine } = M;
    engine = Engine.create();
    engine.gravity.y = 1.15;

    const hb = hero.getBoundingClientRect();
    const W = hb.width;
    const H = hb.height;
    const T = 400;
    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true }),
      Bodies.rectangle(-T / 2, H / 2, T, H * 6, { isStatic: true }),
      Bodies.rectangle(W + T / 2, H / 2, T, H * 6, { isStatic: true }),
    ]);

    pieces = chars.map((el) => {
      const r = el.getBoundingClientRect();
      const x0 = r.left - hb.left + r.width / 2;
      const y0 = r.top - hb.top + r.height / 2;
      const body = Bodies.rectangle(x0, y0, r.width * 0.9, r.height * 0.74, {
        restitution: 0.3,
        friction: 0.35,
        frictionAir: 0.01,
        chamfer: { radius: Math.min(6, r.width * 0.2) },
      });
      Body.setVelocity(body, { x: (Math.random() - 0.5) * 5, y: -2 - Math.random() * 5 });
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.18);
      return { el, body, x0, y0 };
    });
    Composite.add(
      engine.world,
      pieces.map((p) => p.body),
    );

    const sr = sticker.getBoundingClientRect();
    collider = Bodies.circle(pos.x, pos.y, sr.width / 2, { isStatic: true });
    Composite.add(engine.world, collider);

    if (!raf) raf = requestAnimationFrame(step);
  };

  const reset = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (engine && M) {
      M.Composite.clear(engine.world, false);
      M.Engine.clear(engine);
    }
    engine = null;
    collider = null;
    pieces = [];
    gsap.to(chars, {
      x: 0,
      y: 0,
      rotation: 0,
      duration: 1.1,
      ease: 'expo.inOut',
      stagger: { each: 0.008, from: 'random' },
    });
  };

  const toggle = () => {
    fallen = !fallen;
    hero.classList.toggle('is-fallen', fallen);
    sticker.setAttribute('aria-pressed', String(fallen));
    sticker.setAttribute('aria-label', fallen ? 'Put the letters back' : 'Drop the letters');
    label.textContent = fallen ? copy.hero.sticker.fallen : copy.hero.sticker.idle;
    if (reduced) return;
    gsap.fromTo(inner, { scale: 0.86 }, { scale: 1, duration: 0.6, ease: 'back.out(2)' });
    if (fallen) fall();
    else reset();
  };

  sticker.addEventListener('click', (e) => {
    e.stopPropagation();
    toggle();
  });
}
