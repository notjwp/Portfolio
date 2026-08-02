// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // PLACEHOLDER: replace before deploying, or canonical and OG URLs will be wrong.
  site: 'https://notjxvn.com',

  // The floating toolbar overlays the composition and lands in every design
  // screenshot. Astro still reports build and runtime errors without it.
  devToolbar: { enabled: false },
});
