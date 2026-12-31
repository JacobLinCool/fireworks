# Fireworks

**Shape your own firework, choreograph a show, and invite friends to fly through it in 3D.**

[Play it in your browser](https://fireworks.jacob.workers.dev)

![A show over the lake at night: ringed, heart-shaped and palm-shaped fireworks bursting above drifting lanterns](docs/cover.jpg)

- **Make.** Adjust shape, color, trails, glitter and more while the firework burns in front of you, or draw a picture and watch it open in the sky.
- **Collect.** Every firework has its own link. Open one from a friend and keep it.
- **Put on a show.** Tap the sky to launch, and each shot lands on a timeline you can edit. Or let the game arrange a show for you.
- **Light up a real skyline.** Set your show against the night view of a city, or let your rough location pick the nearest one. The location is matched in the browser and never uploaded.
- **Watch your way.** Orbit from the shore, let the camera glide on its own, or fly straight through the sparks. Slow time down or pause it.
- **Work with your AI assistant.** Export a firework as JSON. The file explains how to edit itself, so any assistant can change it and you can import the result.

## Languages

The game speaks English, 日本語, 繁體中文, 简体中文, 한국어, Español, Français and Deutsch. It follows the browser's language, and players can switch at any time from the menu at the top.

Translations live in [`src/locales`](src/locales). To add a language:

1. Copy `en.ts` to a new file and translate the text. Leave names in braces, such as `{name}`, as they are.
2. Add the language to the two tables in `index.ts`.
3. Run `pnpm check && pnpm test`. They report missing text and mismatched braces.
4. Run `pnpm font` so the heading font includes the new characters. If the font does not cover the script, use a system font for that language in `src/app.css`, as Korean does.

Corrections from native speakers are very welcome.

## Development

You need Node.js 24 or later and pnpm.

```sh
pnpm install
pnpm db:local        # create the local database
pnpm token alice     # print a local sign-in token; paste the output into the browser console
pnpm dev             # http://localhost:5173
```

`pnpm token` lets you play as several people without opening the Google sign-in window. The first run creates `.dev.vars`, so run it before `pnpm dev`.

| Command | What it does |
| --- | --- |
| `pnpm check` | Check types |
| `pnpm test` | Test the API in the Workers runtime, the file format, the city backdrops and the translations |
| `pnpm run deploy` | Check, test, build, apply database changes and deploy |
| `node scripts/publish-show.mjs <name>` | Publish an official show from `shows/` to the local database; add `--remote` for production |
| `pnpm font` | Rebuild the heading font after changing headings (needs [uv](https://docs.astral.sh/uv/)) |

## How it works

```
src/engine/   3D engine (three.js), independent of the UI framework
src/pages/    Pages (Svelte)
src/scenery/  City backdrops
shows/        Official shows, owned by users nobody can sign in as
src/lib/      State, sign-in, API client, presets
src/locales/  Translations
shared/       Data formats and validation used by both client and server
worker/       API and share pages (Hono on Cloudflare Workers)
migrations/   D1 database tables
```

### Serving many players at once

The database is usually the first thing to struggle, so most actions never reach it.

- **All 3D runs on the player's device.** The server sends recipes, not animations.
- **Public data is answered by Workers Cache.** A hit runs no Worker and reads no database. A popular show costs about the same however many people watch it.
- **One request is enough.** A profile or a whole show arrives in a single response, and share pages carry their data in the HTML.
- **Actions show up immediately** and are sent to the server afterwards. They are rolled back only if the server refuses.
- **Limits are checked in the same SQL statement that writes.** Triggers keep the counts, so parallel requests cannot go over.

The price is a short delay before other people see an update. Authors always see their own latest version. The cache is not cleared on every edit, because the platform limits how often that can happen and many people editing at once would exceed it.

Responses with personal data must stay `no-store`, because the cache key does not include `Authorization`.

### 3D engine

The position of every star is a function of time, computed on the GPU, with no simulation state to keep. The timeline can therefore jump, pause and slow down freely, and the CPU has little to do in each frame. Rendering quality drops automatically when the frame rate does.

The automatic camera (`director.ts`) flies like a drone filming real fireworks: close to the height of the bursts, some distance away, in one continuous shot along a slow arc. Because the whole show is known in advance, it plans the next stretch at once (`path.ts`), solving for the smoothest path that still keeps every complete burst in view, and joins a new plan to the old one without a jolt.

Sound (`audio.ts`, `synth.ts`) is synthesized in the browser and placed in 3D space, so headphones reveal where each burst is. It arrives late, softer and duller with distance, reflects off the water, and echoes from the hills or the skyline. The burst was tuned against measurements of real recordings; no recordings are included.

### City backdrops

Each city is one small file in `src/scenery/cities`, downloaded only when it is chosen. The file describes the skyline with simple shapes and lights (`kit.ts`), and the whole city is then merged and drawn at once. To add a city, put its coordinates in `shared/places.ts`, write its file, and name it in every language. The tests build every city and check that nothing stands in the camera's way.

### Weather and light

A city follows its real weather and time of day. The Worker asks [Open-Meteo](https://open-meteo.com/), which needs no API key, and keeps the answer in D1 for everyone. One request at a time wins the right to refresh a city, so usage has a fixed ceiling however many people are watching. Only the coordinates of the city are sent, never anything about the player. When the service is down, the sky is simply clear.

The height of the sun is calculated in the browser (`sky.ts`). Fireworks would be hard to see in daylight, so the sky never gets brighter than dusk. An author can also fix a show to a clear night.

The free service is for non-commercial use, and the link to Open-Meteo must stay next to the weather. Weather data by [Open-Meteo.com](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

### Firework files

`shared/file.ts` handles export and import. The ranges and shapes in the `instruction` field come from the constants in `shared/recipe.ts`. When a shape or field is added, the type check asks for its description. Import problems are reported as a code and a position, and the UI translates them.

### Editing and deleting

- When an author edits a firework, everyone who collected it sees the change.
- When an author deletes a firework, its link stops working, but people who already collected it can keep using it.

## Sign-in

Players sign in with Google through Firebase Auth. The server verifies the token's signature, project and sign-in method. Public names start as a code name, so a player's Google name is never shown by default.

To host your own copy, replace the Firebase settings in `src/lib/firebase.ts`, the project and database in `wrangler.jsonc`, and the preview URLs in `index.html`. Then add your domain in Firebase Console → Authentication → Settings → Authorized domains, or the sign-in window will be refused.

## License

[MIT](LICENSE)
