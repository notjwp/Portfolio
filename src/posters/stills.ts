import type { Page } from './pages';

const files = import.meta.glob<string>('./*/textures/{wide,tall,old/wide,old/tall}.{avif,webp}', {
  query: '?url',
  import: 'default',
  eager: true,
});

/** The still pictures of a poster. `old` is for browsers that do not know AVIF. */
export const stills = ({ id, own }: Page) => {
  const get = (name: string) => files[`./${id}/textures/${name}`];
  return {
    wide: get('wide.avif'),
    oldWide: get('old/wide.webp'),
    tall: own ? get('tall.avif') : undefined,
    oldTall: own ? get('old/tall.webp') : undefined,
  };
};

const pc = (v: number) => `${+(v * 100).toFixed(3)}%`;

/**
 * The part of the styling that depends on the numbers of a poster. Its still
 * is 2880 x 1200 units, 480 more than the poster on each side. On a phone
 * without motion the half with the figure is shown, and its sheet has the text.
 */
export const css = (page: Page) => {
  const { id, paper, accent, centre, split, leftFirst } = page;
  const { wide, oldWide } = stills(page);
  const W = 2880;
  const O = 480;
  const rest = 1920 - split;
  const [w, x] = leftFirst ? [split, O] : [rest, O + split];
  const half = `
  .still #${id}::before{aspect-ratio:${w}/1200;background-size:${pc(W / w)} 100%;background-position:${pc(x / (W - w))} 0}`;
  return `
[data-at=${id}]{--accent:${accent}}
.leaf.${id}{--own:${accent}}
.flat#${id}{--accent:${accent};background:${paper}}
[data-at=${id}] .side[data-for=${id}]{display:block}
@media (max-aspect-ratio:85/100){
  #${id} img{width:auto;height:100lvh;transform:translate(-${pc((O + 19.2 * centre) / W)},-50%)}
  .still #${id}::before{background-image:url(${oldWide});background-image:image-set(url(${wide}) type("image/avif"),url(${oldWide}) type("image/webp"))}${page.own ? '' : half}
}`;
};
