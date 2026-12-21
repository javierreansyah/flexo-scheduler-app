<div align="center">
  <img src="public/icon.svg" width="100" alt="Flexo Scheduler icon" />
  <h1>Flexo Scheduler</h1>
  <p>Shape your production schedule, right in your browser.</p>
</div>

Schedule flexographic print jobs across your presses, minimize costly ink
changeovers, and let simulated annealing adapt your queue as new orders arrive.
The optimizer runs entirely on your device. No account, optimization API, or
server-side job processing is required.

## ✨ Features

- **Set up production quickly:** Edit machines and jobs in spreadsheet-style
  tables, paste rows, and import or export CSV data.
- **Define your colors:** Create a named color palette, edit directed transition
  costs in a matrix, and configure setup-duration overrides.
- **Choose your compute budget:** Use Quick, Balanced, or Thorough presets, or
  adjust the optimizer parameters yourself.
- **See the schedule:** Explore the production timeline and job tooltips, shift
  views, schedule details, objective metrics, and optimization progress.
- **Handle new arrivals:** Advance the current horizon, retain started work, and
  reschedule remaining jobs alongside new orders. Review previous horizons.
- **Try realistic inputs:** Load the original industry example or generate jobs
  and machines. Generated jobs sample industry quantities and ink patterns,
  mapped onto your current palette.
- **Keep work local:** WebAssembly workers perform optimization off the main
  thread. Projects autosave in browser storage and can be backed up as JSON.
- **Work comfortably:** A responsive dark interface with fluid typography,
  square controls, and an animated grid background.

## 🚀 Get started

You'll need **Node.js 22+**, **Python 3** (for the WASM toolchain), Git, and
[pnpm](https://pnpm.io/). The repository pins pnpm 10.33.2 in `package.json`.
The first WebAssembly setup downloads and activates Emscripten SDK 6.0.13.

1. Install dependencies:

   ```sh
   pnpm install --frozen-lockfile
   ```

2. Start the development server:

   ```sh
   pnpm dev
   ```

3. Open [http://localhost:4321](http://localhost:4321).

Development and production builds install the WASM toolchain automatically when
needed, then compile the optimizer. No API
keys or environment variables are needed for the scheduling app.

For a production export and local Cloudflare preview:

```sh
pnpm build
pnpm preview
```

## Using the scheduler

Start with the industry example, or define your own machines, colors, and jobs.
Color inputs accept comma-separated names, including repeated inks. Matrix rows
are source colors and columns are replacement colors; ink costs and setup hours
are separate settings. The industry example uses placeholder color names because
the source data identifies ink IDs and darkness ordering rather than actual hues.

Machine, palette, and changeover settings freeze after the first accepted
schedule. Advance the arrival time before adding another batch; jobs whose setup
has started remain locked. Times use production hours and consecutive eight-hour
shifts. Export project JSON for a backup: clearing browser storage removes local
projects.

Presets were calibrated on 10/30/50/100 movable jobs with the original three
machines and default changeovers. Other inputs are supported, but measured
average quality gaps are not guarantees for every schedule. Native tuning results
also need browser-specific runtime checks before adoption.

## 🛠️ Built with

- [Astro](https://astro.build/), [React](https://react.dev/), and TypeScript
- [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/),
  and [Base UI](https://base-ui.com/)
- [TanStack Virtual](https://tanstack.com/virtual)
- C++ simulated annealing, [Emscripten](https://emscripten.org/), WebAssembly,
  and Web Workers
- [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/) for static hosting

## Project structure

| Directory    | Purpose                                                      |
| ------------ | ------------------------------------------------------------ |
| `src`        | Astro page shell, static header/footer, and theme styles     |
| `components` | Workspace panels, tables, timeline, and shared controls      |
| `hooks`      | Project persistence and optimizer lifecycle                  |
| `lib`        | Project model, CSV handling, presets, and scheduling helpers |
| `engine`     | Minimal C++ engine, browser bindings, and worker             |
| `scripts`    | WebAssembly toolchain setup and production build             |
| `e2e`        | Browser tests and native parity fixtures                     |

See [the browser engine notes](engine/README.md) for the engine source and presets.

## ✅ Development checks

```sh
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm exec playwright install chromium firefox webkit
pnpm test:e2e
```

Build the static export before running browser tests. The tests serve `out`
locally and exercise real WASM workers, persistence, imports, scheduling history,
and native parity. No research checkout is required.

## Deploy to Cloudflare

Use the repository root as the project directory:

| Setting        | Value                 |
| -------------- | --------------------- |
| Build command  | `pnpm run build`      |
| Deploy command | `npx wrangler deploy` |
| Node.js        | 22+                   |

Enable pnpm and allow toolchain downloads during the build. The app exports
static files from `out` through Workers static-asset hosting. No server script or
runtime API is required. The engine builds
from `engine/src` using the checked-in presets in `lib/profiles.json`.

## 📄 License

Flexo Scheduler is available under the [MIT License](LICENSE).

## Production Lighthouse checks

Run `pnpm build`, then serve the export with `pnpm preview --port 8787`. In a
second terminal run `pnpm test:lighthouse`. This runs pinned Lighthouse 13.6.0
against the production preview for mobile and desktop, saving HTML and JSON
reports in `docs/lighthouse-reports/`. Chrome must be installed; set `CHROME_PATH`
if it is not detected. Pass a different production URL after the command if needed.
Scores are local lab measurements and vary by machine and run.

Generated reports and logs live in the ignored `docs/` directory. Browser tests
write artifacts to `docs/test-results/` and an HTML report to
`docs/playwright-report/`. Local caches live in `.cache/`.
