// Cloudflare Pages Function: GET /api/fetch?url=https://...
// Lets the Audio Reader open links from sites that block browsers from
// reading them directly (CORS). Only fetches public http(s) pages, PDFs and
// plain text, up to 20 MB.

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED = ["application/pdf", "text/html", "application/xhtml+xml", "text/plain"];

export async function onRequestGet({ request }) {
  const target = new URL(request.url).searchParams.get("url");
  let url;
  try {
    url = new URL(target);
  } catch {
    return reply(400, "Missing or invalid url");
  }
  if (!/^https?:$/.test(url.protocol)) return reply(400, "Only http and https links");
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[)/i.test(url.hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname)) {
    return reply(400, "Private addresses are not allowed");
  }

  let res;
  try {
    res = await fetch(url.toString(), {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (Audio Reader study tool)" },
    });
  } catch {
    return reply(502, "Couldn't reach that site");
  }
  if (!res.ok) return reply(res.status, "That site answered " + res.status);

  const type = (res.headers.get("content-type") || "").toLowerCase();
  if (!ALLOWED.some((t) => type.includes(t))) return reply(415, "Not a PDF, web page or text file");
  const size = Number(res.headers.get("content-length") || 0);
  if (size > MAX_BYTES) return reply(413, "File is larger than 20 MB");

  const body = await res.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return reply(413, "File is larger than 20 MB");

  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function reply(status, message) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain", "Access-Control-Allow-Origin": "*" },
  });
}
