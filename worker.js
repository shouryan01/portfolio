function cacheControl(pathname) {
  // Astro puts a content hash in these file names, so a URL never changes content.
  if (pathname.startsWith("/_astro/")) return "public, max-age=31536000, immutable";
  if (/\.(webp|svg)$/.test(pathname)) return "public, max-age=86400, stale-while-revalidate=604800";
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.shouryannikam.com") {
      url.hostname = "shouryannikam.com";
      url.protocol = "https:";
      return Response.redirect(url, 301);
    }

    const response = await env.ASSETS.fetch(request);
    const cache = cacheControl(url.pathname);
    if (!cache || !(response.ok || response.status === 304)) return response;
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", cache);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};
