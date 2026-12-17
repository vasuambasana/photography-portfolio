# Photography Portfolio: working notes

Static photography portfolio for Vasu Ambasana. Astro 4 SSG, Tailwind, one React
island (the lightbox), deployed to Cloudflare Pages at https://vasuambasana.com.

## Branches

`main` is the deployed branch. **Never merge `dev` into `main` directly**. Changes
get validated on `dev` first, and promotion to `main` is the owner's call.

## This is a personal project, not a business

Nothing on this site sells anything, and no copy should imply otherwise. There are no
prints, no licensing, no commissions, no bookings, no client work, no rate card, and the
language should never suggest a service waiting to be purchased.

Avoid: "inquire", "inquiry", "licensing", "prints", "commission", "client", "booking",
"rates", "hire", "studio", "fine art" (a print-market label), "portfolio" in the
looking-for-work sense, and third-person agency voice ("the work spans…", "based in a
studio…").

Prefer first person and plain warmth: "Say Hello" rather than "Inquire", "I'd like to hear
about it" rather than "Interested in prints, licensing, or collaborating?".

The original spec (`prompts/initial_prompt.md`) describes assignment inquiries, print
catalogues and client galleries. **That direction was abandoned.** Don't reintroduce it
from that document.

## Content safety (non-negotiable)

Never invent awards, clients, testimonials, credentials, exhibitions, publications, prices,
or locations. Camera settings come from EXIF or nowhere. A guessed aperture is a lie about
a real photograph. If a fact is needed and unknown, write `[PLACEHOLDER: ...]` and flag it.

Alt text is editorial copy, never a filename and never the category with an article in
front. Never crop or distort a photograph: native aspect ratio always.

Fuller rules in [`src/CLAUDE.md`](src/CLAUDE.md), which loads automatically when you
work anywhere under `src/`.

## Before committing

```bash
npm run validate   # content checks (orphan images, bad refs, alt text, pin collisions)
npm run test       # vitest, pure logic in src/utils (fast, <1s)
npm run check      # astro check / TypeScript
npm run build      # the real test. Image processing is where things break
npm run test:e2e   # Playwright in e2e/, against dist/, so build first
```

Browser tests import `test` from `e2e/fixtures.ts`, never from `@playwright/test`: it blocks
other sites, so a run never counts as visits in Analytics or Clarity. First time on a
machine: `npx playwright install chromium`.

CI runs all five on PRs to `main`/`dev`. The build takes a few minutes because Astro
generates ~1,400 responsive image variants from 127 source photos.

No new dependency without justifying it. Beyond Astro and its integrations, the runtime
ones are `sharp`, `tailwindcss`, and `react`/`react-dom` for the lightbox island. The
Partytown integration runs Google Analytics and Clarity off the main thread.

## Content model

Two collections, both markdown, defined in `src/content/config.ts`.

**`photos`**: one file per photograph in `src/content/photos/<slug>.md`. The filename
is the slug and therefore the URL (`/photo/<slug>`).

- `image` is an Astro asset reference, relative to the markdown file:
  `../../assets/photos/<category>/<file>.jpg`. Images live in **`src/assets/photos/`**,
  not `public/`. That's what lets Astro emit WebP + `srcset` + intrinsic dimensions.
- `order` is an **optional pin**, not a sort key. Photos with `order` sort first
  (ascending); everything else is newest-first by `date`. Don't add `order` to a photo
  unless you specifically want it pinned to the top. A value on every photo is what
  made the old global sort meaningless.

**`journal`**: long-form entries in `src/content/journal/<slug>.md`.

- `coverImage` and `relatedPhotos` are `reference('photos')`, so they hold **photo slugs**,
  not paths. A typo fails the build instead of silently rendering nothing.
- Reading time is computed from the body at build time. There is no `readingTime` field.
- Cover alt text comes from the referenced photo, there is no `coverAlt` field.

## Conventions worth knowing

- **No Astro router.** There is no `<ClientRouter>` / `<ViewTransitions>`, so
  `astro:page-load` never fires and every navigation is a full page load. Inline `<script>`
  tags in `.astro` files are deferred modules, so the DOM is ready when they run. Just
  write top-level code. Don't add `astro:page-load` listeners.
- **Page transitions are native CSS**, not the router: `@view-transition` in
  `global.css`, with `src/components/common/MotionHead.astro` naming the photo that travels
  between pages (`#vt-photo` on photo and journal pages). Browsers without support just load
  the page. All motion is listed in the design-system skill.
- **Gallery filter state lives in `?filter=`** and nothing else. All four consumers
  (gallery grid, photo prev/next, filmstrip, lightbox) go through `src/utils/filter.ts`.
  If you're about to read `searchParams.get('filter')` by hand, import the helper instead.
  Divergent defaults here caused three separate bug-fix commits.
- **Photo sorting goes through `sortPhotos()`** in `src/utils/photos.ts`. Don't re-sort inline.
- `src/pages/photo/[slug].astro` builds its filmstrip/lightbox payload **once** in
  `getStaticPaths`, shared across all 127 pages. Keep it that way. Moving `getImage()`
  calls inside the per-page map multiplies build time by 127.
- **Never read `image.width` / `.height` / `.src` off an imported photo in a page.** In
  Astro 4 any property read marks the original as used, and the build then ships the
  full-size JPEG to `dist/_astro/`, unlinked but public. That was 128MB of every deploy.
  Use `aspectRatio()` from `src/utils/image.ts`, or pass the image to `getImage()` /
  `<Image>`. After a build, `ls dist/_astro/*.jpg` should list nothing.

## Labs

Experiments go behind the Labs switch, not straight onto the site. Visitors opt in at
`/labs` (or `?labs=on`, which is stored and then dropped from the address); the choice
lives in their browser. Labs is **on by default** in `astro dev` and in Cloudflare preview
builds of any branch but `main` (the build reads `WORKERS_CI_BRANCH` from Workers Builds,
which is what `wrangler.jsonc` and the workers.dev previews use, or `CF_PAGES_BRANCH` from
Pages), and off on the live site. `LABS_DEFAULT=on|off` overrides both. So `dev` is where
Labs work is seen, and promoting to `main` ships it switched off until a visitor asks.

Markup uses `labs-only` / `stable-only`; scripts check `labsOn()` from `scripts/labs.ts`.
The design-system skill lists every experiment and how one graduates. Still in Labs: colour
match, the two games on `/play`, and the 404 page's torch. Anything the site remembers about
a visit, Labs or not, stays in the visitor's browser (see the privacy page), never sent.

Build-time measurements (palettes, colour rhymes, exposure values) come from
`src/data/archive.ts`, computed once per build. Call `getArchive()`, don't re-read images.

A Labs feature must not add weight to the stable pages. Anything bulky it needs goes in a
build-time JSON endpoint fetched only when the feature is used, the way the gallery's "Your
eye" uses `/data/gallery.json`.

## Ingest pipeline

`npm run add-photo` reads originals from `PHOTO_SOURCE_DIR` (see `.env.example`),
deduplicates, extracts EXIF, calls Gemini for title/alt/description, writes the web
JPEG into `src/assets/photos/<category>/` and the markdown into `src/content/photos/`.

| Command | What it does |
| --- | --- |
| `npm run add-photo [path]` | Ingest new photos (defaults to `PHOTO_SOURCE_DIR`). `--location "<place>"` for the batch |
| `npm run backfill-ai` | Regenerate placeholder alt text / descriptions (`--dry-run`, `--limit N`) |
| `npm run locate list` | Shoots by capture date, with location status |
| `npm run locate set "<place>" --dates <d>` | Assign a location to a whole shoot |
| `npm run locate gps` | Backfill location from EXIF GPS (none of the current originals have any) |
| `npm run exif audit` / `exif fix` | Report / backfill missing camera metadata |
| `npm run slugs check` / `slugs fix` | Report / repair slugs that drifted from titles |
| `npm run optimize` | Shrink oversized source JPEGs |
| `npm run validate` | Content integrity checks |

Ingest needs `GEMINI_API_KEY` in `.env`. Without it, `add-photo` writes placeholder copy
rather than failing, which is how 92 of 127 photos once ended up with `alt: "A <category>
photograph"` (all rewritten since). `npm run validate` reports the current count.

`slugs fix` rewrites live URLs. Run `check` first.

## Design

Tokens are CSS custom properties in `src/styles/global.css`, surfaced as Tailwind tokens.
**Never hardcode a hex or a raw Tailwind colour**: `bg-zinc-50` doesn't theme,
`bg-surface-main` does.

**Light is the default theme**, `.dark` is the variant. `prompts/initial_prompt.md` says
dark-first; that document is historical and out of date. Don't "fix" it.

Load the `design-system` skill before any UI work.

## Tooling in this repo

| Path | What it does |
| --- | --- |
| `.claude/skills/design-system/` | Tokens, type scale, layout and motion rules |
| `.claude/commands/` | `/add-photo`, `/new-journal`, `/revamp`, `/audit` |
| `.claude/agents/voice-check.md` | Read-only copy audit for AI tells and invented facts |
| `.claude/hooks/no-fat-images.sh` | Blocks committing photos over 800KB |
| `.claude/hooks/typecheck-changed.sh` | Validates content on edit; type-checks code (throttled) |
| `.mcp.json` | Playwright MCP, for screenshotting real pages |

## Gotchas

- Machine-specific paths belong in `.env`, never in a script.
- `scripts/archive/` holds one-off asset generators (logo, favicon). Not part of any workflow.
- The contact form is `mailto:`-only. There is no backend.
- `prompts/initial_prompt.md` and `User/Guide.md` are historical records of how the project
  was built. They describe things that no longer exist. Don't treat them as specifications.
