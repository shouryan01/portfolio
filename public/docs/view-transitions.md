---
name: view-transitions
description: Implement smooth, flicker-free, compositor-friendly View Transitions API animations (with Safari parity) in Astro or vanilla web apps. Use when adding or debugging page transitions, shared-element morphs, persisted headers, nav pills, or transition jank.
---

# View Transitions API — Production Recipe

Copy-paste-ready reference distilled from a zero-framework Astro 7 (`<ClientRouter />`) site optimized for Safari and mobile WebKit.

## Non-Negotiable Invariants

1. **Pick one driver.** Do not combine Astro's `<ClientRouter />` with CSS `@view-transition { navigation: auto; }`.
2. **Every `view-transition-name` must be unique per snapshot.** Duplicate names silently abort the entire transition.
3. **Never name one-sided elements.** Assign `view-transition-name` only when both outgoing and incoming documents contain a match; everything else rides the root fade.
4. **Animate only `transform` and `opacity`.** Rewrite `::view-transition-group(*)` animations to transform-only keyframes after `viewTransition.ready`. Leave out `width`, `height`, and `transform-origin` even when they are constant: WebKit restyles the page every frame if a keyframe contains any property it cannot accelerate.
5. **Keep JS scale modes and CSS snapshot sizing in sync.** If a group is in `HEIGHT_GROUPS` without `height: 100%; width: auto;`, snapshots crop or stretch.
6. **Guard global listeners.** Module scripts re-run across soft navigations unless guarded (`window.__vtLifecycleBound`, `window.__portfolioInit`).
7. **Prepare the new DOM before the new snapshot.** In Astro, run active-nav updates and DOM wrappers (e.g. code-block copy buttons) in `astro:after-swap`, not only `astro:page-load`.
8. **Use `cubic-bezier()` with values from 0 to 1 for transition easing.** Safari runs `linear()` easing on the main thread (27.3 and older), and overshooting `cubic-bezier()` curves before 27.3.
9. **Skip off-screen pairs.** On a scrolled page, a matched title or nav pill flies in from thousands of pixels away. Let it ride the root fade.
10. **Do not set `scrollbar-width` on `<html>` for WebKit.** It crashed WebKit 27.2 (Playwright build) when a transition opened a tall page. Scope it with `@supports not selector(::-webkit-scrollbar)`.
11. **Serve internal links without redirects.** Match the link format, `trailingSlash`, and host setting so that prefetch and navigation make one request.
12. **Respect reduced motion.** Collapse all `::view-transition-*` durations to `1ms !important` under `prefers-reduced-motion: reduce`.

## 1. CSS Foundation

