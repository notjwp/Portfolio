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
  /** gsap.quickSetter: far cheaper than gsap.set for 125 letters a frame. */
  setX: (v: number) => void;
  setY: (v: number) => void;
  setR: (v: number) => void;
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
    // .is-entering gives a line's letters their own layers until they have
    // landed. Each line lets go as its own letters land, so the one-off
    // redraw (spray filter, baked blur) is spread over six small frames
    // instead of one ~110 ms frame.
    lines.forEach((l) => l.classList.add('is-entering'));
    gsap.set(chars, { yPercent: 60, opacity: 0 });
    // The separate `scale` property, animated by the browser, runs on the
    // compositor and leaves gsap's x/y transform alone; a gsap scale tween
    // redrew the sticker (ring text, shadows) on every frame.
    // Hidden with visibility until then, never an inline `scale: 0`: gsap
    // folds that into its own transform when it places the sticker below, and
    // the sticker would stay at zero size for good.
    sticker.style.visibility = 'hidden';
    entered.then(() => {
      let before = 0;
      lines.forEach((line) => {
        const own = chars.filter((c) => line.contains(c));
        gsap.to(own, {
          yPercent: 0,
          opacity: 1,
          duration: 1.1,
          ease: 'expo.out',
          delay: before * 0.006,
          stagger: { each: 0.006 },
          onComplete: () => line.classList.remove('is-entering'),
        });
        before += own.length;
      });
      sticker.style.visibility = '';
      sticker.animate([{ scale: '0' }, { scale: '1' }], {
        duration: 1000,
        delay: 500,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // back-out, as before
        fill: 'backwards',
      });
    });
  }

  /* ─── Scroll cue: gone after the first real scroll ─── */

  const cue = hero.querySelector<HTMLElement>('[data-hero-cue]');
  if (cue) {
    const hide = () => {
      if (window.scrollY < 40) return;
      cue.classList.add('is-gone');
      window.removeEventListener('scroll', hide);
    };
    window.addEventListener('scroll', hide, { passive: true });
    hide();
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
  const qx = gsap.quickTo(sticker, 'x', { duration: 0.35, ease: 'power3' });
  const qy = gsap.quickTo(sticker, 'y', { duration: 0.35, ease: 'power3' });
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
      if (fallen || !visible) return;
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
  let last = 0;
  let visible = true;

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && engine && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  }).observe(hero);

  const step = (now: number) => {
    raf = 0;
    if (!engine || !M) return;
    if (collider) {
      // Velocity first, so letters struck by the moving sticker get a push.
      M.Body.setVelocity(collider, { x: pos.x - collider.position.x, y: pos.y - collider.position.y });
      M.Body.setPosition(collider, { x: pos.x, y: pos.y });
      // A static collider never wakes sleeping bodies on its own, so the
      // sticker wakes the letters it is about to touch.
      const reach = collider.circleRadius! + 70;
      for (const p of pieces) {
        if (!p.body.isSleeping) continue;
        const dx = p.body.position.x - pos.x;
        const dy = p.body.position.y - pos.y;
        if (dx * dx + dy * dy < reach * reach) M.Sleeping.set(p.body, false);
      }
    }
    // Real elapsed time, so letters fall at the same speed at 60, 120 or
    // 144 Hz (a fixed 1/60 s step ran 2.4x fast on a 144 Hz screen).
    const dt = Math.min(1000 / 30, Math.max(1, now - last));
    last = now;
    M.Engine.update(engine, dt);
    // Settled letters sleep: no simulation and no style writes for them.
    for (const p of pieces) {
      if (p.body.isSleeping) continue;
      p.setX(p.body.position.x - p.x0);
      p.setY(p.body.position.y - p.y0);
      p.setR((p.body.angle * 180) / Math.PI);
    }
    if (visible) raf = requestAnimationFrame(step);
  };

  const fall = async () => {
    M ??= (await import('matter-js')).default;
    // Toggled back while the engine was still downloading.
    if (!fallen) return;
    // Dropped again mid-flight: stop the return tween, or it would fight the
    // physics over the same letters.
    gsap.killTweensOf(chars, 'x,y,rotation');
    const { Bodies, Body, Composite, Engine } = M;
    engine = Engine.create({ enableSleeping: true });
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
      const cx = r.left - hb.left + r.width / 2;
      const cy = r.top - hb.top + r.height / 2;
      // Offsets are measured from the letter's home, not from wherever it is
      // now, which differs when it is dropped again on its way back.
      const x0 = cx - Number(gsap.getProperty(el, 'x'));
      const y0 = cy - Number(gsap.getProperty(el, 'y'));
      // Not the rect's size: a rotated letter's rect is bigger than it is.
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const body = Bodies.rectangle(cx, cy, w * 0.9, h * 0.74, {
        restitution: 0.3,
        friction: 0.35,
        frictionAir: 0.01,
        chamfer: { radius: Math.min(6, w * 0.2) },
      });
      Body.setAngle(body, (Number(gsap.getProperty(el, 'rotation')) * Math.PI) / 180);
      Body.setVelocity(body, { x: (Math.random() - 0.5) * 5, y: -2 - Math.random() * 5 });
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.18);
      return {
        el,
        body,
        x0,
        y0,
        setX: gsap.quickSetter(el, 'x', 'px') as (v: number) => void,
        setY: gsap.quickSetter(el, 'y', 'px') as (v: number) => void,
        setR: gsap.quickSetter(el, 'rotation', 'deg') as (v: number) => void,
      };
    });
    Composite.add(
      engine.world,
      pieces.map((p) => p.body),
    );

    // offsetWidth, not the rect: the sticker may still be scaling in.
    collider = Bodies.circle(pos.x, pos.y, sticker.offsetWidth / 2, { isStatic: true });
    Composite.add(engine.world, collider);

    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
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
      // Letters fly home lit and sharp on their own layers (.is-fallen), and
      // only dim and blur once they have landed.
      onComplete: () => {
        if (!fallen) hero.classList.remove('is-fallen');
      },
    });
  };

  const toggle = () => {
    fallen = !fallen;
    // Removed after the letters are home (see reset), not now.
    if (fallen || reduced) hero.classList.toggle('is-fallen', fallen);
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
