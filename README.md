# bushmasterson — developer portfolio

Minimalist personal site with an interactive starfield. Built with Vite,  
plain TypeScript, and zero runtime dependencies.

**Live:** https://bushmasterson.github.io

## Features

- Interactive starfield: layered depth, twinkle, pointer parallax.
- Mouse-driven constellation lines with eased falloff.
- Light / dark theme with persistent toggle.
- Boot screen, hidden terminal, vim-style highlight.
- Modular TS — features isolated in `src/ts/features/`.
- Layered CSS via `@layer` for a predictable cascade.
- Design tokens isolated in `assets/css/tokens.css` for easier theme tuning.
- Fully responsive, safe-area aware.
- Respects `prefers-reduced-motion`, `prefers-color-scheme`.
- Keyboard-friendly controls, visible focus, and automated WCAG checks with axe.
- Browser smoke tests cover all routes and responsive viewport widths.

## Stack

HTML5 · CSS3 · TypeScript · Vite · Font Awesome 7

## Scripts

| Command             | Description                                         |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Watch the TypeScript build and serve on port 3000   |
| `npm run build`     | Create the production bundle in `assets/js/`        |
| `npm run serve`     | Serve the site on port 3000                         |
| `npm run preview`   | Build the site, then serve it on port 3000          |
| `npm run typecheck` | Run the TypeScript type check                       |
| `npm run check`     | Typecheck, format check, and production build       |
| `npm run test:a11y` | Run route, responsive, keyboard, and axe checks     |
| `npm run verify`    | Run all checks, browser tests, and dependency audit |
| `npm run format`    | Format project files with Prettier                  |
| `npm run clean`     | Remove generated build artifacts and local caches   |

## GitHub workflow (PowerShell)

After adding the repository's `scripts` directory to your PowerShell profile,
use `ghflow` from the repository root:

| Command                 | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `ghflow start <name>`   | Create and publish `feature/<name>` from `origin/main`               |
| `ghflow save "message"` | Verify, stage all changes, commit, and push                          |
| `ghflow pr`             | Verify, push, then interactively create a PR to `main`               |
| `ghflow ship "message"` | Verify, commit, push, create a PR, and enable squash auto-merge      |
| `ghflow sync`           | Sync origin; fast-forward `main` or rebase and push feature branches |
| `ghflow status`         | Show Git and pull request status                                     |

`save` stages every repository change, so review `git status` first. The `pr`
command uses GitHub CLI's interactive form and the repository PR template.
`ship` also stages every repository change; review `git status` first. It runs
`npm run verify` and queues a squash merge, which completes after required
GitHub checks pass.

Run `npm run build` before starting `npx serve -l 3000 .` to preview the
production bundle locally.

## Tuning the starfield

All visual parameters live in `src/ts/config.ts`:

| Key                                   | Effect                        |
| ------------------------------------- | ----------------------------- |
| `densityFar`                          | px² per star (smaller = more) |
| `countMin` / `countMax`               | Star count clamp              |
| `connectDistance`                     | Max link distance             |
| `lineAlpha` / `cursorLineAlpha`       | Line opacity                  |
| `parallax`                            | Pointer parallax strength     |
| `twinkleSpeedMin` / `twinkleSpeedMax` | Twinkle speed                 |

After editing, run `npm run build` and hard-reload.

## Deployment

Auto-deployed to GitHub Pages via `.github/workflows/deploy.yml` on every  
push to `main`.