```css
:root {
  --bg: #ffffff;
  --ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --reveal-dur: 680ms;
  --reveal-stagger: 65ms;
}

@supports (animation-timing-function: linear(0, 1)) {
  :root {
    --ease-spring: linear(
      0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%,
      1.017, 1.077, 1.102 22.8%, 1.114 25.2%, 1.106 27.6%, 1.084 30.2%,
      1.019 37.1%, 0.996, 0.985 44.3%, 0.983 49%, 1.001 63.1%, 1.003 73%, 1
    );
  }
}

[data-fast-reveal="true"] {
  --reveal-dur: 380ms;
  --reveal-stagger: 35ms;
}

/* Base transition canvas & timing (no root blur) */
::view-transition {
  background: var(--bg);
}

::view-transition-group(*) {
  animation-duration: 260ms;
  animation-timing-function: var(--ease-out-expo);
  transform-origin: 0 0; /* promoteGroupsToTransforms() scales from this corner */
}

/* The browser's cross-fade also animates mix-blend-mode, which Safari cannot
   accelerate. Set it once and animate opacity only. */
::view-transition-old(*),
::view-transition-new(*) {
  mix-blend-mode: plus-lighter;
}

::view-transition-old(*) {
  animation: 260ms var(--ease-out-expo) both fadeOutRoot;
}

::view-transition-new(*) {
  animation: 260ms var(--ease-out-expo) both fadeInRoot;
}

/* The root group does not move, but its default animation ticks every frame. */
::view-transition-group(root) {
  animation: none;
}

::view-transition-old(root) {
  animation: 180ms ease-out both fadeOutRoot;
  mix-blend-mode: normal;
}

::view-transition-new(root) {
  animation: 220ms var(--ease-out-expo) both fadeInRoot;
  mix-blend-mode: normal;
}

@keyframes fadeOutRoot {
  to { opacity: 0; }
}

@keyframes fadeInRoot {
  from { opacity: 0; }
}

/* Locked persistent header (zero crossfade flash) */
.topbar {
  view-transition-name: topbar;
}

::view-transition-group(topbar) {
  animation: none;
  z-index: 3;
}

::view-transition-old(topbar) {
  display: none;
}

::view-transition-new(topbar) {
  animation: none;
}

/* Active nav pill: morphs tab-to-tab, fades when entering/leaving Home */
.nav-link.active {
  isolation: isolate;
}

.nav-bg-pill {
  display: none;
  position: absolute;
  inset: 0;
  border-radius: 7px;
  background-color: var(--bg-pill);
  z-index: -1;
  pointer-events: none;
  transition: transform 240ms var(--ease-spring);
}

.nav-link.active .nav-bg-pill {
  display: block;
  view-transition-name: nav-pill;
}

/* No spring here: Safari runs linear() easing on the main thread. */
::view-transition-group(nav-pill) {
  animation-duration: 280ms;
  z-index: 2;
}

::view-transition-old(nav-pill):not(:only-child) {
  display: none;
}

::view-transition-new(nav-pill):not(:only-child) {
  animation: none;
  width: 100%;
  height: 100%;
}

::view-transition-old(nav-pill):only-child {
  animation: 140ms ease both fadeOutRoot;
}

::view-transition-new(nav-pill):only-child {
  animation: 180ms var(--ease-out-expo) both fadeInRoot;
}

/* Snapshot sizing — MUST match FILL_GROUPS / HEIGHT_GROUPS in JS */
::view-transition-old(portrait-photo),
::view-transition-new(portrait-photo) {
  width: 100%;
  height: 100%;
}

::view-transition-old(vt-article-title),
::view-transition-new(vt-article-title),
::view-transition-old(vt-project-title),
::view-transition-new(vt-project-title),
::view-transition-old(projects-heading),
::view-transition-new(projects-heading),
::view-transition-old(writing-heading),
::view-transition-new(writing-heading) {
  width: 100%;
  height: auto;
}

::view-transition-old(vt-article-meta),
::view-transition-new(vt-article-meta),
::view-transition-old(vt-project-meta),
::view-transition-new(vt-project-meta) {
  height: 100%;
  width: auto;
}

/* Hard-load reveal only; suppress during client-side swaps */
@keyframes blurReveal {
  0% {
    opacity: 0;
    filter: blur(6px);
    transform: translateY(6px);
  }
  100% {
    opacity: 1;
    filter: none;
    transform: none;
  }
}

.reveal {
  opacity: 0;
  animation: blurReveal var(--reveal-dur) var(--ease-out-expo) forwards;
  animation-delay: calc(var(--d, 0) * var(--reveal-stagger));
}

.reveal.revealed,
[data-vt-swap="true"] .reveal,
[data-vt-swap="true"] .prose pre,
[data-vt-swap="true"] .portrait {
  opacity: 1;
  filter: none;
  transform: none;
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .reveal {
    opacity: 1;
    filter: none;
    transform: none;
    animation: none;
  }

  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 1ms !important;
  }
}
```

## 2. Markup Contract

- Place `transition:name="topbar" transition:persist="topbar" transition:animate="none"` on `<header>`.
- Place `transition:persist="footer"` on `<footer>` (do **not** add `view-transition-name: footer`).
- Render `<span class="nav-bg-pill" aria-hidden="true"></span>` inside each nav link.
- Mark shared-element candidates with `data-vt-element="<group-name>"`:
  - `portrait-photo` on hero & about portrait
  - `writing-heading` / `projects-heading` on homepage section labels and index `<h1>`
  - `vt-article-title` / `vt-article-meta` on article `<h1>` and metadata container
  - `vt-project-title` / `vt-project-meta` on project `<h1>` and year element
- List rows do not need static `data-vt-element` attributes; match them dynamically by `href` (below).

## 3. Inline `<head>` State Sync (Prevents FOUC & Favicon Flash)

Place this `<script is:inline>` right after `<ClientRouter />`:

