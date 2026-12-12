function getTheme(): string {
  return document.documentElement.getAttribute("data-theme") || "light";
}

let lastRenderedTheme = "";

function updateFavicon(theme: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) return;
  const isDark = theme === "dark";
  const bg = isDark ? "%23111111" : "%23ffffff";
  const stroke = isDark ? "%232e2e33" : "%23d4d4d8";
  const fg = isDark ? "%23ededed" : "%23111111";
  link.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect x='1' y='1' width='30' height='30' rx='7.5' fill='${bg}' stroke='${stroke}' stroke-width='1.5'/><text x='50%25' y='53%25' dominant-baseline='middle' text-anchor='middle' fill='${fg}' font-family='Inter,-apple-system,sans-serif' font-size='21' font-weight='600'>S</text></svg>`;
}

function updateThemeColor(theme: string) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    const nextColor = theme === "dark" ? "#0a0a0a" : "#ffffff";
    if (meta.content !== nextColor) meta.content = nextColor;
  }
}

export function renderThemeIcon(force = false) {
  const btn = document.getElementById("theme-btn");
  const theme = getTheme();
  const themeChanged = force || theme !== lastRenderedTheme;
  if (themeChanged) {
    updateThemeColor(theme);
    updateFavicon(theme);
  }
  if (!btn) {
    lastRenderedTheme = theme;
    return;
  }
  if (!themeChanged && btn.childElementCount > 0) return;
  lastRenderedTheme = theme;
  const dark = theme === "dark";
  btn.innerHTML = dark
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
}

export function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem("theme", next);
  } catch {}
  renderThemeIcon(true);
}
