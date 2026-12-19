---
title: "Making Page Transitions Feel Smooth"
date: 2026-12-18
excerpt: "What went wrong when adding View Transitions to this site, and the simple fixes that made them feel fast—even in Safari."
draft: false
---

The browser's View Transitions API lets one page slide and morph into the next with zero extra libraries. It sounds easy, and in Chrome it mostly works right away.

In Safari, though, my first try felt choppy and flickery. After a few rounds of testing and deleting fancy effects, things finally clicked. Here's what actually helped.

> Want the full code or a guide you can hand to a coding agent? Read the **[View Transitions agent guide](/docs/view-transitions.md)**.

## Stop resizing boxes, scale them instead

By default, when a title or photo morphs between two pages, the browser changes its `width` and `height` on every frame. Safari does that work slowly, so the motion stutters.

The fix was simple: keep the box at its final size and shrink or stretch it with `transform: scale()` instead. Scaling runs on the graphics card, so the morph stays smooth.

## Skip the blurry page fade

At first, I blurred the whole screen as pages faded in and out. It looked heavy and made clicking fast feel slow.

Switching to a plain fade fixed it right away:

```css
::view-transition {
  background: var(--bg);
}

::view-transition-old(root) { animation: 180ms ease-out both fadeOutRoot; }
::view-transition-new(root) { animation: 220ms ease-out both fadeInRoot; }
```

Simple almost always looks better than clever.

## Only match elements that exist on both pages

Early on, I tagged elements when someone clicked a link. That broke when people used keyboard shortcuts or the Back button—and left stray elements animating all by themselves.

Now I match elements right before the page swaps, and only if the same item is on **both** the old page and the new page. Everything else just fades with the rest of the screen.

## Keep the header still, and pause the blur

A header that flashes during navigation makes the whole site feel cheap. Locking the header in place (no fade, always on top) made every page feel like one solid app.

I also hide the frosted blur bars at the top and bottom of the screen while a transition runs, then bring them back as soon as it ends. That takes a huge load off Safari on long pages.

## Turn off double animations

Two sneaky bugs caused flicker after a page swap:

- **Fade-ins playing twice:** Pages already had a fade-in animation on load, so they faded in once during the transition and again right after. Turning off load animations during page swaps stopped the flicker.
- **Stuff moving after the swap:** Adding copy buttons to code blocks *after* the transition started made the layout jump. Adding them *before* the browser snaps the new page kept everything steady.

The same trick applies to dark mode and the tab icon—carry them over before the swap so nothing flashes white for a split second.

## Make links feel instant in Safari

Even the smoothest animation feels slow if the browser waits on the internet first. Safari doesn't support `<link rel="prefetch">`, so I added a tiny cache that downloads pages when you hover over a link. By the time you click, the page is already there.

## The takeaway

Most of my fixes were about **doing less**: less blur, fewer moving parts, less work during the swap.

If you want to build this yourself—or point an AI agent at a ready-to-use recipe—check out the **[View Transitions agent guide](/docs/view-transitions.md)**.
