// Every picture of every poster, by folder and name. `small` is the lighter copy for phones, where there is one.
const all = import.meta.glob('../*/textures/**/*.{avif,png,bin}', { query: '?url', import: 'default', eager: true });
const at = (path) => all[`../${path}`];
export const file = (page, name, small) => {
  const less = small && at(`${page}/textures/small/${name}`), url = less || at(`${page}/textures/${name}`) || at(`shared/textures/${name}`);
  if (!url) throw new Error(`no picture ${page}/${name}`);
  return { url, less: !!less };
};
