---
title: "Portfolio"
year: "2026"
desc: "A fast, minimal personal site and blog built with Astro 7, plain CSS, and Markdown."
liveUrl: "https://shouryannikam.com"
repoUrl: "https://github.com/shouryan01/portfolio"
order: 1
---

A personal site designed to stay fast, readable, and low-maintenance—with zero frontend frameworks and no third-party CMS lock-in.

## Stack

- **Astro 7** static site generation with **Markdown Content Collections** validated by Zod schemas.
- **Plain CSS** custom properties for light and dark themes, paired with dual-theme Shiki syntax highlighting.
- **Cloudflare Workers** static asset serving with a lightweight Worker redirecting `www` to the apex domain.

## Details

Navigation relies on Astro's View Transitions (`<ClientRouter />`) with persisted chrome, shared-element morphs rewritten to transform-only animations for smooth Safari rendering, keyboard shortcuts (`H`, `P`, `W`, `A`, `T`), and a small HTML prefetch cache for browsers without `<link rel="prefetch">`.

Small progressive-enhancement scripts handle theme toggling with an adaptive SVG favicon, code-block copy buttons, bot-safe email copying, and `prefers-reduced-motion` fallbacks. Builds also generate `sitemap-index.xml` and `/llms.txt`.

## Changelog

- **2022–2024 (Original)** — Built on [`tailwind-nextjs-starter-blog`](https://github.com/timlrx/tailwind-nextjs-starter-blog) using **Next.js**, **React**, **Tailwind CSS**, and **MDX** content.
- **2026 (Current)** — Rebuilt from scratch with **Astro 7** (Vite 8), **plain CSS**, and Zod-validated **Markdown Content Collections**, dropping React and Tailwind in favor of native View Transitions, Shiki dual-theme highlighting, and static hosting on **Cloudflare Workers**.
