# Portfolio of Jeevan W Prakash

One page of six posters that turn into each other as you scroll: About, the four projects and Contact. Plus a 404 poster and the resume. Astro builds the page, three.js draws the posters. It is a static site, there is no server.

## Commands

| Command | What it does |
| :-- | :-- |
| `npx astro dev --background` | Starts the site at `localhost:4321` (`astro dev stop`, `astro dev logs`) |
| `npm run build` | Builds into `dist/` |
| `npm run typecheck` / `npm test` | Checks types, and that no picture or project is missing |
| `npm run a11y` | Accessibility audit of the running site |
| `npm run shot -- resume 1440` | Screenshots of the running site into `.shots/` |
| `npm run og` | Photographs the first page to `public/og.jpg`, the picture shown with a link |

## Where things are

```
src/data/          facts and words: name, links, projects, form texts
src/pages/         index (the posters), 404, resume, sitemap
src/layouts/       the page around the posters
src/components/    Dial.astro, the menu: a coin at the bottom edge that opens a ring
src/posters/
  pages.ts         the posters in order: names, colours, length of the scroll
  posters.css      the page's styling; stills.ts writes the part that depends on pages.ts
  lib/stage.js     the engine: scroll, loading, handing over from poster to poster
  <poster>/        main.js (what it draws), shaders.js, story.js (what happens when), textures/
public/            icons, og.jpg, resume.pdf
```

**Changing words.** The words printed on the posters are part of the pictures and are not in this repo as text. The text for search engines and screen readers, the form and the links come from `src/data/`.

**Phones.** They only get the wide posters. While a phone is held upright the page lies on its side (class `turned`: `layouts/Posters.astro`, `posters/posters.css`, `resize` in `posters/lib/stage.js`), after a short "Turn your phone" the very first time (`components/Turn.astro`). The coins of the menu wait on the right edge there, and the contact form gets up for the keyboard.

**Music.** The coin with the lyre at the lower right (`components/Music.astro`) plays `public/music.mp3` in a loop. It is on by itself: at once where the browser allows it, otherwise with the first click, tap or key. Turned off, it stays off until the page is opened again. The file is not in the repo, because the song is somebody else's, and without it the coin is not there. Its title and artist are in `data/copy.ts`.

**Tall windows** (tablets, narrow windows, and phones without motion or 3D). A tall window shows only the figure of a poster, and its text comes up over it as a sheet of paper (`components/Leaf.astro`, words in `posters/leaf/text.ts`). `PHONE` in each `story.js` says how long each part takes to scroll.

**Pictures.** Each poster has full pictures in `textures/`, lighter ones for phones in `textures/small/` and stills for old browsers in `textures/old/`. They are made in a separate workshop folder, not here: `python -I tools/web.py <workshop> <this repo>/src/posters [poster …]`.

**No motion.** With reduced motion, without WebGL or without JavaScript, the page is a stack of still posters with working links and form.

**Contact form.** It opens Gmail with the message filled in. With a Web3Forms key in `src/data/site.ts` (`contactFormKey`) it sends by itself.

**Old addresses** such as `/work/noesis` lead to the right poster (`redirects` in `astro.config.mjs`).