```html
<script is:inline>
  (function () {
    function applyState(doc, isSwap) {
      try {
        var saved = localStorage.getItem("theme");
        var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        var theme = saved || (prefersDark ? "dark" : "light");
        doc.documentElement.setAttribute("data-theme", theme);

        var themeMeta = doc.querySelector('meta[name="theme-color"]');
        if (themeMeta) {
          themeMeta.setAttribute("content", theme === "dark" ? "#0a0a0a" : "#ffffff");
        }

        if (isSwap) {
          var liveIcon = document.querySelector('link[rel="icon"]');
          var nextIcon = doc.querySelector('link[rel="icon"]');
          if (liveIcon && nextIcon && liveIcon.getAttribute("href")) {
            nextIcon.setAttribute("href", liveIcon.getAttribute("href"));
          }
          doc.documentElement.setAttribute("data-vt-swap", "true");
          doc.documentElement.setAttribute("data-fast-reveal", "true");
        } else {
          var seenHome = sessionStorage.getItem("home_seen") === "1";
          doc.documentElement.removeAttribute("data-vt-swap");
          if (seenHome || window.location.pathname !== "/") {
            doc.documentElement.setAttribute("data-fast-reveal", "true");
          } else {
            doc.documentElement.removeAttribute("data-fast-reveal");
          }
        }

        if (window.location.pathname === "/") {
          sessionStorage.setItem("home_seen", "1");
        }
      } catch (e) {}
    }

    applyState(document, false);
    if (!window.__vtLifecycleBound) {
      window.__vtLifecycleBound = true;
      document.addEventListener("astro:before-swap", function (ev) {
        applyState(ev.newDocument, true);
      });
    }
  })();
</script>
```

## 4. Matched-Pair Shared Element Naming

Match outgoing and incoming elements only inside `astro:before-preparation` after `event.loader()` finishes so keyboard shortcuts, back/forward, and clicks all share one path.

```ts
function sharedElements(doc: Document, path: string, otherPath: string) {
  const elements = new Map<string, HTMLElement>();
  doc.querySelectorAll<HTMLElement>("[data-vt-element]").forEach((element) => {
    const name = element.getAttribute("data-vt-element");
    if (name) elements.set(name, element);
  });

  const section = "/" + otherPath.split("/")[1];
  if (
    (section === "/writing" || section === "/projects") &&
    otherPath !== section &&
    (path === "/" || path === section)
  ) {
    const row = doc.querySelector(`a[href="${CSS.escape(otherPath)}"]`);
    const title = row?.querySelector<HTMLElement>(".row-title");
    if (title) {
      elements.set(
        section === "/writing" ? "vt-article-title" : "vt-project-title",
        title
      );
    }
    const meta = row?.querySelector<HTMLElement>(".row-meta");
    if (meta) {
      elements.set(
        section === "/writing" ? "vt-article-meta" : "vt-project-meta",
        meta
      );
    }
  }

  return elements;
}
```

## 5. Transform-Only Morphs for Safari

Native group animations tween `width` and `height`, which drops frames on WebKit. Rewrite them once `viewTransition.ready` resolves. Do this for groups that keep their size too, because the native keyframes still contain `width` and `height`:

```ts
// Must stay in sync with snapshot sizing rules in CSS.
const FILL_GROUPS = new Set(["nav-pill", "portrait-photo"]);
const HEIGHT_GROUPS = new Set(["vt-article-meta", "vt-project-meta"]);
const SKIP_GROUPS = new Set(["root", "topbar"]);

function promoteGroupsToTransforms() {
  if (
    typeof KeyframeEffect === "undefined" ||
    typeof KeyframeEffect.prototype.setKeyframes !== "function"
  ) {
    return;
  }

  for (const animation of document.getAnimations()) {
    const effect = animation.effect as KeyframeEffect | null;
    if (!effect || effect.target !== document.documentElement) continue;

    const match = effect.pseudoElement?.match(/^::view-transition-group\((.+)\)$/);
    if (!match || SKIP_GROUPS.has(match[1])) continue;

    try {
      const frames = effect.getKeyframes();
      if (frames.length !== 2) continue;
      const [from, to] = frames as Array<Record<string, any>>;
      const oldW = parseFloat(from.width);
      const oldH = parseFloat(from.height);
      const newW = parseFloat(to.width);
      const newH = parseFloat(to.height);
      if (
        !from.transform || !to.transform || to.transform === "none" ||
        ![oldW, oldH, newW, newH].every((n) => Number.isFinite(n) && n > 0)
      ) {
        continue;
      }

      let sx = oldW / newW;
      let sy = oldH / newH;
      if (HEIGHT_GROUPS.has(match[1])) sx = sy;
      else if (!FILL_GROUPS.has(match[1])) sy = sx;

      // Transform only. The group already has its final size from the browser.
      effect.setKeyframes([
        { offset: 0, easing: from.easing, transform: `${from.transform} scale(${sx}, ${sy})` },
        { offset: 1, easing: to.easing, transform: `${to.transform} scale(1, 1)` }
      ]);
    } catch {}
  }
}
```

