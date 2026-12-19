---
title: "Gains"
year: "2026"
desc: "Open-source, local-first fitness tracker for gym training, nutrition, and adaptive TDEE."
repoUrl: "https://github.com/shouryan01/gains"
order: 5
---

An all-in-one, offline-first fitness tracker combining science-based gym tracking, physics-based nutrition and adaptive TDEE coaching, anatomical charts, AI/MCP integrations, and native iOS + Apple Watch apps.

## Highlights

- **Gym tracking & progression** — 5,632 base exercises with instant SQLite FTS5 search, flexible routine scheduling, supersets, linear/double/triple progression, and stall/deload detection.
- **Anatomical muscle map** — 17-region SVG body map for weekly sets, fatigue/recovery decay, and untrained muscles, plus 1RM curves and a year activity heatmap.
- **Nutrition & adaptive TDEE** — barcode scanning (Open Food Facts), optional Gemini Flash-Lite meal logging, exponentially smoothed trend weight, and dynamic expenditure check-ins.
- **AI Coach & MCP** — optional off-by-default coach with approve/reject/undo diff cards, plus local STDIO and remote Cloudflare Worker MCP endpoints.
- **SQLite everywhere** — React 19 + Vite + `@sqlite.org/sqlite-wasm` on the web, Cloudflare Workers + D1 + R2 for optional sync, and SwiftUI iOS/watchOS apps sharing the schema via `GRDB.swift`.
