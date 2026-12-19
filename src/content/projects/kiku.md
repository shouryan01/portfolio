---
title: "Kiku"
year: "2026"
desc: "A small Rust dictation app for macOS that lives in your menu bar."
repoUrl: "https://github.com/shouryan01/kiku"
order: 2
---

Hold a key. Say it. Release to paste.

Kiku is a lightweight Rust dictation app that lives in your macOS menu bar. Hold **Right Option** while you speak—Kiku pauses supported music, transcribes and cleans up your speech via Groq, pastes the result wherever your cursor is, and resumes playback only if it paused it.

## Highlights

- **Hold-to-talk workflow** — starts opening the microphone on key-down, with a 250 ms hold threshold so short taps discard audio locally without uploading or pausing playback.
- **Floating status pill** — compact visual waveform while listening and a quick *Transcribing* indicator on release.
- **Menu bar controls** — status indicator dot (ready, recording/processing, error) and local TOML configuration for preferences and API key.
- **Packaged macOS app** — builds with Cargo (`cargo build --release`) and `scripts/package-macos.sh` into a Finder-launchable `Kiku.app`.