## 6. Scroll-Blur Pause/Restore Guard

Stacked `backdrop-filter` edge blurs hurt compositing during transitions. Key pausing to the navigation's `AbortSignal` so rapid clicks never leave them stuck hidden:

```ts
let scrollNavigation: AbortSignal | null = null;

function restoreScrollEffects(signal: AbortSignal) {
  if (scrollNavigation !== signal) return;
  scrollNavigation = null;
  requestAnimationFrame(measureScrollMetrics);
}

function pauseScrollEffects(signal: AbortSignal) {
  scrollNavigation = signal;
  signal.addEventListener("abort", () => restoreScrollEffects(signal), { once: true });
  hideScrollBlurs(); // remove .visible and set hidden = true on blur strips
}
```

Skip `measureScrollMetrics()` and `applyScrollFrame()` while `scrollNavigation` is non-null.

## 7. Safari HTML Prefetch Cache

When `<link rel="prefetch">` is unsupported (Safari), warm a bounded 30-entry `Map<string, Promise<string | null>>` and feed it to `astro:before-preparation`:

```ts
const supportsRelPrefetch = (() => {
  try {
    return document.createElement("link").relList?.supports?.("prefetch") ?? false;
  } catch {
    return false;
  }
})();

const htmlCache = new Map<string, Promise<string | null>>();

function normalizeCacheUrl(raw: string): string | null {
  try {
    const url = new URL(raw, window.location.href);
    if (url.origin !== window.location.origin) return null;
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

function warmHtmlCache(raw: string) {
  if (supportsRelPrefetch) return;
  const key = normalizeCacheUrl(raw);
  if (!key || htmlCache.has(key)) return;
  if (htmlCache.size >= 30) {
    const oldest = htmlCache.keys().next().value;
    if (oldest) htmlCache.delete(oldest);
  }
  const p = fetch(key, { credentials: "same-origin" })
    .then((res) => {
      if (!res.ok) return null;
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("text/html")) return null;
      return res.text();
    })
    .catch(() => null);
  htmlCache.set(key, p);
}
```

Warm on `pointerover`, `pointerdown`, `touchstart`, `focusin` (passive), and idle time for top-level routes. Inside `astro:before-preparation` (when `!supportsRelPrefetch`):

```ts
let domParser: DOMParser | null = null;

document.addEventListener("astro:before-preparation", (ev: any) => {
  if (ev.formData) return;
  const key = normalizeCacheUrl(ev.to?.href || "");
  if (!key) return;
  const cached = htmlCache.get(key);
  if (!cached) return;

  const origLoader = ev.loader;
  ev.loader = async () => {
    const html = await cached;
    if (!html) {
      htmlCache.delete(key);
      return origLoader();
    }
    domParser ??= new DOMParser();
    const doc = domParser.parseFromString(html, "text/html");
    doc.querySelectorAll("noscript").forEach((el) => el.remove());
    if (!doc.querySelector('[name="astro-view-transitions-enabled"]')) {
      return origLoader();
    }
    for (const sheet of doc.querySelectorAll('head link[rel="stylesheet"]')) {
      const href = sheet.getAttribute("href");
      if (href && !document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
        return origLoader();
      }
    }
    ev.newDocument = doc;
  };
});
```

## 8. Putting the Lifecycle Together (Astro)

