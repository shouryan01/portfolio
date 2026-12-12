export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.shouryannikam.com") {
      url.hostname = "shouryannikam.com";
      url.protocol = "https:";
      return Response.redirect(url, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
