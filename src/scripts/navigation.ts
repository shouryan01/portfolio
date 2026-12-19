export let cancelNavMagnet: (() => void) | undefined;

export function setActiveNav() {
  const section = window.location.pathname.split("/")[1];
  document.querySelectorAll<HTMLElement>("[data-nav]").forEach((link) => {
    link.classList.toggle("active", link.dataset.nav === section);
  });
}

export function initNavMagnet() {
  const group = document.querySelector<HTMLElement>(".nav-group");
  if (!group || group.dataset.magnetBound) return;
  group.dataset.magnetBound = "1";

  let cachedCenterX = 0;
  let cachedCenterY = 0;
  let isPulling = false;
  let rafId = 0;
  let pendingX = 0;
  let pendingY = 0;

  function refreshActiveMetrics() {
    const activeTab = group?.querySelector<HTMLElement>(".nav-link.active");
    if (!activeTab) return null;
    const rect = activeTab.getBoundingClientRect();
    cachedCenterX = rect.left + rect.width / 2;
    cachedCenterY = rect.top + rect.height / 2;
    return activeTab;
  }

  group.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    refreshActiveMetrics();
  });

  group.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const activeTab = group.querySelector<HTMLElement>(".nav-link.active");
    const pill = activeTab?.querySelector<HTMLElement>(".nav-bg-pill");
    if (!activeTab || !pill) return;

    const hoveredLink = (e.target as HTMLElement).closest(".nav-link");
    if (!hoveredLink || hoveredLink === activeTab) {
      if (isPulling) {
        isPulling = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        pill.style.removeProperty("transition");
        pill.style.removeProperty("transform");
      }
      return;
    }

    if (!isPulling) {
      refreshActiveMetrics();
      isPulling = true;
      pill.style.transition = "transform 60ms linear";
    }

    pendingX = e.clientX;
    pendingY = e.clientY;
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!isPulling) return;
        const dx = Math.max(-7, Math.min(7, (pendingX - cachedCenterX) * 0.08));
        const dy = Math.max(-2, Math.min(2, (pendingY - cachedCenterY) * 0.12));
        pill.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
    }
  });

  cancelNavMagnet = () => {
    isPulling = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    const pill = group.querySelector<HTMLElement>(".active .nav-bg-pill");
    pill?.style.removeProperty("transition");
    pill?.style.removeProperty("transform");
  };

  group.addEventListener("pointerleave", cancelNavMagnet);
}

const shortcuts = new Map([["h", "/"], ["p", "/projects"], ["w", "/writing"], ["a", "/about"]]);

export function bindShortcuts(navigate: (path: string) => void, toggleTheme: () => void) {
  // A keyboard shortcut can make a previously clicked control match :focus-visible.
  let clickedControl: HTMLElement | null = null;
  document.addEventListener("click", (event) => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>("a, button, summary") : null;
    clickedControl = event.detail > 0 && control === document.activeElement ? control : null;
  }, true);
  document.addEventListener("focusout", () => { clickedControl = null; });

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && (active.isContentEditable || active.matches("input, textarea, select"))) return;

    const key = e.key.toLowerCase();
    const path = shortcuts.get(key);
    if (key !== "t" && !path) return;

    if (clickedControl && active === clickedControl) clickedControl.blur();
    if (key === "t") return toggleTheme();
    if (!path || path === (location.pathname.replace(/\/+$/, "") || "/")) return;
    if (active instanceof HTMLElement && active.closest(".topbar, .footer")) active.blur();
    navigate(path);
  });
}
