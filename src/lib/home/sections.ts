import { gsap, reduced, ScrollTrigger } from '../site/scroll';
import { entered } from '../site/enter';
import { splitWords } from '../site/widgets';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ─── Showcase: pinned stage, one project per layer stack ────────────────── */

export function initShowcase(): void {
  const sec = document.querySelector<HTMLElement>('[data-showcase]');
  if (!sec || reduced) return;
  const pin = sec.querySelector<HTMLElement>('[data-showcase-pin]')!;
  const panel = sec.querySelector<HTMLElement>('[data-showcase-panel]')!;
  const stages = [...sec.querySelectorAll<HTMLElement>('[data-stage]')];
  const layers = (st: HTMLElement) => [...st.querySelectorAll<HTMLElement>('[data-layer]')];
  const word = (st: HTMLElement) => st.querySelector<HTMLElement>('[data-word]')!;
  const cap = (st: HTMLElement) => st.querySelector<HTMLElement>('.st__cap')!;
  const slide = (st: HTMLElement) => layers(st).filter((l) => !l.matches('.st__cap'));
  const bar = sec.querySelector<HTMLElement>('[data-showcase-bar]');

  // Hidden layers wait a full viewport below, so even short ones (the mock)
  // are out of sight until their stage arrives. Later captions don't slide:
  // they swap in place (below), so a caption and its "View case study" link
  // are on screen for the whole pin instead of vanishing between projects.
  const below = () => window.innerHeight;
  stages.forEach((st, i) => {
    gsap.set(i === 0 ? layers(st) : slide(st), { y: i === 0 ? () => window.innerHeight * 0.35 : below });
    if (i > 0) gsap.set(cap(st), { autoAlpha: 0 });
    gsap.set(word(st), { opacity: i === 0 ? 1 : 0, yPercent: 25 });
  });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec,
      start: 'top top',
      // About three quarters of a screen per project: long enough to read
      // each stage, short enough that the page isn't held hostage.
      end: () => `+=${window.innerHeight * (stages.length * 0.75 + 0.4)}`,
      pin,
      // Locked to the scroll. Lenis has already smoothed it; a numeric scrub
      // chases that by up to 0.7 s more, which reads as lag.
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => bar && gsap.set(bar, { scaleX: self.progress }),
    },
  });

  tl.fromTo(
    panel,
    { clipPath: 'inset(14% 9% 0% 9% round 32px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.7 },
  )
    .to(layers(stages[0]), { y: 0, stagger: 0.06, duration: 0.6, ease: 'power2.out' }, 0)
    .to(word(stages[0]), { yPercent: 0, duration: 0.7 }, 0);

  stages.slice(1).forEach((st, k) => {
    const at = 0.9 + k * 1.1;
    tl.to(slide(st), { y: 0, stagger: 0.08, duration: 0.7, ease: 'power2.out' }, at)
      .to(word(st), { opacity: 1, yPercent: 0, duration: 0.6 }, at + 0.1)
      .to(stages[k].querySelector('.st__mock'), { scale: 0.9, duration: 0.7 }, at)
      // A quick swap, not a crossfade: captions differ in width, so the old
      // one would peek out from under the new one.
      .to(cap(stages[k]), { autoAlpha: 0, duration: 0.08 }, at + 0.3)
      .to(cap(st), { autoAlpha: 1, duration: 0.08 }, at + 0.3);
  });
  tl.to({}, { duration: 0.5 });
}

/* ─── Plot twist: headline lights up, receipt rises, objects arrive ──────── */

export function initPlotTwist(): void {
  const sec = document.querySelector<HTMLElement>('[data-plot]');
  if (!sec) return;
  const pin = sec.querySelector<HTMLElement>('[data-plot-pin]')!;
  const head = sec.querySelector<HTMLElement>('[data-plot-head]')!;
  const receipt = sec.querySelector<HTMLElement>('[data-receipt]')!;
  const canvas = sec.querySelector<HTMLCanvasElement>('[data-plot-gl]')!;
  const words = splitWords(head);

  let objects: { setProgress(p: number): void } | null = null;
  let progress = reduced ? 1 : 0;

  // Setting up the scene stalls the GPU a few times (context, shaders, first
  // draws), so it only ever starts while the page is still: normally on the
  // hero, once the entrance has settled; or, for someone who scrolled
  // straight here, as soon as they pause. Racing past never triggers it.
  let mounting = false;
  const mount = () => {
    if (mounting) return;
    mounting = true;
    import('./objects3d')
      .then((m) => {
        objects = m.mountObjects(canvas, sec);
        objects.setProgress(progress);
      })
      .catch(() => canvas.remove()); // no WebGL: the receipt stands alone
  };

  let near = false;
  let timer = 0;
  let lastScroll = 0;
  let lastInput = 0;
  window.addEventListener('scroll', () => (lastScroll = lastInput = performance.now()), { passive: true });
  for (const type of ['pointermove', 'keydown']) {
    window.addEventListener(type, () => (lastInput = performance.now()), { passive: true });
  }
  const whenStill = () => {
    window.clearTimeout(timer);
    if (mounting) return;
    const now = performance.now();
    // Near the section only scrolling counts: waiting for the mouse to stop
    // as well could keep the objects away from someone reading the receipt.
    const still = near ? now - lastScroll > 250 : now - lastInput > 700;
    if (still) mount();
    else timer = window.setTimeout(whenStill, near ? 100 : 300);
  };
  new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      if (near) whenStill();
    },
    { rootMargin: '60% 0px' },
  ).observe(sec);
  entered.then(() => window.setTimeout(whenStill, 2200));

  if (reduced) {
    words.forEach((w) => w.classList.add('on'));
    return;
  }

  gsap.set(receipt, { y: () => window.innerHeight, rotation: 10 });

  gsap
    .timeline({
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => `+=${window.innerHeight * 1.6}`,
        pin,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const lit = Math.round(clamp01(self.progress / 0.3) * words.length);
          words.forEach((w, i) => w.classList.toggle('on', i < lit));
          progress = clamp01((self.progress - 0.28) / 0.5);
          objects?.setProgress(progress);
        },
      },
    })
    .to({}, { duration: 0.32 })
    .to(receipt, { y: 0, rotation: 0, duration: 0.45, ease: 'power2.out' })
    .to({}, { duration: 0.23 });

  // Words that arrive before the pin should already be catching light.
  ScrollTrigger.create({
    trigger: sec,
    start: 'top 80%',
    end: 'top top',
    onUpdate: (self) => {
      if (self.progress < 1) {
        const lit = Math.round(self.progress * 0.25 * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < lit));
      }
    },
  });
}
