// Cloudflare Worker entry: serves the site's files and the two helpers.
// The helpers live in functions/api/ so the same code also works on Cloudflare Pages.
import { onRequestGet as fetchHelper } from "./functions/api/fetch.js";
import { onRequestPost as connectHelper } from "./functions/api/connect.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/fetch" && request.method === "GET") {
      return fetchHelper({ request, env });
    }
    if (pathname === "/api/connect" && request.method === "POST") {
      return connectHelper({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