```ts
function isOnScreen(element: Element) {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
}

// Without a name, an off-screen pill fades in place instead of flying across the page.
function syncNavPillName() {
  document.querySelectorAll<HTMLElement>(".nav-bg-pill").forEach((pill) => {
    pill.style.viewTransitionName = pill.closest(".active") && !isOnScreen(pill) ? "none" : "";
  });
}

if (!(window as any).__portfolioInit) {
  (window as any).__portfolioInit = true;

  // Bind prefetch listeners here when !supportsRelPrefetch.

  document.addEventListener("astro:before-preparation", (event) => {
    const { signal } = event;
    const load = event.loader;
    event.loader = async () => {
      await load();
      if (signal.aborted || event.defaultPrevented || event.newDocument === document) return;

      document.querySelectorAll<HTMLElement>("[data-vt-captured]").forEach((el) => {
        el.style.removeProperty("view-transition-name");
        el.removeAttribute("data-vt-captured");
      });

      const from = event.from.pathname.replace(/\/$/, "") || "/";
      const to = event.to.pathname.replace(/\/$/, "") || "/";
      const incoming = sharedElements(event.newDocument, to, from);
      for (const [name, outgoing] of sharedElements(document, from, to)) {
        const match = incoming.get(name);
        if (!match || !isOnScreen(outgoing)) continue;
        for (const el of [outgoing, match]) {
          el.style.viewTransitionName = name;
          el.setAttribute("data-vt-captured", "");
        }
      }
      syncNavPillName();
    };

    cancelNavMagnet?.(); // reset pointer-magnet transform before old snapshot
    pauseScrollEffects(signal);
  });

  document.addEventListener("astro:before-swap", ({ signal, viewTransition }) => {
    const restore = () => restoreScrollEffects(signal);
    viewTransition.finished.then(restore, restore);
    viewTransition.ready.then(promoteGroupsToTransforms).catch(() => {});
  });
}

document.addEventListener("astro:after-swap", () => {
  setActiveNav();
  initCodeCopyButtons(); // finalize DOM before new-state snapshot
  // Scroll is restored by now: drop names that would morph to an off-screen target.
  document.querySelectorAll<HTMLElement>("[data-vt-captured]").forEach((el) => {
    if (isOnScreen(el)) return;
    el.style.removeProperty("view-transition-name");
    el.removeAttribute("data-vt-captured");
  });
  syncNavPillName();
});

document.addEventListener("astro:page-load", () => {
  renderThemeIcon();
  initNavMagnet();
  bindGlobalControls();
  initCodeCopyButtons();
  initRevealCleanup(); // add .revealed on blurReveal animationend
  requestAnimationFrame(measureScrollMetrics);
});
```

## 9. Adapting Beyond Astro

| Astro (`<ClientRouter />`) | Vanilla SPA (`document.startViewTransition`) | MPA (`@view-transition`) |
| --- | --- | --- |
| `astro:before-preparation` | Before calling `startViewTransition(update)` | `pageswap` event (outgoing page) |
| `astro:before-swap` | Before mutating DOM inside `update()` | `pagereveal` event (incoming page) |
| `astro:after-swap` | End of `update()` before it returns | Before `pagereveal` paints first frame |
| `viewTransition.ready` | `transition.ready` | `event.viewTransition.ready` |
| `viewTransition.finished` | `transition.finished` | `event.viewTransition.finished` |
| `transition:persist` | Keep element outside swapped subtree | N/A (re-rendered per document) |

## 10. Verification Checklist

- Navigate via clicks, keyboard shortcuts, and browser back/forward (shared elements morph in both directions).
- Rapidly double-click links mid-transition (scroll blurs recover; no stuck inline `view-transition-name`).
- Scroll down a long article, then navigate by keyboard and with Back (nothing flies in from off-screen).
- At `viewTransition.ready`, list `document.getAnimations()` and confirm that every `::view-transition-*` keyframe contains only `transform` or `opacity`.
- Enter and leave Home (nav pill fades in/out instead of flying from off-screen).
- Open a page with code blocks via soft navigation (no layout jump, no double blur-reveal).
- Toggle dark mode, then navigate (no light-mode or default-favicon flash).
- Test in Safari/WebKit with a tall scrollable page (smooth morphs, no dropped frames).
- Test with `prefers-reduced-motion: reduce` (transitions complete near-instantly).
- Confirm `FILL_GROUPS` / `HEIGHT_GROUPS` match CSS `::view-transition-old/new` sizing rules.
