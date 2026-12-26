// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Used for the canonical address and the link picture. Keep in sync with src/data/site.ts.
  site: 'https://notjxvn.vercel.app',

  // The floating toolbar overlays the composition and lands in every design
  // screenshot. Astro still reports build and runtime errors without it.
  devToolbar: { enabled: false },

  // The pages of the earlier site. Links to them are still out there.
  redirects: {
    '/about': '/#about',
    '/contact': '/#contact',
    '/work': '/#chatbot',
    '/work/multilingual-rag': '/#chatbot',
    '/work/the-sentinel': '/#sentinel',
    '/work/accessibility-keyboard': '/#keyboard',
    '/work/noesis': '/#noesis',
  },

  // The pictures of the posters come in these formats too (src/posters/*/textures).
  vite: { assetsInclude: ['**/*.bin'] },
});
