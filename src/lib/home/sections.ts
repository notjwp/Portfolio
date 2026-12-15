import { gsap, reduced, ScrollTrigger } from '../site/scroll';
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

  // Hidden layers wait a full viewport below, so even short ones (the
  // caption, the mock) are out of sight until their stage arrives.
  const below = () => window.innerHeight;
  stages.forEach((st, i) => {
    gsap.set(layers(st), { y: i === 0 ? () => window.innerHeight * 0.35 : below });
    gsap.set(word(st), { opacity: i === 0 ? 1 : 0, yPercent: 25 });
  });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec,
      start: 'top top',
      end: () => `+=${window.innerHeight * (stages.length + 0.6)}`,
      pin,
      scrub: 0.7,
      anticipatePin: 1,
      invalidateOnRefresh: true,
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
    tl.to(layers(st), { y: 0, stagger: 0.08, duration: 0.7, ease: 'power2.out' }, at)
      .to(word(st), { opacity: 1, yPercent: 0, duration: 0.6 }, at + 0.1)
      .to(stages[k].querySelector('.st__mock'), { scale: 0.9, duration: 0.7 }, at)
      // Captions differ in width, so the old one would peek out from under
      // the new one.
      .to(stages[k].querySelector('.st__cap'), { autoAlpha: 0, duration: 0.2 }, at);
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

  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      import('./objects3d')
        .then((m) => {
          objects = m.mountObjects(canvas, sec);
          objects.setProgress(progress);
        })
        .catch(() => canvas.remove()); // no WebGL: the receipt stands alone
    },
    { rootMargin: '60% 0px' },
  ).observe(sec);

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
        end: () => `+=${window.innerHeight * 2.4}`,
        pin,
        scrub: 0.6,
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

/* ─── Work strip: giant phrase and tiles slide at different speeds ───────── */

export function initWorkStrip(): void {
  const sec = document.querySelector<HTMLElement>('[data-work]');
  if (!sec || reduced) return;
  const pin = sec.querySelector<HTMLElement>('[data-work-pin]')!;
  const big = sec.querySelector<HTMLElement>('[data-work-big]')!;
  const row = sec.querySelector<HTMLElement>('[data-work-row]')!;

  const pad = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 24;
  const bigShift = () => -(big.scrollWidth - window.innerWidth * 0.92);
  const rowShift = () => -(row.scrollWidth - window.innerWidth + pad());

  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => `+=${Math.max(-bigShift(), -rowShift()) * 1.1}`,
        pin,
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    })
    .to(big, { x: bigShift }, 0)
    .to(row, { x: rowShift }, 0);
}
