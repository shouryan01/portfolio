const supportsScrollTimeline =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("animation-timeline", "scroll(root)");

let scrollNavigation: AbortSignal | null = null;
let cachedMaxScroll = 0;
let cachedIsScrollable = false;
let cachedIsDetail = false;
let scrollRafId = 0;
let lastTopVisible: boolean | null = null;
let lastBottomVisible: boolean | null = null;

export function measureScrollMetrics() {
  if (scrollNavigation) return;
  const path = window.location.pathname;
  cachedIsDetail =
    (path.startsWith("/writing/") && path.length > "/writing/".length) ||
    (path.startsWith("/projects/") && path.length > "/projects/".length);
  cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  cachedIsScrollable = cachedMaxScroll > 24;

  const progress = document.getElementById("scroll-progress");
  const blurTop = document.getElementById("scroll-blur-top");
  const blurBottom = document.getElementById("scroll-blur-bottom");

  if (progress) {
    progress.hidden = !(cachedIsDetail && cachedIsScrollable);
  }
  if (blurTop) {
    blurTop.hidden = !cachedIsScrollable;
  }
  if (blurBottom) {
    blurBottom.hidden = !cachedIsScrollable;
  }
  lastTopVisible = null;
  lastBottomVisible = null;
  applyScrollFrame();
}

function applyScrollFrame() {
  scrollRafId = 0;
  if (scrollNavigation) return;
  const y = window.scrollY;
  const progress = document.getElementById("scroll-progress");
  const blurTop = document.getElementById("scroll-blur-top");
  const blurBottom = document.getElementById("scroll-blur-bottom");

  if (progress && cachedIsDetail && cachedIsScrollable && !supportsScrollTimeline) {
    const ratio = cachedMaxScroll > 0 ? Math.min(1, Math.max(0, y / cachedMaxScroll)) : 0;
    progress.style.transform = `scale3d(${ratio.toFixed(4)}, 1, 1)`;
  }
  const topVisible = cachedIsScrollable && y > 16;
  if (blurTop && topVisible !== lastTopVisible) {
    lastTopVisible = topVisible;
    blurTop.classList.toggle("visible", topVisible);
  }
  const bottomVisible = cachedIsScrollable && y < cachedMaxScroll - 16;
  if (blurBottom && bottomVisible !== lastBottomVisible) {
    lastBottomVisible = bottomVisible;
    blurBottom.classList.toggle("visible", bottomVisible);
  }
}

export function scheduleScrollFrame() {
  if (!scrollRafId) {
    scrollRafId = requestAnimationFrame(applyScrollFrame);
  }
}

function hideScrollBlurs() {
  const blurTop = document.getElementById("scroll-blur-top");
  const blurBottom = document.getElementById("scroll-blur-bottom");
  if (blurTop) {
    blurTop.classList.remove("visible");
    blurTop.hidden = true;
  }
  if (blurBottom) {
    blurBottom.classList.remove("visible");
    blurBottom.hidden = true;
  }
  lastTopVisible = null;
  lastBottomVisible = null;
}

export function restoreScrollEffects(signal: AbortSignal) {
  if (scrollNavigation !== signal) return;
  scrollNavigation = null;
  requestAnimationFrame(measureScrollMetrics);
}

export function pauseScrollEffects(signal: AbortSignal) {
  scrollNavigation = signal;
  signal.addEventListener("abort", () => restoreScrollEffects(signal), { once: true });
  hideScrollBlurs();
}
