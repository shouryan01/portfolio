# Shouryan Nikam's portfolio

Personal site, project archive, and blog at [shouryannikam.com](https://shouryannikam.com). Built with Astro, plain CSS, and Markdown content collections. Astro generates static pages for Cloudflare Workers.

## Run locally

Use Node.js 22 (CI pins 22.23.4) and the pnpm version specified in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Astro, usually `http://localhost:4321`.

## Edit content

| Location | What to edit |
| --- | --- |
| [src/site.config.ts](src/site.config.ts) | Homepage and About copy, links, and featured projects |
| [src/content/writing/](src/content/writing/) | Markdown posts with a title, date, excerpt, and draft flag |
| [src/content/projects/](src/content/projects/) | Markdown project entries with a title, year, description, display order, and optional links |

The [View Transitions agent guide](public/docs/view-transitions.md) documents the site's transition patterns and Safari behavior.

## Build and deploy

```sh
pnpm build
pnpm preview
```

The build writes static files to `dist/`. The preview command serves that build locally.

[wrangler.jsonc](wrangler.jsonc) configures Cloudflare Workers to serve `dist/` and use [worker.js](worker.js) for the `www` redirect and asset cache headers. For a manual deployment from an authenticated Cloudflare environment, run `pnpm dlx wrangler deploy` after building.
